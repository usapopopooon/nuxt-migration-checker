export type Severity = "error" | "warning" | "info";

// 1 つの検出項目
export interface Finding {
  checkId: string;
  category: string;
  severity: Severity;
  label: string;
  desc: string;
  file: string;
  line?: number;
  lineText?: string;
  migration: string;
  docs: string;
}

// チェック単位のサマリー
export interface CheckSummary {
  checkId: string;
  category: string;
  severity: Severity;
  label: string;
  count: number;
  files: string[];
  docs: string;
}

export interface SeverityCount {
  error: number;
  warning: number;
  info: number;
}

export interface CheckReport {
  generatedAt: string;
  targetDir: string;
  durationMs: number;
  checkedFiles: number;
  totalFindings: number;
  severity: SeverityCount;
  checksSummary: CheckSummary[];
  findings: Finding[];
}

export type CheckResponse = { ok: true; report: CheckReport };
export type CheckErrorResponse = { ok: false; error: string };
