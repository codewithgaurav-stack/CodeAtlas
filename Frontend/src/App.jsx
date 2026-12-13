import { useEffect, useState } from "react";
import RepoInputBar from "./components/RepoInputBar";
import DependencyGraph from "./components/DependencyGraph";
import CodeInspector from "./components/CodeInspector";
import GraphChatPanel from "./components/GraphChatPanel";
import {
  analyzeRepository,
  fetchRepos,
  fetchRepoGraph,
  fetchNodeImpact,
  sendGraphChat,
  clearRepoChat,
} from "./services/api";

export default function App() {
  const [repos, setRepos] = useState([]);
  const [selectedRepoId, setSelectedRepoId] = useState("");
  const [activeRepo, setActiveRepo] = useState(null);
  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);
  const [chats, setChats] = useState([]);
  const [topoInfo, setTopoInfo] = useState(null);

  const [selectedNode, setSelectedNode] = useState(null);
  const [impactList, setImpactList] = useState([]);
  const [impactedNodeIds, setImpactedNodeIds] = useState(new Set());

  const [analyzing, setAnalyzing] = useState(false);
  const [sendingChat, setSendingChat] = useState(false);
  const [error, setError] = useState("");

  const loadRepoList = async () => {
    try {
      const list = await fetchRepos();
      setRepos(list);
      if (!selectedRepoId && list.length > 0) {
        handleSelectRepo(list[0]._id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadRepoList();
  }, []);

  const handleSelectRepo = async (repoId) => {
    if (!repoId) return;
    setError("");
    setSelectedRepoId(repoId);
    setSelectedNode(null);
    setImpactList([]);
    setImpactedNodeIds(new Set());

    try {
      const data = await fetchRepoGraph(repoId);
      setActiveRepo(data.repo);
      setNodes(data.nodes || []);
      setEdges(data.edges || []);
      setChats(data.chats || []);
      setTopoInfo(data.topological || null);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAnalyze = async (repoUrl) => {
    setError("");
    setAnalyzing(true);
    try {
      const result = await analyzeRepository(repoUrl);
      await loadRepoList();
      if (result.repo?._id) {
        await handleSelectRepo(result.repo._id);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleNodeClick = async (node) => {
    if (!node) return;
    setSelectedNode(node);
    if (!selectedRepoId || !node?.nodeId) return;

    try {
      const data = await fetchNodeImpact(selectedRepoId, node.nodeId, 4);
      const list = data.impacted || [];
      setImpactList(list);
      setImpactedNodeIds(new Set(list.map((i) => i.nodeId)));
    } catch (err) {
      console.error(err);
    }
  };

  const handleSelectNodeById = (nodeId) => {
    const matched = nodes.find((n) => n.nodeId === nodeId);
    if (matched) {
      handleNodeClick(matched);
    }
  };

  const handleClearBlastRadius = () => {
    setImpactList([]);
    setImpactedNodeIds(new Set());
  };

  const handleSendChat = async (message) => {
    if (!selectedRepoId) return;
    setSendingChat(true);
    setError("");

    const tempUserMsg = { role: "user", content: message };
    setChats((prev) => [...prev, tempUserMsg]);

    try {
      const data = await sendGraphChat(selectedRepoId, message);
      if (data.reply) {
        setChats((prev) => [...prev, data.reply]);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSendingChat(false);
    }
  };

  const handleClearChat = async () => {
    if (!selectedRepoId) return;
    try {
      await clearRepoChat(selectedRepoId);
      setChats([]);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-slate-950 text-white overflow-hidden">
      <RepoInputBar
        onAnalyze={handleAnalyze}
        loading={analyzing}
        repos={repos}
        selectedRepoId={selectedRepoId}
        onSelectRepo={handleSelectRepo}
      />

      {error && (
        <div className="bg-rose-950/90 border-b border-rose-800 px-4 py-2 text-xs text-rose-200">
          {error}
        </div>
      )}

      {activeRepo && (
        <div className="flex flex-wrap items-center gap-4 border-b border-slate-800/80 bg-slate-900/50 px-4 py-1.5 text-[11px] text-slate-300">
          <span className="font-semibold text-cyan-300">{activeRepo.owner}/{activeRepo.name}</span>
          <span>Files: <b>{activeRepo.stats?.totalFiles ?? 0}</b></span>
          <span>Functions: <b>{activeRepo.stats?.totalFunctions ?? 0}</b></span>
          <span>Nodes: <b>{nodes.length}</b></span>
          <span>Edges: <b>{edges.length}</b></span>
          <span>Status: <b className="uppercase">{activeRepo.status}</b></span>
        </div>
      )}

      <div className="flex flex-1 min-h-0 flex-col lg:flex-row">
        <div className="flex-1 min-h-[320px] lg:min-h-0">
          <DependencyGraph
            nodes={nodes}
            edges={edges}
            selectedNodeId={selectedNode?.nodeId}
            impactedNodeIds={impactedNodeIds}
            onNodeClick={handleNodeClick}
          />
        </div>

        <div className="w-full lg:w-[380px] border-t lg:border-t-0 lg:border-l border-slate-800 bg-slate-900/40 flex flex-col min-h-0">
          <CodeInspector
            selectedNode={selectedNode}
            impactList={impactList}
            topoInfo={topoInfo}
            onSelectNode={handleSelectNodeById}
            onClearBlastRadius={handleClearBlastRadius}
          />
          <GraphChatPanel
            messages={chats}
            onSendMessage={handleSendChat}
            onClearChat={handleClearChat}
            sending={sendingChat}
            disabled={!selectedRepoId}
            onSelectNode={handleSelectNodeById}
          />
        </div>
      </div>
    </div>
  );
}