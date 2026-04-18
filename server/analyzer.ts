import fs from "node:fs";
import path from "node:path";
import type {
  CheckReport,
  Finding,
  CheckSummary,
  SeverityCount,
} from "./types";
import { allChecks } from "./checks/index";
import type { CheckContext } from "./checks/index";

export interface AnalyzerOptions {
  targetDir: string;
}

const TARGET_EXTENSIONS = new Set([".js", ".ts", ".vue"]);
const TARGET_DIRS = new Set([
  "plugins",
  "store",
  "middleware",
  "layouts",
  "pages",
]);
const EXCLUDE_DIRS = new Set(["node_modules", ".nuxt", "dist", ".git"]);

function walkDir(
  dir: string,
  rootDir: string,
  results: Map<string, string>,
): void {
  if (!fs.existsSync(dir)) return;

  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (EXCLUDE_DIRS.has(entry.name)) continue;
      walkDir(fullPath, rootDir, results);
    } else {
      const ext = path.extname(entry.name);
      if (TARGET_EXTENSIONS.has(ext)) {
        try {
          const content = fs.readFileSync(fullPath, "utf-8");
          const relPath = path.relative(rootDir, fullPath);
          results.set(relPath, content);
        } catch {
          // skip unreadable files (e.g. broken symlinks)
        }
      }
    }
  }
}

export function loadProjectFiles(rootDir: string): Map<string, string> {
  const files = new Map<string, string>();

  // Load nuxt.config files from root
  for (const name of ["nuxt.config.js", "nuxt.config.ts"]) {
    const filePath = path.join(rootDir, name);
    if (fs.existsSync(filePath)) {
      files.set(name, fs.readFileSync(filePath, "utf-8"));
    }
  }

  // Load files from target directories
  for (const dirName of TARGET_DIRS) {
    const dirPath = path.join(rootDir, dirName);
    if (fs.existsSync(dirPath)) {
      walkDir(dirPath, rootDir, files);
    }
  }

  return files;
}

export function buildChecksSummary(findings: Finding[]): CheckSummary[] {
  const map = new Map<
    string,
    { finding: Finding; count: number; files: Set<string> }
  >();

  for (const finding of findings) {
    const existing = map.get(finding.checkId);
    if (existing) {
      existing.count++;
      existing.files.add(finding.file);
    } else {
      map.set(finding.checkId, {
        finding,
        count: 1,
        files: new Set([finding.file]),
      });
    }
  }

  return [...map.values()]
    .map((entry) => ({
      checkId: entry.finding.checkId,
      category: entry.finding.category,
      severity: entry.finding.severity,
      label: entry.finding.label,
      count: entry.count,
      files: [...entry.files],
      docs: entry.finding.docs,
    }))
    .sort((a, b) => b.count - a.count);
}

export function countBySeverity(findings: Finding[]): SeverityCount {
  const counts: SeverityCount = { error: 0, warning: 0, info: 0 };
  for (const finding of findings) {
    counts[finding.severity]++;
  }
  return counts;
}

export function runCheck(options: AnalyzerOptions): CheckReport {
  const start = performance.now();
  const files = loadProjectFiles(options.targetDir);

  const ctx: CheckContext = {
    rootDir: options.targetDir,
    files,
  };

  const allFindings: Finding[] = [];
  for (const check of allChecks) {
    const results = check.run(ctx);
    allFindings.push(...results);
  }

  const durationMs = Math.round(performance.now() - start);

  return {
    generatedAt: new Date().toISOString(),
    targetDir: options.targetDir,
    durationMs,
    checkedFiles: files.size,
    totalFindings: allFindings.length,
    severity: countBySeverity(allFindings),
    checksSummary: buildChecksSummary(allFindings),
    findings: allFindings,
  };
}
