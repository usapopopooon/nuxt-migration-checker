import { useState } from "react";
import type { CheckReport } from "@/shared/types/index";
import {
  checkFiles,
  checkZipFile,
  checkTargets,
  type UploadedFile,
} from "@/shared/utils/api";

export type CheckStatus = "idle" | "checking" | "done" | "error";

export interface CheckProgress {
  current: number;
  total: number;
  dirName: string;
}

export interface UseCheckReturn {
  status: CheckStatus;
  reports: CheckReport[];
  currentIndex: number;
  errorMessage: string | null;
  progress: CheckProgress | null;
  checkDirectory: (files: UploadedFile[], dirName: string) => Promise<void>;
  checkMultipleDirectories: (
    dirs: { files: UploadedFile[]; dirName: string }[],
  ) => Promise<void>;
  checkZip: (file: File) => Promise<void>;
  checkFromTargets: (targets: string[]) => Promise<void>;
  loadReport: (report: CheckReport) => void;
  setCurrentIndex: (index: number) => void;
  removeReport: (index: number) => void;
  reset: () => void;
}

export function useCheck(): UseCheckReturn {
  const [status, setStatus] = useState<CheckStatus>("idle");
  const [reports, setReports] = useState<CheckReport[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [progress, setProgress] = useState<CheckProgress | null>(null);

  async function checkDirectory(
    files: UploadedFile[],
    dirName: string,
  ): Promise<void> {
    setStatus("checking");
    setErrorMessage(null);
    setProgress({ current: 1, total: 1, dirName });

    try {
      const result = await checkFiles(files, dirName);
      setReports((prev) => [...prev, result]);
      setCurrentIndex((prev) =>
        prev === 0 && reports.length === 0 ? 0 : reports.length,
      );
      setStatus("done");
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : "Unknown error");
      setStatus("error");
    } finally {
      setProgress(null);
    }
  }

  async function checkMultipleDirectories(
    dirs: { files: UploadedFile[]; dirName: string }[],
  ): Promise<void> {
    setStatus("checking");
    setErrorMessage(null);

    const newReports: CheckReport[] = [];
    const errors: string[] = [];

    for (let i = 0; i < dirs.length; i++) {
      const dir = dirs[i];
      setProgress({
        current: i + 1,
        total: dirs.length,
        dirName: dir.dirName,
      });

      try {
        const result = await checkFiles(dir.files, dir.dirName);
        newReports.push(result);
      } catch (e) {
        errors.push(
          `${dir.dirName}: ${e instanceof Error ? e.message : "Unknown error"}`,
        );
      }
    }

    setProgress(null);

    if (newReports.length > 0) {
      setReports((prev) => {
        setCurrentIndex(prev.length);
        return [...prev, ...newReports];
      });
      setStatus("done");
    }

    if (errors.length > 0) {
      setErrorMessage(errors.join("\n"));
      if (newReports.length === 0) {
        setStatus("error");
      }
    }
  }

  async function checkZip(file: File): Promise<void> {
    setStatus("checking");
    setErrorMessage(null);
    setProgress({ current: 1, total: 1, dirName: file.name });

    try {
      const result = await checkZipFile(file);
      setReports((prev) => [...prev, result]);
      setCurrentIndex((prev) =>
        prev === 0 && reports.length === 0 ? 0 : reports.length,
      );
      setStatus("done");
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : "Unknown error");
      setStatus("error");
    } finally {
      setProgress(null);
    }
  }

  async function checkFromTargets(targets: string[]): Promise<void> {
    setStatus("checking");
    setErrorMessage(null);
    setProgress({
      current: 1,
      total: targets.length,
      dirName: "targets.json",
    });

    try {
      const { reports: newReports, errors } = await checkTargets(targets);

      if (newReports.length > 0) {
        setReports((prev) => {
          setCurrentIndex(prev.length);
          return [...prev, ...newReports];
        });
        setStatus("done");
      }

      if (errors.length > 0) {
        setErrorMessage(errors.join("\n"));
        if (newReports.length === 0) {
          setStatus("error");
        }
      }
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : "Unknown error");
      setStatus("error");
    } finally {
      setProgress(null);
    }
  }

  function loadReport(loaded: CheckReport): void {
    setReports((prev) => [...prev, loaded]);
    setCurrentIndex((prev) =>
      prev === 0 && reports.length === 0 ? 0 : reports.length,
    );
    setStatus("done");
    setErrorMessage(null);
  }

  function removeReport(index: number): void {
    setReports((prev) => {
      const next = prev.filter((_, i) => i !== index);
      if (next.length === 0) {
        setStatus("idle");
        setCurrentIndex(0);
      } else {
        setCurrentIndex(Math.min(index, next.length - 1));
      }
      return next;
    });
  }

  function reset(): void {
    setStatus("idle");
    setReports([]);
    setCurrentIndex(0);
    setErrorMessage(null);
    setProgress(null);
  }

  return {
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
  };
}
