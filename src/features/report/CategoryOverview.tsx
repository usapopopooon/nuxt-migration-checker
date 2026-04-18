import type { CheckSummary, Severity } from "@/shared/types/index";
import { groupChecksByCategory } from "./reportUtils";

interface CategoryOverviewProps {
  checksSummary: CheckSummary[];
  onCheckClick: (checkId: string) => void;
}

const dotColor: Record<Severity, string> = {
  error: "bg-severity-error",
  warning: "bg-severity-warning",
  info: "bg-severity-info",
};

export function CategoryOverview({
  checksSummary,
  onCheckClick,
}: CategoryOverviewProps) {
  const grouped = groupChecksByCategory(checksSummary);

  return (
    <div className="space-y-6">
      {[...grouped.entries()].map(([category, checks]) => (
        <section key={category} className="space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
            {category}
          </h3>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3">
            {checks.map((check) => (
              <button
                key={check.checkId}
                type="button"
                className="cursor-pointer rounded-lg border border-border bg-card p-4 text-left transition-all hover:border-primary hover:ring-2 hover:ring-primary/20 active:scale-95"
                onClick={() => { onCheckClick(check.checkId); }}
              >
                <div className="mb-2 flex items-center gap-2">
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${dotColor[check.severity]}`}
                  />
                  <span className="text-sm font-bold">{check.label}</span>
                </div>
                <div className="mb-2 flex gap-3">
                  <span className="font-mono text-sm">
                    {check.count} 件
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {check.files.length} ファイル
                  </span>
                </div>
                <a
                  href={check.docs}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-primary hover:underline"
                  onClick={(e) => { e.stopPropagation(); }}
                >
                  docs
                </a>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
