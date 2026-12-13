import GraphNode from "../models/GraphNode.js";
import GraphEdge from "../models/GraphEdge.js";

function extractKeywords(question) {
  const stopWords = new Set([
    "how", "what", "where", "when", "why", "is", "are", "the", "a", "an",
    "to", "of", "in", "for", "on", "with", "does", "do", "kaise", "kya",
    "kaun", "hai", "hain", "mein", "se", "ko", "ki", "ka", "kaha", "kahan",
  ]);

  return question
    .toLowerCase()
    .replace(/[^a-z0-9_./-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !stopWords.has(w));
}

export async function buildGraphContext(repoId, question, limit = 8) {
  const [nodes, edges] = await Promise.all([
    GraphNode.find({ repoId }).lean(),
    GraphEdge.find({ repoId }).lean(),
  ]);

  if (!nodes.length) {
    return {
      contextText: "No graph nodes found for this repository.",
      referencedNodes: [],
    };
  }

  const keywords = extractKeywords(question);

  const scored = nodes.map((node) => {
    const hay = `${node.label} ${node.filePath} ${node.codeSnippet}`.toLowerCase();
    let score = (node.pageRank || 0) * 10;

    for (const kw of keywords) {
      if (node.label.toLowerCase().includes(kw)) score += 6;
      else if (node.filePath.toLowerCase().includes(kw)) score += 4;
      else if (hay.includes(kw)) score += 1.5;
    }

    return { node, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const seedNodes = scored.slice(0, 4).map((s) => s.node);
  const selectedIds = new Set(seedNodes.map((n) => n.nodeId));

  for (const edge of edges) {
    if (selectedIds.has(edge.source)) selectedIds.add(edge.target);
    if (selectedIds.has(edge.target)) selectedIds.add(edge.source);
    if (selectedIds.size >= limit) break;
  }

  const nodeMap = new Map(nodes.map((n) => [n.nodeId, n]));
  const contextNodes = Array.from(selectedIds)
    .slice(0, limit)
    .map((id) => nodeMap.get(id))
    .filter(Boolean);

  const relevantEdges = edges
    .filter((e) => selectedIds.has(e.source) && selectedIds.has(e.target))
    .slice(0, 20);

  const nodeSummary = contextNodes
    .map(
      (n) =>
        `- [${n.type.toUpperCase()}] ${n.label} (path: ${n.filePath}, pageRank: ${n.pageRank}, inDegree: ${n.inDegree}, outDegree: ${n.outDegree})\n  Snippet: ${(n.codeSnippet || "").slice(0, 350).replace(/\s+/g, " ")}`
    )
    .join("\n");

  const edgeSummary = relevantEdges
    .map((e) => `- ${e.source} --(${e.relation})--> ${e.target}`)
    .join("\n");

  const contextText = `Relevant Graph Nodes:\n${nodeSummary}\n\nDependency / Call Edges:\n${edgeSummary || "None"}`;

  return {
    contextText,
    referencedNodes: contextNodes.map((n) => n.nodeId),
  };
}

export async function answerWithGraphRAG(repoId, question) {
  const { contextText, referencedNodes } = await buildGraphContext(repoId, question);
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    const topNames = referencedNodes.slice(0, 5).join(", ") || "none";
    return {
      answer: `(Fallback Graph Summary — add GEMINI_API_KEY in .env for full AI answers)\nQuestion: "${question}"\nMost relevant graph nodes: ${topNames}\n\n${contextText}`,
      referencedNodes,
    };
  }

  const prompt = `You are CodeAtlas, an AI codebase architecture and impact assistant.
Answer the user's question clearly and concisely using ONLY the provided graph nodes and dependency edges. Mention specific files, functions, and impact risks if relevant.

${contextText}

User Question: ${question}`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      }
    );

    const data = await res.json();
    const answer =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      "Could not generate an answer from the graph context.";

    return { answer, referencedNodes };
  } catch (err) {
    return {
      answer: `Graph context retrieved (${referencedNodes.length} nodes), but LLM request failed: ${err.message}`,
      referencedNodes,
    };
  }
}
