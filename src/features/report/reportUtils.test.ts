import { describe, it, expect } from "vitest";
import type {
  Finding,
  CheckReport,
  CheckSummary,
} from "@/shared/types/index";
import {
  groupFindingsByFile,
  filterFindingsBySeverity,
  getTopChecks,
  formatDuration,
  sortFindingsBySeverity,
} from "./reportUtils";

function createFinding(overrides: Partial<Finding> = {}): Finding {
  return {
    checkId: "test",
    category: "test",
    severity: "error",
    label: "test",
    desc: "test",
    file: "test.vue",
    migration: "test migration",
    docs: "https://example.com",
    ...overrides,
  };
}

function createReport(checksSummary: CheckSummary[]): CheckReport {
  return {
    generatedAt: new Date().toISOString(),
    targetDir: "/tmp",
    durationMs: 100,
    checkedFiles: 10,
    totalFindings: 0,
    severity: { error: 0, warning: 0, info: 0 },
    checksSummary,
    findings: [],
  };
}

describe("groupFindingsByFile", () => {
  it("ファイル別にグループ化する", () => {
    const findings = [
      createFinding({ file: "a.vue" }),
      createFinding({ file: "b.vue" }),
      createFinding({ file: "a.vue" }),
    ];

    const grouped = groupFindingsByFile(findings);
    expect(grouped.get("a.vue")).toHaveLength(2);
    expect(grouped.get("b.vue")).toHaveLength(1);
  });

  it("挿入順を保持する", () => {
    const findings = [
      createFinding({ file: "b.vue" }),
      createFinding({ file: "a.vue" }),
      createFinding({ file: "c.vue" }),
    ];

    const grouped = groupFindingsByFile(findings);
    const keys = [...grouped.keys()];
    expect(keys).toEqual(["b.vue", "a.vue", "c.vue"]);
  });
});

describe("filterFindingsBySeverity", () => {
  const findings = [
    createFinding({ severity: "error" }),
    createFinding({ severity: "warning" }),
    createFinding({ severity: "info" }),
    createFinding({ severity: "error" }),
  ];

  it("all ですべて返す", () => {
    expect(filterFindingsBySeverity(findings, "all")).toHaveLength(4);
  });

  it("error のみフィルタ", () => {
    expect(filterFindingsBySeverity(findings, "error")).toHaveLength(2);
  });

  it("warning のみフィルタ", () => {
    expect(filterFindingsBySeverity(findings, "warning")).toHaveLength(1);
  });

  it("info のみフィルタ", () => {
    expect(filterFindingsBySeverity(findings, "info")).toHaveLength(1);
  });

  it("元配列を変更しない", () => {
    const original = [...findings];
    filterFindingsBySeverity(findings, "error");
    expect(findings).toEqual(original);
  });
});

describe("getTopChecks", () => {
  it("count 降順で上位 N 件を返す", () => {
    const checks: CheckSummary[] = [
      {
        checkId: "a",
        category: "c",
        severity: "error",
        label: "a",
        count: 5,
        files: [],
        docs: "",
      },
      {
        checkId: "b",
        category: "c",
        severity: "warning",
        label: "b",
        count: 10,
        files: [],
        docs: "",
      },
      {
        checkId: "c",
        category: "c",
        severity: "info",
        label: "c",
        count: 1,
        files: [],
        docs: "",
      },
    ];
    const report = createReport(checks);

    const top = getTopChecks(report, 2);
    expect(top).toHaveLength(2);
    expect(top[0]?.checkId).toBe("b");
    expect(top[1]?.checkId).toBe("a");
  });

  it("元配列を変更しない", () => {
    const checks: CheckSummary[] = [
      {
        checkId: "a",
        category: "c",
        severity: "error",
        label: "a",
        count: 5,
        files: [],
        docs: "",
      },
      {
        checkId: "b",
        category: "c",
        severity: "warning",
        label: "b",
        count: 10,
        files: [],
        docs: "",
      },
    ];
    const report = createReport(checks);
    const original = [...report.checksSummary];

    getTopChecks(report, 1);
    expect(report.checksSummary).toEqual(original);
  });
});

describe("formatDuration", () => {
  it("42ms を返す", () => {
    expect(formatDuration(42)).toBe("42ms");
  });

  it("2500ms を 2.5s に変換", () => {
    expect(formatDuration(2500)).toBe("2.5s");
  });

  it("999ms は ms 表記", () => {
    expect(formatDuration(999)).toBe("999ms");
  });

  it("1000ms は 1.0s", () => {
    expect(formatDuration(1000)).toBe("1.0s");
  });
});

describe("sortFindingsBySeverity", () => {
  it("error > warning > info 順にソート", () => {
    const findings = [
      createFinding({ severity: "info" }),
      createFinding({ severity: "error" }),
      createFinding({ severity: "warning" }),
    ];

    const sorted = sortFindingsBySeverity(findings);
    expect(sorted[0]?.severity).toBe("error");
    expect(sorted[1]?.severity).toBe("warning");
    expect(sorted[2]?.severity).toBe("info");
  });

  it("元配列を変更しない", () => {
    const findings = [
      createFinding({ severity: "info" }),
      createFinding({ severity: "error" }),
    ];
    const original = [...findings];

    sortFindingsBySeverity(findings);
    expect(findings).toEqual(original);
  });
});
