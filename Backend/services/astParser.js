import fs from "fs";
import path from "path";
import { parse } from "@babel/parser";
import traverseModule from "@babel/traverse";

const traverse = traverseModule.default || traverseModule;

const IGNORE_DIRS = new Set(["node_modules", ".git", "dist", "build", ".next", "coverage"]);
const CODE_EXTS = new Set([".js", ".jsx", ".mjs", ".cjs"]);

function walkFiles(dir, rootDir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(fullPath, rootDir, files);
    } else if (CODE_EXTS.has(path.extname(entry.name))) {
      const relPath = path.relative(rootDir, fullPath).replace(/\\/g, "/");
      files.push({ fullPath, relPath });
    }
  }
  return files;
}

function resolveRelativeImport(fromRelPath, importSource, allRelSet) {
  if (!importSource || !importSource.startsWith(".")) return null;

  const baseDir = path.posix.dirname(fromRelPath);
  const candidateBase = path.posix.normalize(path.posix.join(baseDir, importSource));

  const candidates = [
    candidateBase,
    ...Array.from(CODE_EXTS).map((ext) => `${candidateBase}${ext}`),
    ...Array.from(CODE_EXTS).map((ext) => `${candidateBase}/index${ext}`),
  ];

  for (const cand of candidates) {
    if (allRelSet.has(cand)) return cand;
  }
  return null;
}

export function parseCodebase(rootDir) {
  const files = walkFiles(rootDir, rootDir);
  const allRelSet = new Set(files.map((f) => f.relPath));

  const parsedFiles = [];

  for (const file of files) {
    const code = fs.readFileSync(file.fullPath, "utf8");
    let ast;

    try {
      ast = parse(code, {
        sourceType: "unambiguous",
        plugins: ["jsx"],
      });
    } catch {
      // Kisi file mein syntax issue ho to poora scan mat roko
      parsedFiles.push({
        filePath: file.relPath,
        codeSnippet: code.slice(0, 1200),
        importedFiles: [],
        functions: [],
        calledNames: [],
      });
      continue;
    }

    const importedFiles = new Set();
    const functions = [];
    const calledNames = new Set();

    traverse(ast, {
      ImportDeclaration(p) {
        const resolved = resolveRelativeImport(file.relPath, p.node.source.value, allRelSet);
        if (resolved) importedFiles.add(resolved);
      },
      CallExpression(p) {
        const callee = p.node.callee;
        // require("./foo") ko bhi import dependency maana ja sakta hai
        if (
          callee.type === "Identifier" &&
          callee.name === "require" &&
          p.node.arguments[0]?.type === "StringLiteral"
        ) {
          const resolved = resolveRelativeImport(
            file.relPath,
            p.node.arguments[0].value,
            allRelSet
          );
          if (resolved) importedFiles.add(resolved);
        } else if (callee.type === "Identifier") {
          calledNames.add(callee.name);
        } else if (callee.type === "MemberExpression" && callee.property?.type === "Identifier") {
          calledNames.add(callee.property.name);
        }
      },
      FunctionDeclaration(p) {
        if (p.node.id?.name) {
          functions.push({
            name: p.node.id.name,
            line: p.node.loc?.start?.line || 1,
          });
        }
      },
      VariableDeclarator(p) {
        const init = p.node.init;
        if (
          p.node.id?.type === "Identifier" &&
          init &&
          (init.type === "ArrowFunctionExpression" || init.type === "FunctionExpression")
        ) {
          functions.push({
            name: p.node.id.name,
            line: p.node.loc?.start?.line || 1,
          });
        }
      },
    });

    parsedFiles.push({
      filePath: file.relPath,
      codeSnippet: code.slice(0, 1200),
      importedFiles: Array.from(importedFiles),
      functions,
      calledNames: Array.from(calledNames),
    });
  }

  return parsedFiles;
}