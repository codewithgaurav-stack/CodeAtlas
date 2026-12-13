export function buildGraphFromParsedFiles(parsedFiles) {
  const nodesMap = new Map();
  const edgesList = [];
  const edgeSet = new Set();

  // Map: functionName -> list of function nodeIds (cross-file call resolution ke liye)
  const functionNameToNodeIds = new Map();

  const addNode = (node) => {
    if (!nodesMap.has(node.nodeId)) {
      nodesMap.set(node.nodeId, {
        nodeId: node.nodeId,
        label: node.label,
        filePath: node.filePath,
        type: node.type,
        codeSnippet: node.codeSnippet || "",
        pageRank: 0,
        inDegree: 0,
        outDegree: 0,
      });
    }
  };

  const addEdge = (source, target, relation = "imports") => {
    if (!source || !target || source === target) return;
    const edgeId = `${relation}:${source}->${target}`;
    if (edgeSet.has(edgeId)) return;
    edgeSet.add(edgeId);
    edgesList.push({ edgeId, source, target, relation });
  };

  // 1. Pehle saare file nodes aur function nodes banao
  for (const file of parsedFiles) {
    const fileNodeId = `file:${file.filePath}`;
    const shortName = file.filePath.split("/").pop();

    addNode({
      nodeId: fileNodeId,
      label: shortName,
      filePath: file.filePath,
      type: "file",
      codeSnippet: file.codeSnippet,
    });

    for (const fn of file.functions || []) {
      const fnNodeId = `fn:${file.filePath}:${fn.name}`;
      addNode({
        nodeId: fnNodeId,
        label: `${fn.name}()`,
        filePath: file.filePath,
        type: "function",
        codeSnippet: `Function ${fn.name} defined around line ${fn.line} in ${file.filePath}`,
      });

      // File -> Function relation
      addEdge(fileNodeId, fnNodeId, "imports");

      if (!functionNameToNodeIds.has(fn.name)) {
        functionNameToNodeIds.set(fn.name, []);
      }
      functionNameToNodeIds.get(fn.name).push(fnNodeId);
    }
  }

  // 2. File-to-file import edges aur function call edges banao
  for (const file of parsedFiles) {
    const sourceFileId = `file:${file.filePath}`;

    for (const importedRel of file.importedFiles || []) {
      const targetFileId = `file:${importedRel}`;
      if (nodesMap.has(targetFileId)) {
        addEdge(sourceFileId, targetFileId, "imports");
      }
    }

    for (const calledName of file.calledNames || []) {
      const targets = functionNameToNodeIds.get(calledName) || [];
      for (const targetFnId of targets) {
        addEdge(sourceFileId, targetFnId, "calls");
      }
    }
  }

  const nodes = Array.from(nodesMap.values());
  const pagerankScores = computePageRank(nodes, edgesList);

  // 3. PageRank, inDegree, aur outDegree attach karo
  const inDegreeMap = new Map();
  const outDegreeMap = new Map();

  for (const edge of edgesList) {
    outDegreeMap.set(edge.source, (outDegreeMap.get(edge.source) || 0) + 1);
    inDegreeMap.set(edge.target, (inDegreeMap.get(edge.target) || 0) + 1);
  }

  for (const node of nodes) {
    node.pageRank = Number((pagerankScores.get(node.nodeId) || 0).toFixed(4));
    node.inDegree = inDegreeMap.get(node.nodeId) || 0;
    node.outDegree = outDegreeMap.get(node.nodeId) || 0;
  }

  return { nodes, edges: edgesList };
}

// Iterative PageRank Algorithm
export function computePageRank(nodes, edges, damping = 0.85, iterations = 25) {
  const n = nodes.length;
  const ranks = new Map();
  if (n === 0) return ranks;

  const initialRank = 1 / n;
  const outgoing = new Map();

  for (const node of nodes) {
    ranks.set(node.nodeId, initialRank);
    outgoing.set(node.nodeId, []);
  }

  for (const edge of edges) {
    if (outgoing.has(edge.source)) {
      outgoing.get(edge.source).push(edge.target);
    }
  }

  for (let iter = 0; iter < iterations; iter++) {
    const nextRanks = new Map();
    const base = (1 - damping) / n;
    let sinkSum = 0;

    // Jin nodes se koi outgoing edge nahi hoti (sink nodes), unka rank sab mein distribute hota hai
    for (const node of nodes) {
      const outList = outgoing.get(node.nodeId);
      if (outList.length === 0) {
        sinkSum += ranks.get(node.nodeId);
      }
    }

    for (const node of nodes) {
      nextRanks.set(node.nodeId, base + (damping * sinkSum) / n);
    }

    for (const edge of edges) {
      const outCount = outgoing.get(edge.source)?.length || 0;
      if (outCount > 0 && nextRanks.has(edge.target)) {
        const contribution = damping * (ranks.get(edge.source) / outCount);
        nextRanks.set(edge.target, nextRanks.get(edge.target) + contribution);
      }
    }

    for (const [key, val] of nextRanks.entries()) {
      ranks.set(key, val);
    }
  }

  return ranks;
}

// BFS Blast Radius: startNodeId ke badalne se kaun-kaun se nodes impact honge
export function getBlastRadiusBFS(startNodeId, edges, maxDepth = 4) {
  const adjacency = new Map();
  for (const edge of edges) {
    if (!adjacency.has(edge.source)) adjacency.set(edge.source, []);
    adjacency.get(edge.source).push(edge.target);
  }

  const visited = new Set([startNodeId]);
  const queue = [{ id: startNodeId, depth: 0 }];
  const impacted = [];

  while (queue.length > 0) {
    const { id, depth } = queue.shift();
    if (depth >= maxDepth) continue;

    const neighbors = adjacency.get(id) || [];
    for (const nextId of neighbors) {
      if (!visited.has(nextId)) {
        visited.add(nextId);
        impacted.push({ nodeId: nextId, depth: depth + 1 });
        queue.push({ id: nextId, depth: depth + 1 });
      }
    }
  }

  return impacted;
}

// Topological Sort + Cycle Detection (Kahn's Algorithm)
export function getTopologicalOrder(nodes, edges) {
  const inDegree = new Map();
  const adj = new Map();

  for (const node of nodes) {
    inDegree.set(node.nodeId, 0);
    adj.set(node.nodeId, []);
  }

  for (const edge of edges) {
    if (adj.has(edge.source) && inDegree.has(edge.target)) {
      adj.get(edge.source).push(edge.target);
      inDegree.set(edge.target, inDegree.get(edge.target) + 1);
    }
  }

  const queue = [];
  for (const [nodeId, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(nodeId);
  }

  const order = [];
  while (queue.length > 0) {
    const curr = queue.shift();
    order.push(curr);

    for (const next of adj.get(curr) || []) {
      const nextDeg = inDegree.get(next) - 1;
      inDegree.set(next, nextDeg);
      if (nextDeg === 0) queue.push(next);
    }
  }

  return {
    order,
    hasCycle: order.length < nodes.length,
  };
}