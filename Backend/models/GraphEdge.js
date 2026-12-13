import mongoose from "mongoose";

const graphEdgeSchema = new mongoose.Schema(
  {
    repoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Repo",
      required: true,
      index: true,
    },
    edgeId: { type: String, required: true },
    source: { type: String, required: true }, // jahan se dependency/call shuru hoti hai
    target: { type: String, required: true }, // jisko import ya call kiya ja raha hai
    relation: {
      type: String,
      enum: ["imports", "calls"],
      default: "imports",
    },
  },
  { timestamps: true }
);

graphEdgeSchema.index({ repoId: 1, edgeId: 1 }, { unique: true });

export default mongoose.model("GraphEdge", graphEdgeSchema);