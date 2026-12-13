import { FiAlertTriangle, FiCode, FiXCircle } from "react-icons/fi";

export default function CodeInspector({
  selectedNode,
  impactList = [],
  topoInfo = null,
  onSelectNode = null,
  onClearBlastRadius = null,
}) {
  const formatPageRank = (val) => {
    const num = Number(val);
    if (!Number.isFinite(num)) return "0.0000";
    return num.toFixed(4);
  };

  return (
    <div className="p-4 text-xs text-slate-200 space-y-3 overflow-y-auto max-h-[55vh]">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-slate-100 font-semibold text-sm">
          <FiCode className="text-cyan-400" />
          <span>Code & Impact Inspector</span>
        </div>
        <div className="flex items-center gap-1.5">
          {impactList.length > 0 && onClearBlastRadius && (
            <button
              type="button"
              onClick={onClearBlastRadius}
              className="inline-flex items-center gap-1 rounded border border-rose-500/40 bg-rose-500/10 px-2 py-0.5 text-[10px] text-rose-200 hover:bg-rose-500/20 cursor-pointer"
            >
              <FiXCircle className="text-[11px]" />
              <span>Clear Blast Radius</span>
            </button>
          )}
          {selectedNode?.type && (
            <span className="rounded bg-slate-800 border border-slate-700 px-2 py-0.5 text-[10px] uppercase text-cyan-300">
              {selectedNode.type}
            </span>
          )}
        </div>
      </div>

      {topoInfo && (
        <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-3 space-y-1">
          <div className="text-slate-300 font-medium">Dependency Check</div>
          <div>
            Cycle Detected:{" "}
            <span className={topoInfo.hasCycle ? "text-rose-400" : "text-emerald-400"}>
              {topoInfo.hasCycle ? "Yes" : "No"}
            </span>
          </div>
          <div>Ordered Nodes: {topoInfo.order?.length || 0}</div>
        </div>
      )}

      {!selectedNode ? (
        <div className="rounded-lg border border-dashed border-slate-800 bg-slate-900/30 p-3 text-slate-400">
          Click any file or function node in the graph to inspect its details and blast radius.
        </div>
      ) : (
        <>
          <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-3 space-y-1">
            <div className="font-bold text-sm text-white break-all">{selectedNode.label}</div>
            <div className="text-[11px] text-slate-400 break-all">
              {selectedNode.filePath || selectedNode.path || selectedNode.nodeId}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded bg-slate-900 border border-slate-800 p-2">
              <div className="text-[10px] text-slate-400">PageRank</div>
              <div className="font-semibold text-cyan-400 font-mono">
                {formatPageRank(selectedNode.pageRank)}
              </div>
            </div>
            <div className="rounded bg-slate-900 border border-slate-800 p-2">
              <div className="text-[10px] text-slate-400">In / Out</div>
              <div className="font-semibold font-mono text-slate-100">
                {selectedNode.inDegree ?? 0} / {selectedNode.outDegree ?? 0}
              </div>
            </div>
            <div className="rounded bg-slate-900 border border-slate-800 p-2">
              <div className="text-[10px] text-slate-400">Blast Radius</div>
              <div className="font-semibold font-mono text-rose-400">{impactList.length}</div>
            </div>
          </div>

          {impactList.length > 0 && (
            <div className="rounded-lg border border-rose-900/60 bg-rose-950/30 p-2.5 space-y-1.5">
              <div className="flex items-center gap-1.5 text-rose-300 font-semibold">
                <FiAlertTriangle className="shrink-0" />
                <span>Impacted Downstream ({impactList.length})</span>
              </div>
              <div className="max-h-28 overflow-y-auto space-y-1 pr-1">
                {impactList.map((item) => {
                  const title = item.node?.label || item.nodeId;
                  const RowTag = onSelectNode ? "button" : "div";

                  return (
                    <RowTag
                      key={item.nodeId}
                      {...(onSelectNode
                        ? {
                            type: "button",
                            onClick: () => onSelectNode(item.nodeId),
                          }
                        : {})}
                      className={`w-full flex items-center justify-between text-left text-[11px] text-rose-200/90 rounded px-1.5 py-1 ${
                        onSelectNode ? "hover:bg-rose-900/40 cursor-pointer" : ""
                      }`}
                    >
                      <span className="truncate">{title}</span>
                      <span className="text-rose-400 ml-2 shrink-0 font-mono">
                        depth {item.depth}
                      </span>
                    </RowTag>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <div className="text-[11px] text-slate-400 mb-1">Snippet</div>
            <pre className="rounded-lg bg-slate-950 border border-slate-800 p-2.5 text-[11px] text-slate-300 overflow-x-auto max-h-40 whitespace-pre-wrap">
              {selectedNode.codeSnippet || selectedNode.snippet || "No snippet available."}
            </pre>
          </div>
        </>
      )}
    </div>
  );
}