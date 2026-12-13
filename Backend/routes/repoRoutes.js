import express from "express";
import {
  analyzeRepo,
  getRepos,
  getRepoGraph,
  getNodeImpact,
  chatWithRepo,
  clearRepoChat,
} from "../controllers/repoController.js";

const router = express.Router();

router.post("/analyze", analyzeRepo);
router.get("/", getRepos);
router.get("/:id/graph", getRepoGraph);
router.get("/:id/impact", getNodeImpact);
router.post("/:id/chat", chatWithRepo);
router.delete("/:id/chat", clearRepoChat);

export default router;