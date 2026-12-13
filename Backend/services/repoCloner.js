import fs from "fs";
import path from "path";
import { simpleGit } from "simple-git";

const TEMP_ROOT = path.resolve("temp");

export function parseGitHubUrl(repoUrl) {
  const cleaned = repoUrl.trim().replace(/\.git$/, "").replace(/\/+$/, "");
  const match = cleaned.match(/^https?:\/\/github\.com\/([^/]+)\/([^/]+)$/i);
  if (!match) {
    throw new Error("Invalid GitHub repository URL. Example: https://github.com/owner/repo");
  }
  return {
    owner: match[1],
    name: match[2],
    cloneUrl: `https://github.com/${match[1]}/${match[2]}.git`,
  };
}

export async function cloneRepository(cloneUrl, repoId) {
  fs.mkdirSync(TEMP_ROOT, { recursive: true });
  const targetDir = path.join(TEMP_ROOT, String(repoId));

  if (fs.existsSync(targetDir)) {
    fs.rmSync(targetDir, { recursive: true, force: true });
  }

  const git = simpleGit();
  await git.clone(cloneUrl, targetDir, ["--depth", "1"]);
  return targetDir;
}

export function cleanupTempRepo(repoId) {
  const targetDir = path.join(TEMP_ROOT, String(repoId));
  if (fs.existsSync(targetDir)) {
    fs.rmSync(targetDir, { recursive: true, force: true });
  }
}