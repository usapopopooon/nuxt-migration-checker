import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useCheck } from "@/features/checker/useCheck";
import { CheckForm } from "@/features/checker/CheckForm";
import { ReportView } from "@/features/report/ReportView";
import { exportToExcel } from "@/features/report/exportReport";
import { exportToExportsDir } from "@/shared/utils/api";

export function App() {
  const {
    status,
    reports,
    currentIndex,
    errorMessage,
    progress,
    checkDirectory,
    checkMultipleDirectories,
    checkZip,
    checkFromTargets,
    loadReport,
    setCurrentIndex,
    removeReport,
    reset,
  } = useCheck();

  const currentReport = reports[currentIndex] ?? null;

  async function handleExportAll(): Promise<void> {
    for (const report of reports) {
      await exportToExcel(report);
    }
  }

  async function handleExportToExports(): Promise<void> {
    const saved = await exportToExportsDir(reports);
    alert(`exports/ に ${String(saved.length)} 件保存しました`);
  }

  return (
    <div className="mx-auto max-w-5xl min-h-screen px-6 py-10">
      <header className="mb-12 text-center">
        <h1 className="mb-2 text-4xl font-bold bg-gradient-to-r from-primary to-[oklch(0.65_0.2_300)] bg-clip-text text-transparent">
          Nuxt Migration Checker
        </h1>
        <p className="text-muted-foreground">
          Nuxt 2 → Nuxt 3 移行チェッカー — 構造・設定・互換性の問題を検出
        </p>
      </header>

      <main className="space-y-6">
        <CheckForm
          status={status}
          hasReports={reports.length > 0}
          progress={progress}
          onCheckDirectory={checkDirectory}
          onCheckMultiple={checkMultipleDirectories}
          onCheckZip={checkZip}
          onCheckFromTargets={checkFromTargets}
          onLoadReport={loadReport}
          onReset={reset}
          errorMessage={errorMessage}
        />

        {status === "idle" && reports.length === 0 && (
          <Card>
            <CardContent className="p-6">
              <h2 className="mb-3 text-lg font-bold">使い方</h2>
              <ol className="list-decimal space-y-2 pl-5 text-muted-foreground">
                <li>
                  「フォルダを選択」で Nuxt 2
                  プロジェクトのフォルダをキューに追加（複数回クリック可）
                </li>
                <li>
                  「診断開始」ボタンでまとめて実行、または「targets.json」でサーバー側直接診断
                </li>
                <li>
                  移行に必要な変更箇所がレポートで表示されます（対応方法付き）
                </li>
                <li>
                  複数プロジェクトの結果を個別にエクスポートできます
                </li>
              </ol>
            </CardContent>
          </Card>
        )}

        {status === "checking" && (
          <div className="flex flex-col items-center gap-4 py-16 text-muted-foreground">
            <div className="h-12 w-12 animate-pulse rounded-full bg-primary" />
            {progress ? (
              <p>
                診断中...{" "}
                {progress.total > 1
                  ? `(${String(progress.current)}/${String(progress.total)}) `
                  : ""}
                {progress.dirName}
              </p>
            ) : (
              <p>診断中...</p>
            )}
          </div>
        )}

        {reports.length > 0 && (
          <div className="space-y-4">
            {/* Project tabs */}
            <div className="flex items-center gap-2 flex-wrap">
              {reports.map((r, i) => (
                <button
                  key={`${r.targetDir}-${r.generatedAt}`}
                  onClick={() => { setCurrentIndex(i); }}
                  className={`group relative rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                    i === currentIndex
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                  }`}
                >
                  {r.targetDir}
                  <span
                    className={`ml-2 text-xs opacity-60 hover:opacity-100 ${
                      i === currentIndex
                        ? "text-primary-foreground"
                        : "text-muted-foreground hover:text-destructive"
                    }`}
                    onClick={(e) => {
                      e.stopPropagation();
                      removeReport(i);
                    }}
                  >
                    ×
                  </span>
                </button>
              ))}
              {reports.length >= 2 && (
                <div className="ml-auto flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void handleExportAll()}
                  >
                    全てダウンロード ({String(reports.length)}件)
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void handleExportToExports()}
                  >
                    exports/ に保存
                  </Button>
                </div>
              )}
            </div>

            <ReportView report={currentReport} />
          </div>
        )}
      </main>
    </div>
  );
}
