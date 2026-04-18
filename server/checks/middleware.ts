import type { Finding } from "../types";
import type { CheckContext, CheckModule } from "./nuxtConfig";

function isMiddlewareFile(filePath: string): boolean {
  const parts = filePath.split("/");
  return parts.includes("middleware");
}

export const middlewareCheck: CheckModule = {
  id: "middleware",
  category: "middleware 構造",
  run(ctx: CheckContext) {
    const findings: Finding[] = [];

    for (const [filePath, content] of ctx.files) {
      if (!isMiddlewareFile(filePath)) continue;

      const lines = content.split("\n");
      let match: RegExpExecArray | null;

      // mw_export_function: export default function
      const exportFnRe = /\bexport\s+default\s+function\b/gm;
      while ((match = exportFnRe.exec(content)) !== null) {
        const lineNum = content.substring(0, match.index).split("\n").length;
        findings.push({
          checkId: "mw_export_function",
          category: "middleware 構造",
          severity: "error",
          label: "export default function",
          desc: "Nuxt 2 形式のミドルウェアエクスポートが検出されました",
          file: filePath,
          line: lineNum,
          lineText: lines[lineNum - 1]?.trim() ?? "",
          migration: "defineNuxtRouteMiddleware() に書き換え",
          docs: "https://nuxt.com/docs/migration/plugins-and-middleware",
        });
      }

      // mw_ctx_params: context, ctx, { redirect, route, store }
      const ctxParamsRe =
        /\bfunction\s*\(\s*(context|ctx|\{\s*(redirect|route|store))/gm;
      while ((match = ctxParamsRe.exec(content)) !== null) {
        const lineNum = content.substring(0, match.index).split("\n").length;
        findings.push({
          checkId: "mw_ctx_params",
          category: "middleware 構造",
          severity: "error",
          label: "context パラメータ",
          desc: "Nuxt 2 の context パラメータパターンが検出されました",
          file: filePath,
          line: lineNum,
          lineText: lines[lineNum - 1]?.trim() ?? "",
          migration: "to, from パラメータに変更",
          docs: "https://nuxt.com/docs/migration/plugins-and-middleware",
        });
      }

      // mw_redirect: redirect('/')
      const redirectRe = /\bredirect\s*\(\s*['"`]/gm;
      while ((match = redirectRe.exec(content)) !== null) {
        const lineNum = content.substring(0, match.index).split("\n").length;
        findings.push({
          checkId: "mw_redirect",
          category: "middleware 構造",
          severity: "warning",
          label: "redirect() 使用",
          desc: "redirect() が検出されました",
          file: filePath,
          line: lineNum,
          lineText: lines[lineNum - 1]?.trim() ?? "",
          migration: "navigateTo('/') に変更",
          docs: "https://nuxt.com/docs/migration/plugins-and-middleware",
        });
      }

      // mw_store_access: context.store / ctx.store / store.
      const storeAccessRe = /\b(context\.store|ctx\.store)\b/gm;
      while ((match = storeAccessRe.exec(content)) !== null) {
        const lineNum = content.substring(0, match.index).split("\n").length;
        findings.push({
          checkId: "mw_store_access",
          category: "middleware 構造",
          severity: "warning",
          label: "store アクセス",
          desc: `${match[0]} が検出されました`,
          file: filePath,
          line: lineNum,
          lineText: lines[lineNum - 1]?.trim() ?? "",
          migration: "useState or Pinia store に移行",
          docs: "https://nuxt.com/docs/migration/plugins-and-middleware",
        });
      }
    }

    // mw_named_global: check nuxt.config for router.middleware
    for (const [filePath, content] of ctx.files) {
      const name = filePath.split("/").pop() ?? "";
      if (name !== "nuxt.config.js" && name !== "nuxt.config.ts") continue;

      const routerMwRe = /router\s*:[\s\S]*?middleware/gm;
      let match: RegExpExecArray | null;
      while ((match = routerMwRe.exec(content)) !== null) {
        const lineNum = content.substring(0, match.index).split("\n").length;
        const lineLines = content.split("\n");
        findings.push({
          checkId: "mw_named_global",
          category: "middleware 構造",
          severity: "info",
          label: "名前付き/グローバルミドルウェア",
          desc: "nuxt.config 内の router.middleware 設定が検出されました",
          file: filePath,
          line: lineNum,
          lineText: lineLines[lineNum - 1]?.trim() ?? "",
          migration:
            "definePageMeta({ middleware: ['name'] }) に変更",
          docs: "https://nuxt.com/docs/migration/plugins-and-middleware",
        });
      }
    }

    return findings;
  },
};
