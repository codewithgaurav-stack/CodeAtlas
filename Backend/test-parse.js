import fs from "fs";
import path from "path";
import { parseCodebase } from "./services/astParser.js";
import { buildGraphFromParsedFiles, getBlastRadiusBFS, getTopologicalOrder } from "./services/graphEngine.js";

// Test ke liye Frontend/src ya kisi bhi local folder ka path de sakte ho
const targetDir = path.resolve("../Frontend/src");

if (!fs.existsSync(targetDir)) {
  console.error("Folder not found:", targetDir);
  process.exit(1);
}

const parsedFiles = parseCodebase(targetDir);
const { nodes, edges } = buildGraphFromParsedFiles(parsedFiles);
const topo = getTopologicalOrder(nodes, edges);

console.log("Parsed Files:", parsedFiles.length);
console.log("Total Nodes:", nodes.length);
console.log("Total Edges:", edges.length);
console.log("Has Dependency Cycle:", topo.hasCycle);

// Top 5 most important nodes by PageRank
const topNodes = [...nodes].sort((a, b) => b.pageRank - a.pageRank).slice(0, 5);
console.log("\nTop 5 Nodes by PageRank:");
for (const n of topNodes) {
  console.log(`- ${n.label} (${n.filePath}) | PageRank: ${n.pageRank} | in: ${n.inDegree}, out: ${n.outDegree}`);
}

// Pehle node ka blast radius test
if (nodes.length > 0) {
  const sampleId = nodes[0].nodeId;
  const impacted = getBlastRadiusBFS(sampleId, edges, 3);
  console.log(`\nBlast radius for [${sampleId}]: ${impacted.length} nodes impacted`);
}