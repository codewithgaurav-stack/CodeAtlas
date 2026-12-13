import Repo from "../models/Repo.js";
import GraphNode from "../models/GraphNode.js";
import GraphEdge from "../models/GraphEdge.js";
import ChatMessage from "../models/ChatMessage.js";
import { parseGitHubUrl, cloneRepository, cleanupTempRepo } from "../services/repoCloner.js";
import { parseCodebase } from "../services/astParser.js";
import {
    buildGraphFromParsedFiles,
    getBlastRadiusBFS,
    getTopologicalOrder,
} from "../services/graphEngine.js";
import { answerWithGraphRAG } from "../services/graphRagService.js";

function formatAnalyzeError(error) {
    const msg = (error?.message || "").toLowerCase();
    if (msg.includes("invalid github")) {
        return "Invalid GitHub URL. Use format like https://github.com/owner/repo";
    }
    if (
        msg.includes("authentication failed") ||
        msg.includes("repository not found") ||
        msg.includes("not found")
    ) {
        return "Repository not found or is private. Please provide a public GitHub repository URL.";
    }
    if (
        msg.includes("rate limit") ||
        msg.includes("429") ||
        msg.includes("too many requests")
    ) {
        return "GitHub or API rate limit reached. Please wait a bit and try again.";
    }
    if (
        msg.includes("enotfound") ||
        msg.includes("etimedout") ||
        msg.includes("network")
    ) {
        return "Network error while cloning or connecting to services. Check your internet connection.";
    }
    return error?.message || "Failed to analyze repository";
}

export const analyzeRepo = async (req, res) => {
    let repoDoc = null;

    try {
        const { repoUrl } = req.body;
        if (!repoUrl || !repoUrl.trim()) {
            return res.status(400).json({ message: "repoUrl is required" });
        }

        const { owner, name, cloneUrl } = parseGitHubUrl(repoUrl.trim());

        repoDoc = await Repo.findOne({ owner, name });
        if (repoDoc) {
            repoDoc.repoUrl = repoUrl.trim();
            repoDoc.status = "cloning";
            repoDoc.errorMessage = "";
            await repoDoc.save();
            await Promise.all([
                GraphNode.deleteMany({ repoId: repoDoc._id }),
                GraphEdge.deleteMany({ repoId: repoDoc._id }),
                ChatMessage.deleteMany({ repoId: repoDoc._id }),
            ]);
        } else {
            repoDoc = await Repo.create({
                repoUrl: repoUrl.trim(),
                owner,
                name,
                status: "cloning",
            });
        }

        const localDir = await cloneRepository(cloneUrl, repoDoc._id);

        repoDoc.status = "parsing";
        await repoDoc.save();

        const parsedFiles = parseCodebase(localDir);
        if (!parsedFiles || parsedFiles.length === 0) {
            throw new Error("Empty repository or no supported JavaScript/JSX files found to parse.");
        }

        repoDoc.status = "building_graph";
        await repoDoc.save();

        const { nodes, edges } = buildGraphFromParsedFiles(parsedFiles);

        if (nodes.length > 0) {
            await GraphNode.insertMany(
                nodes.map((n) => ({ ...n, repoId: repoDoc._id }))
            );
        }

        if (edges.length > 0) {
            await GraphEdge.insertMany(
                edges.map((e) => ({ ...e, repoId: repoDoc._id }))
            );
        }

        const totalFunctions = parsedFiles.reduce(
            (sum, f) => sum + (f.functions?.length || 0),
            0
        );

        repoDoc.status = "ready";
        repoDoc.stats = {
            totalFiles: parsedFiles.length,
            totalFunctions,
            totalEdges: edges.length,
        };
        await repoDoc.save();

        cleanupTempRepo(repoDoc._id);

        return res.status(201).json({
            repo: repoDoc,
            nodeCount: nodes.length,
            edgeCount: edges.length,
        });
    } catch (error) {
        const friendlyMessage = formatAnalyzeError(error);
        if (repoDoc) {
            repoDoc.status = "failed";
            repoDoc.errorMessage = friendlyMessage;
            await repoDoc.save().catch(() => { });
            cleanupTempRepo(repoDoc._id);
        }
        return res.status(500).json({ message: friendlyMessage });
    }
};

export const getRepos = async (req, res) => {
    try {
        const repos = await Repo.find().sort({ createdAt: -1 }).limit(20);
        return res.json({ repos });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

export const getRepoGraph = async (req, res) => {
    try {
        const { id } = req.params;
        const repo = await Repo.findById(id);
        if (!repo) {
            return res.status(404).json({ message: "Repository not found" });
        }

        const [nodes, edges, chats] = await Promise.all([
            GraphNode.find({ repoId: id }).sort({ pageRank: -1 }),
            GraphEdge.find({ repoId: id }),
            ChatMessage.find({ repoId: id }).sort({ createdAt: 1 }),
        ]);

        const topo = getTopologicalOrder(nodes, edges);

        return res.json({
            repo,
            nodes,
            edges,
            chats,
            topological: topo,
        });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

export const getNodeImpact = async (req, res) => {
    try {
        const { id } = req.params;
        const nodeId = decodeURIComponent(req.query.nodeId || "");
        const maxDepth = Number(req.query.maxDepth || 4);

        if (!nodeId) {
            return res.status(400).json({ message: "nodeId query param is required" });
        }

        const [nodes, edges] = await Promise.all([
            GraphNode.find({ repoId: id }),
            GraphEdge.find({ repoId: id }),
        ]);

        const nodeMap = new Map(nodes.map((n) => [n.nodeId, n]));
        const impactedRaw = getBlastRadiusBFS(nodeId, edges, maxDepth);

        const impacted = impactedRaw.map((item) => ({
            ...item,
            node: nodeMap.get(item.nodeId) || null,
        }));

        return res.json({
            sourceNodeId: nodeId,
            impactCount: impacted.length,
            impacted,
        });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

export const chatWithRepo = async (req, res) => {
    try {
        const { id } = req.params;
        const { message } = req.body;

        if (!message || !message.trim()) {
            return res.status(400).json({ message: "message is required" });
        }

        const repo = await Repo.findById(id);
        if (!repo) {
            return res.status(404).json({ message: "Repository not found" });
        }

        await ChatMessage.create({
            repoId: id,
            role: "user",
            content: message.trim(),
        });

        const { answer, referencedNodes } = await answerWithGraphRAG(id, message.trim());

        const assistantMsg = await ChatMessage.create({
            repoId: id,
            role: "assistant",
            content: answer,
            referencedNodes,
        });

        return res.json({
            reply: assistantMsg,
            referencedNodes,
        });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

export const clearRepoChat = async (req, res) => {
    try {
        const { id } = req.params;
        const repo = await Repo.findById(id);
        if (!repo) {
            return res.status(404).json({ message: "Repository not found" });
        }

        await ChatMessage.deleteMany({ repoId: id });
        return res.json({ message: "Chat history cleared" });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};