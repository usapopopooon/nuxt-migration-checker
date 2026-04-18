import type {
  CheckReport,
  CheckResponse,
  CheckErrorResponse,
} from "../types/index";

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function assertOk(
  data: CheckResponse | CheckErrorResponse,
  status: number,
): asserts data is CheckResponse {
  if (!data.ok) {
    throw new ApiError(data.error, status);
  }
}

export interface UploadedFile {
  path: string;
  content: string;
}

export async function checkFiles(
  files: UploadedFile[],
  dirName: string,
): Promise<CheckReport> {
  const res = await fetch("/api/check-files", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ files, dirName }),
  });

  const data = (await res.json()) as CheckResponse | CheckErrorResponse;
  assertOk(data, res.status);
  return data.report;
}

export async function checkZipFile(file: File): Promise<CheckReport> {
  const buffer = await file.arrayBuffer();

  const res = await fetch("/api/check-zip", {
    method: "POST",
    headers: { "Content-Type": "application/octet-stream" },
    body: buffer,
  });

  const data = (await res.json()) as CheckResponse | CheckErrorResponse;
  assertOk(data, res.status);
  return data.report;
}

export async function exportToExportsDir(
  reports: CheckReport[],
): Promise<string[]> {
  const res = await fetch("/api/export-to-exports", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reports }),
  });

  const data = (await res.json()) as
    | { ok: true; saved: string[] }
    | CheckErrorResponse;
  if (!data.ok) {
    throw new ApiError(data.error, res.status);
  }
  return data.saved;
}

export async function fetchTargets(): Promise<string[]> {
  const res = await fetch("/api/targets");
  const data = (await res.json()) as
    | { ok: true; targets: string[] }
    | CheckErrorResponse;
  if (!data.ok) {
    throw new ApiError(data.error, res.status);
  }
  return data.targets;
}

export async function checkTargets(
  targets: string[],
): Promise<{ reports: CheckReport[]; errors: string[] }> {
  const res = await fetch("/api/check-targets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ targets }),
  });

  const data = (await res.json()) as
    | { ok: true; reports: CheckReport[]; errors: string[] }
    | CheckErrorResponse;
  if (!data.ok) {
    throw new ApiError(data.error, res.status);
  }
  return { reports: data.reports, errors: data.errors };
}
