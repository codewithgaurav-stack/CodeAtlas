import mongoose from "mongoose";

const chatMessageSchema = new mongoose.Schema(
  {
    repoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Repo",
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ["user", "assistant"],
      required: true,
    },
    content: { type: String, required: true },
    referencedNodes: [{ type: String }],
  },
  { timestamps: true }
);

export default mongoose.model("ChatMessage", chatMessageSchema);