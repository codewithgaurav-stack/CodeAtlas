# CodeAtlas

Full-stack codebase intelligence and dependency analysis engine built with the **MERN stack**, **Babel AST**, **React Flow (`@xyflow/react`)**, and **Google Gemini (`@google/genai`)**.

## Architecture Overview

```text
GitHub Repo URL
   │
   ▼
simple-git Cloner ──▶ @babel/parser & @babel/traverse (AST Extraction)
                               │
                               ▼
              Graph Engine (PageRank · Cycle/Topo Check · BFS Blast Radius)
                               │
                 ┌─────────────┴─────────────┐
                 ▼                           ▼
     MongoDB (Repos, Nodes,         GraphRAG Service (Context Retrieval
      Edges, ChatMessages)           + Gemini AI / Graph Fallback)
                 │                           │
                 └─────────────┬─────────────┘
                               ▼
                 React Flow Graph + Inspector + Q&A UI