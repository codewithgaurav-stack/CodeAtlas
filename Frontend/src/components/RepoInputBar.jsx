import { useState } from "react";
import { FiGitBranch, FiSearch } from "react-icons/fi";

export default function RepoInputBar({
  onAnalyze,
  loading,
  repos = [],
  selectedRepoId,
  onSelectRepo,
}) {
  const [url, setUrl] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!url.trim() || loading) return;
    onAnalyze(url.trim());
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-900 px-4 py-3">
      <div className="flex items-center gap-2">
        <FiGitBranch className="text-cyan-400 text-xl" />
        <span className="font-bold tracking-wide text-white text-lg">CodeAtlas</span>
        <span className="hidden sm:inline text-xs text-slate-400 bg-slate-800 px-2 py-0.5 rounded">
          AST + GraphRAG
        </span>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-1 max-w-xl items-center gap-2">
        <div className="relative flex-1">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://github.com/owner/repo"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 pl-9 pr-3 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50 cursor-pointer"
        >
          {loading ? "Analyzing..." : "Analyze"}
        </button>
      </form>

      {repos.length > 0 && (
        <select
          value={selectedRepoId || ""}
          onChange={(e) => onSelectRepo(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-slate-200 focus:border-cyan-400 focus:outline-none"
        >
          <option value="">Recent Repos</option>
          {repos.map((r) => (
            <option key={r._id} value={r._id}>
              {r.owner}/{r.name} ({r.status})
            </option>
          ))}
        </select>
      )}
    </div>
  );
}