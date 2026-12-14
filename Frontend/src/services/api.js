const RAW_API_URL =
  import.meta.env.VITE_API_URL?.trim() ||
  "https://codeatlas-backend-xj7n.onrender.com/api";

const BASE_URL = RAW_API_URL.replace(/\/+$/, "").endsWith("/api")
  ? RAW_API_URL.replace(/\/+$/, "")
  : `${RAW_API_URL.replace(/\/+$/, "")}/api`;

async function parseJsonSafe(res) {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(
      `Expected JSON from ${res.url} (status ${res.status}), got HTML/text instead.`
    );
  }
}

export async function analyzeRepository(repoUrl) {
  const res = await fetch(`${BASE_URL}/repos/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ repoUrl }),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) throw new Error(data.message || "Failed to analyze repository");
  return data;
}

export async function fetchRepos() {
  const res = await fetch(`${BASE_URL}/repos`);
  const data = await parseJsonSafe(res);
  if (!res.ok) throw new Error(data.message || "Failed to load repositories");
  return data.repos || [];
}

export async function fetchRepoGraph(repoId) {
  const res = await fetch(`${BASE_URL}/repos/${repoId}/graph`);
  const data = await parseJsonSafe(res);
  if (!res.ok) throw new Error(data.message || "Failed to load graph");
  return data;
}

export async function fetchNodeImpact(repoId, nodeId, maxDepth = 4) {
  const res = await fetch(
    `${BASE_URL}/repos/${repoId}/impact?nodeId=${encodeURIComponent(nodeId)}&maxDepth=${maxDepth}`
  );
  const data = await parseJsonSafe(res);
  if (!res.ok) throw new Error(data.message || "Failed to fetch impact");
  return data;
}

export async function sendGraphChat(repoId, message) {
  const res = await fetch(`${BASE_URL}/repos/${repoId}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message }),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) throw new Error(data.message || "Failed to send chat message");
  return data;
}

export async function clearRepoChat(repoId) {
  const res = await fetch(`${BASE_URL}/repos/${repoId}/chat`, {
    method: "DELETE",
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) throw new Error(data.message || "Failed to clear chat history");
  return data;
}