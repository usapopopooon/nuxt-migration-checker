import { useState, useTransition } from "react";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import type { CheckReport, Severity } from "@/shared/types/index";
import { StatsBar, type StatsFilter } from "./StatsBar";
import { CategoryOverview } from "./CategoryOverview";
import { FindingList } from "./FindingList";
import {
  CategoryOverviewSkeleton,
  FindingListSkeleton,
} from "./ReportSkeleton";
import { exportToExcel, exportToJson } from "./exportReport";

interface ReportViewProps {
  report: CheckReport;
}

export function ReportView({ report }: ReportViewProps) {
  const [activeTab, setActiveTab] = useState("categories");
  const [severityFilter, setSeverityFilter] = useState<Severity | "all">(
    "all",
  );
  const [activeStatsFilter, setActiveStatsFilter] =
    useState<StatsFilter | null>(null);
  const [detailCheck, setDetailCheck] = useState<{
    id: string;
    label: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleCheckClick(checkId: string): void {
    const check = report.checksSummary.find((c) => c.checkId === checkId);
    if (!check) return;
    startTransition(() => {
      setDetailCheck({ id: checkId, label: check.label });
      setActiveTab("detail");
      setActiveStatsFilter(null);
    });
  }

  function handleStatsClick(filter: StatsFilter): void {
    startTransition(() => {
      setActiveStatsFilter(filter);
      setDetailCheck(null);
      if (filter === "files" || filter === "all") {
        setSeverityFilter("all");
      } else {
        setSeverityFilter(filter);
      }
      setActiveTab("files");
    });
  }

  function handleTabChange(tab: string): void {
    startTransition(() => {
      setActiveTab(tab);
      if (tab !== "files") {
        setActiveStatsFilter(null);
      }
    });
  }

  const detailFindings = detailCheck
    ? report.findings.filter((f) => f.checkId === detailCheck.id)
    : [];

  function renderSkeleton(): React.ReactNode {
    if (activeTab === "categories") return <CategoryOverviewSkeleton />;
    return <FindingListSkeleton />;
  }

  return (
    <div className="space-y-6">
      <StatsBar
        report={report}
        onFilterClick={handleStatsClick}
        activeFilter={activeStatsFilter}
      />

      <div className="flex justify-end gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => void exportToExcel(report)}
        >
          Excel エクスポート
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => { exportToJson(report); }}
        >
          JSON 保存
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={handleTabChange}>
        <TabsList>
          <TabsTrigger value="categories">カテゴリ別</TabsTrigger>
          <TabsTrigger value="files">ファイル別</TabsTrigger>
          {detailCheck && (
            <TabsTrigger value="detail" className="gap-1">
              {detailCheck.label}
              <span
                className="ml-1 cursor-pointer text-muted-foreground hover:text-destructive"
                onClick={(e) => {
                  e.stopPropagation();
                  startTransition(() => {
                    setDetailCheck(null);
                    setActiveTab("categories");
                  });
                }}
              >
                ×
              </span>
            </TabsTrigger>
          )}
        </TabsList>

        {isPending ? (
          <div className="pt-2 animate-in fade-in-0 duration-150">
            {renderSkeleton()}
          </div>
        ) : (
          <>
            <TabsContent value="categories">
              <CategoryOverview
                checksSummary={report.checksSummary}
                onCheckClick={handleCheckClick}
              />
            </TabsContent>

            <TabsContent value="files">
              <FindingList
                findings={report.findings}
                initialFilter={severityFilter}
              />
            </TabsContent>

            {detailCheck && (
              <TabsContent value="detail">
                <FindingList findings={detailFindings} />
              </TabsContent>
            )}
          </>
        )}
      </Tabs>
    </div>
  );
}
