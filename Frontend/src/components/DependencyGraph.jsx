import { useCallback, useEffect, useMemo, useState } from "react";
import { ReactFlow, Background, Controls, MiniMap } from "@xyflow/react";
import { FiSearch, FiX } from "react-icons/fi";
import "@xyflow/react/dist/style.css";

export default function DependencyGraph({
  nodes = [],
  edges = [],
  selectedNodeId,
  impactedNodeIds = new Set(),
  onNodeClick,
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [rfInstance, setRfInstance] = useState(null);

  const impactedSet = useMemo(() => {
    if (impactedNodeIds instanceof Set) return impactedNodeIds;
    if (Array.isArray(impactedNodeIds)) return new Set(impactedNodeIds);
    return new Set();
  }, [impactedNodeIds]);

  const filteredNodes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return nodes.filter((node) => {
      const matchesType =
        typeFilter === "all" || (node.type || "").toLowerCase() === typeFilter;
      if (!matchesType) return false;

      if (!q) return true;
      const haystack = `${node.label || ""} ${node.filePath || ""} ${node.path || ""} ${node.nodeId || ""}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [nodes, searchQuery, typeFilter]);

  const visibleNodeIds = useMemo(
    () => new Set(filteredNodes.map((n) => n.nodeId)),
    [filteredNodes]
  );

  const rfNodes = useMemo(() => {
    const fileNodes = filteredNodes.filter((n) => n.type !== "function");
    const fnNodes = filteredNodes.filter((n) => n.type === "function");

    const mapGroup = (group, startY) => {
      const cols = Math.max(1, Math.ceil(Math.sqrt(group.length || 1)));
      return group.map((node, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const isSelected = node.nodeId === selectedNodeId;
        const isImpacted = impactedSet.has(node.nodeId);

        let borderColor = "#334155";
        let bgColor = node.type === "function" ? "#1e1b4b" : "#0f172a";

        if (isSelected) {
          borderColor = "#22d3ee";
          bgColor = "#083344";
        } else if (isImpacted) {
          borderColor = "#f43f5e";
          bgColor = "#4c0519";
        }

        const prValue = Number.isFinite(Number(node.pageRank))
          ? Number(node.pageRank).toFixed(4)
          : "0.0000";

        return {
          id: node.nodeId,
          position: { x: col * 265, y: startY + row * 130 },
          data: {
            label: (
              <div className="text-left">
                <div className="text-xs font-semibold text-white truncate max-w-[185px]">
                  {node.label}
                </div>
                <div className="text-[10px] text-slate-400 font-mono">
                  {node.type} · PR: {prValue}
                </div>
              </div>
            ),
            rawNode: node,
          },
          style: {
            background: bgColor,
            color: "#f8fafc",
            border: `2px solid ${borderColor}`,
            borderRadius: "10px",
            padding: "8px 12px",
            minWidth: "175px",
          },
        };
      });
    };

    const fileRows = Math.max(1, Math.ceil(Math.sqrt(fileNodes.length || 1)));
    const fnStartY = fileNodes.length > 0 ? fileRows * 130 + 90 : 0;

    return [...mapGroup(fileNodes, 0), ...mapGroup(fnNodes, fnStartY)];
  }, [filteredNodes, selectedNodeId, impactedSet]);

  const focusNode = useCallback(
    (targetNode) => {
      if (!rfInstance || !targetNode) return;
      const x = (targetNode.position?.x ?? 0) + 95;
      const y = (targetNode.position?.y ?? 0) + 35;
      rfInstance.setCenter(x, y, { zoom: 1.15, duration: 500 });
    },
    [rfInstance]
  );

  useEffect(() => {
    if (!selectedNodeId || !rfInstance) return;
    const found = rfNodes.find((n) => n.id === selectedNodeId);
    if (found) {
      focusNode(found);
    }
  }, [selectedNodeId, rfNodes, rfInstance, focusNode]);

  const rfEdges = useMemo(() => {
    return edges
      .filter(
        (edge) => visibleNodeIds.has(edge.source) && visibleNodeIds.has(edge.target)
      )
      .map((edge) => {
        const affectsImpacted =
          edge.source === selectedNodeId || impactedSet.has(edge.source);

        return {
          id: edge.edgeId,
          source: edge.source,
          target: edge.target,
          label: edge.relation,
          animated: affectsImpacted,
          style: {
            stroke: affectsImpacted ? "#fb7185" : "#64748b",
            strokeWidth: affectsImpacted ? 2 : 1.2,
          },
          labelStyle: { fill: "#94a3b8", fontSize: 10 },
        };
      });
  }, [edges, visibleNodeIds, selectedNodeId, impactedSet]);

  if (!nodes.length) {
    return (
      <div className="flex h-full items-center justify-center bg-slate-950 text-slate-400 text-sm">
        Enter a GitHub repository URL and click Analyze to render the interactive dependency graph.
      </div>
    );
  }

  return (
    <div className="relative h-full w-full bg-slate-950">
      <div className="absolute top-3 left-3 z-10 flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/90 p-2 backdrop-blur-sm shadow-lg">
        <div className="relative flex items-center">
          <FiSearch className="pointer-events-none absolute left-2.5 text-slate-400 text-xs" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search file or function..."
            className="w-44 sm:w-52 rounded-lg border border-slate-700 bg-slate-950 pl-7 pr-7 py-1.5 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              title="Clear search"
              className="absolute right-2 text-slate-400 hover:text-white cursor-pointer"
            >
              <FiX className="text-xs" />
            </button>
          )}
        </div>

        <div className="flex items-center rounded-lg border border-slate-800 bg-slate-950 p-0.5 text-[11px]">
          {["all", "file", "function"].map((type) => {
            const active = typeFilter === type;
            return (
              <button
                key={type}
                type="button"
                onClick={() => setTypeFilter(type)}
                className={`rounded-md px-2.5 py-1 capitalize transition cursor-pointer ${
                  active
                    ? "bg-cyan-500/20 text-cyan-300 font-medium"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {type}
              </button>
            );
          })}
        </div>

        <span className="px-1.5 font-mono text-[11px] text-slate-400">
          {filteredNodes.length}/{nodes.length}
        </span>
      </div>

      {filteredNodes.length === 0 ? (
        <div className="flex h-full items-center justify-center text-xs text-slate-400">
          No nodes match "{searchQuery}" ({typeFilter}).
        </div>
      ) : (
        <ReactFlow
          nodes={rfNodes}
          edges={rfEdges}
          onInit={setRfInstance}
          onNodeClick={(_, rfNode) => {
            focusNode(rfNode);
            onNodeClick?.(rfNode.data.rawNode);
          }}
          fitView
        >
          <Background color="#1e293b" gap={20} />
          <Controls />
          <MiniMap nodeColor="#38bdf8" maskColor="rgba(2, 6, 23, 0.7)" />
        </ReactFlow>
      )}
    </div>
  );
}