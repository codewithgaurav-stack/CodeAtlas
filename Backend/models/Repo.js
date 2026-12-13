import mongoose from "mongoose";

const repoSchema = new mongoose.Schema(
  {
    repoUrl: { type: String, required: true },
    owner: { type: String, required: true },
    name: { type: String, required: true },
    status: {
      type: String,
      enum: ["pending", "cloning", "parsing", "building_graph", "ready", "failed"],
      default: "pending",
    },
    errorMessage: { type: String, default: "" },
    stats: {
      totalFiles: { type: Number, default: 0 },
      totalFunctions: { type: Number, default: 0 },
      totalEdges: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

export default mongoose.model("Repo", repoSchema);