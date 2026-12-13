import { useState } from "react";
import { FiMessageSquare, FiSend, FiTrash2 } from "react-icons/fi";

const QUICK_PROMPTS = [
  "Which files have the highest PageRank?",
  "How are routes, controllers, and UI connected?",
  "What is the blast radius of changing core state?",
];

export default function GraphChatPanel({
  messages = [],
  onSendMessage,
  onClearChat = null,
  sending = false,
  disabled = false,
  onSelectNode = null,
}) {
  const [input, setInput] = useState("");

  const triggerSend = (text) => {
    const clean = text.trim();
    if (!clean || sending || disabled) return;
    onSendMessage?.(clean);
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    triggerSend(input);
    setInput("");
  };

  return (
    <div className="flex flex-col flex-1 border-t border-slate-800 min-h-0">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800/80 text-xs font-semibold text-slate-200">
        <div className="flex items-center gap-2">
          <FiMessageSquare className="text-cyan-400" />
          <span>GraphRAG Q&A</span>
        </div>
        {!disabled && messages.length > 0 && onClearChat && (
          <button
            type="button"
            onClick={onClearChat}
            disabled={sending}
            title="Clear chat history"
            className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] text-slate-400 hover:bg-slate-800 hover:text-rose-300 disabled:opacity-40 cursor-pointer"
          >
            <FiTrash2 className="text-[11px]" />
            <span>Clear</span>
          </button>
        )}
      </div>

      {!disabled && (
        <div className="px-3 pt-2.5 flex flex-wrap gap-1.5">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={sending}
              onClick={() => triggerSend(prompt)}
              className="rounded-full border border-slate-800 bg-slate-900/90 px-2.5 py-1 text-[10px] text-slate-300 hover:border-cyan-500/60 hover:text-cyan-200 disabled:opacity-40 cursor-pointer"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-3 space-y-2.5 text-xs">
        {messages.length === 0 ? (
          <div className="text-slate-500 text-center py-6">
            {disabled
              ? "Pehle koi repo analyze karo, phir architecture ya impact pooch sakte ho."
              : 'Poochho: "Kaunsi files sabse critical hain?" ya "Main flow kaise kaam kar raha hai?"'}
          </div>
        ) : (
          messages.map((msg, idx) => {
            const isUser = msg.role === "user";
            const refs = Array.isArray(msg.referencedNodes) ? msg.referencedNodes : [];

            return (
              <div
                key={msg._id || idx}
                className={`rounded-lg p-2.5 leading-relaxed ${
                  isUser
                    ? "bg-cyan-500/15 border border-cyan-500/30 text-cyan-100 ml-6"
                    : "bg-slate-900 border border-slate-800 text-slate-200 mr-2"
                }`}
              >
                <div className="whitespace-pre-wrap">{msg.content}</div>

                {!isUser && refs.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-slate-800/80 flex flex-wrap gap-1">
                    {refs.map((nodeId) => {
                      const shortLabel = String(nodeId).split(":").pop();
                      const ChipTag = onSelectNode ? "button" : "span";

                      return (
                        <ChipTag
                          key={nodeId}
                          {...(onSelectNode
                            ? {
                                type: "button",
                                onClick: () => onSelectNode(nodeId),
                              }
                            : {})}
                          title={nodeId}
                          className={`rounded bg-cyan-500/10 border border-cyan-500/25 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300 ${
                            onSelectNode ? "hover:bg-cyan-500/25 cursor-pointer" : ""
                          }`}
                        >
                          {shortLabel}
                        </ChipTag>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}

        {sending && (
          <div className="text-slate-400 italic px-2">
            Graph se context nikal kar jawab ban raha hai...
          </div>
        )}
      </div>

      <form onSubmit={handleSend} className="p-2.5 border-t border-slate-800 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={disabled || sending}
          placeholder={disabled ? "Analyze a repo first..." : "Ask about architecture or impact..."}
          className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={disabled || sending || !input.trim()}
          className="rounded-lg bg-cyan-500 px-3 py-2 text-slate-950 hover:bg-cyan-400 disabled:opacity-40 cursor-pointer"
        >
          <FiSend />
        </button>
      </form>
    </div>
  );
}