import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import type { Finding, Severity } from "@/shared/types/index";
import { SeverityBadge } from "@/shared/components/SeverityBadge";
import {
  groupFindingsByFile,
  filterFindingsBySeverity,
  sortFindingsBySeverity,
} from "./reportUtils";

interface FindingListProps {
  findings: Finding[];
  initialFilter?: Severity | "all";
}

const severityFilters: Array<Severity | "all"> = [
  "all",
  "error",
  "warning",
  "info",
];

export function FindingList({
  findings,
  initialFilter = "all",
}: FindingListProps) {
  const [filter, setFilter] = useState<Severity | "all">(initialFilter);
  const [collapsed, setCollapsed] = useState(new Set<string>());

  useEffect(() => {
    setFilter(initialFilter);
  }, [initialFilter]);

  const filtered = sortFindingsBySeverity(
    filterFindingsBySeverity(findings, filter),
  );
  const grouped = groupFindingsByFile(filtered);

  function toggleCollapse(file: string): void {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(file)) {
        next.delete(file);
      } else {
        next.add(file);
      }
      return next;
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        {severityFilters.map((s) => (
          <Button
            key={s}
            type="button"
            size="sm"
            variant={filter === s ? "default" : "secondary"}
            className="text-xs uppercase"
            onClick={() => { setFilter(s); }}
          >
            {s}
          </Button>
        ))}
      </div>

      {[...grouped.entries()].map(([file, fileFindings]) => (
        <div
          key={file}
          className="overflow-hidden rounded-lg border border-border bg-card"
        >
          <button
            type="button"
            className="flex w-full cursor-pointer items-center gap-2 bg-secondary px-4 py-3 text-left font-mono text-sm"
            onClick={() => { toggleCollapse(file); }}
          >
            <span className="text-xs text-muted-foreground">
              {collapsed.has(file) ? "\u25B6" : "\u25BC"}
            </span>
            <span className="flex-1">{file}</span>
            <span className="rounded-full bg-border px-2 py-0.5 text-xs text-muted-foreground">
              {fileFindings.length}
            </span>
          </button>

          {!collapsed.has(file) && (
            <div className="divide-y divide-border">
              {fileFindings.map((finding, i) => (
                <div
                  key={`${finding.checkId}-${String(finding.line ?? 0)}-${String(i)}`}
                  className="px-4 py-2 text-sm space-y-1"
                >
                  <div className="flex items-center gap-3">
                    <SeverityBadge severity={finding.severity} />
                    <span className="min-w-[120px] font-medium">
                      {finding.label}
                    </span>
                    <span className="text-muted-foreground">
                      {finding.desc}
                    </span>
                    {finding.line != null && (
                      <span className="shrink-0 font-mono text-xs text-muted-foreground/60">
                        L{finding.line}
                      </span>
                    )}
                    <a
                      href={finding.docs}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 text-xs text-primary hover:underline ml-auto"
                    >
                      docs
                    </a>
                  </div>
                  {finding.lineText && (
                    <code className="block truncate font-mono text-xs text-muted-foreground">
                      {finding.lineText}
                    </code>
                  )}
                  <p className="text-xs text-severity-info">
                    → {finding.migration}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}

      {grouped.size === 0 && (
        <p className="py-8 text-center text-muted-foreground">
          該当する検出項目はありません
        </p>
      )}
    </div>
  );
}
