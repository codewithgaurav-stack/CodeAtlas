# CodeAtlas

**CodeAtlas** is a full-stack MERN repository intelligence and **GraphRAG** codebase analysis tool that clones public JavaScript/JSX repositories, parses files and functions via Babel AST, computes dependency graph analytics, and provides interactive graph visualization and architecture Q&A.

- **Live App:** https://codeatlas-frontend-kck6.onrender.com
- **Repository:** https://github.com/codewithgaurav-stack/CodeAtlas

---

## Key Features

- **Automated Repository Ingestion:** Clones public GitHub repositories using `simple-git`, parses JavaScript/JSX files and functions with Babel AST (`@babel/parser`, `@babel/traverse`), and stores nodes, edges, and chat history in MongoDB.
- **Graph & Impact Analytics:** Computes **PageRank** centrality, **topological ordering**, **cycle detection**, and **BFS downstream blast-radius** impact for selected nodes.
- **Interactive Dependency Graph:** Built with React Flow (`@xyflow/react`) and Tailwind CSS with node search, file/function filters, grouped layout, smooth pan/zoom focus, and a code inspector panel.
- **GraphRAG Codebase Assistant:** Retrieves relevant graph nodes and dependency edges to answer architecture and impact questions via Google Gemini (`@google/genai`), complete with referenced node chips, persistent/clearable chat history, and a graph-summary fallback when no API key is set.

---

## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS, React Flow (`@xyflow/react`)
- **Backend:** Node.js, Express.js, MongoDB & Mongoose, `simple-git`, `@babel/parser`, `@babel/traverse`
- **AI / RAG:** Google Gemini (`@google/genai`) with graph-context retrieval and fallback summary

---

## Project Structure

```text
CodeAtlas/
├── Backend/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── services/
│   └── server.js
├── Frontend/
│   ├── src/
│   └── package.json
└── README.md
