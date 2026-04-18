import type {
  Finding,
  CheckSummary,
  Severity,
  CheckReport,
} from "@/shared/types/index";

export function groupFindingsByFile(
  findings: Finding[],
): Map<string, Finding[]> {
  const map = new Map<string, Finding[]>();
  for (const finding of findings) {
    const group = map.get(finding.file);
    if (group) {
      group.push(finding);
    } else {
      map.set(finding.file, [finding]);
    }
  }
  return map;
}

export function groupChecksByCategory(
  checks: CheckSummary[],
): Map<string, CheckSummary[]> {
  const map = new Map<string, CheckSummary[]>();
  for (const check of checks) {
    const group = map.get(check.category);
    if (group) {
      group.push(check);
    } else {
      map.set(check.category, [check]);
    }
  }
  return map;
}

export function filterFindingsBySeverity(
  findings: Finding[],
  severity: Severity | "all",
): Finding[] {
  if (severity === "all") return [...findings];
  return findings.filter((f) => f.severity === severity);
}

export function getTopChecks(
  report: CheckReport,
  n: number,
): CheckSummary[] {
  return [...report.checksSummary]
    .sort((a, b) => b.count - a.count)
    .slice(0, n);
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${String(ms)}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

const severityOrder: Record<Severity, number> = {
  error: 0,
  warning: 1,
  info: 2,
};

export function sortFindingsBySeverity(findings: Finding[]): Finding[] {
  return [...findings].sort(
    (a, b) => severityOrder[a.severity] - severityOrder[b.severity],
  );
}
