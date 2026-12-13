import mongoose from "mongoose";

const graphNodeSchema = new mongoose.Schema(
  {
    repoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Repo",
      required: true,
      index: true,
    },
    nodeId: { type: String, required: true }, // jaise "file:src/App.jsx" ya "fn:src/utils/auth.js:loginUser"
    label: { type: String, required: true },  // UI box par dikhne wala short naam
    filePath: { type: String, required: true },
    type: {
      type: String,
      enum: ["file", "function", "class"],
      default: "file",
    },
    codeSnippet: { type: String, default: "" },
    pageRank: { type: Number, default: 0 },
    inDegree: { type: Number, default: 0 },
    outDegree: { type: Number, default: 0 },
  },
  { timestamps: true }
);

graphNodeSchema.index({ repoId: 1, nodeId: 1 }, { unique: true });

export default mongoose.model("GraphNode", graphNodeSchema);