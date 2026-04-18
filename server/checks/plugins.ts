import type { Finding } from "../types";
import type { CheckContext, CheckModule } from "./nuxtConfig";

function isPluginFile(filePath: string): boolean {
  const parts = filePath.split("/");
  return parts.includes("plugins");
}

export const pluginsCheck: CheckModule = {
  id: "plugins",
  category: "plugins 互換性",
  run(ctx: CheckContext) {
    const findings: Finding[] = [];

    for (const [filePath, content] of ctx.files) {
      if (!isPluginFile(filePath)) continue;

      const lines = content.split("\n");

      // plugin_export_function: export default function or export default (ctx
      const exportFnRe =
        /export\s+default\s+function|export\s+default\s+\(ctx/gm;
      let match: RegExpExecArray | null;
      while ((match = exportFnRe.exec(content)) !== null) {
        const lineNum = content.substring(0, match.index).split("\n").length;
        findings.push({
          checkId: "plugin_export_function",
          category: "plugins 互換性",
          severity: "error",
          label: "export default function",
          desc: "Nuxt 2 形式のプラグインエクスポートが検出されました",
          file: filePath,
          line: lineNum,
          lineText: lines[lineNum - 1]?.trim() ?? "",
          migration: "defineNuxtPlugin() に書き換え",
          docs: "https://nuxt.com/docs/migration/plugins-and-middleware",
        });
      }

      // plugin_inject: inject('key', value)
      const injectRe = /\binject\s*\(\s*['"`]/gm;
      while ((match = injectRe.exec(content)) !== null) {
        const lineNum = content.substring(0, match.index).split("\n").length;
        findings.push({
          checkId: "plugin_inject",
          category: "plugins 互換性",
          severity: "error",
          label: "inject 使用",
          desc: "inject() パターンが検出されました",
          file: filePath,
          line: lineNum,
          lineText: lines[lineNum - 1]?.trim() ?? "",
          migration:
            "nuxtApp.provide('key', value) + useNuxtApp() に変更",
          docs: "https://nuxt.com/docs/migration/plugins-and-middleware",
        });
      }

      // plugin_ctx_access: ctx.app, ctx.store, ctx.route, ctx.redirect
      const ctxRe = /\bctx\.(app|store|route|redirect)\b/gm;
      while ((match = ctxRe.exec(content)) !== null) {
        const lineNum = content.substring(0, match.index).split("\n").length;
        findings.push({
          checkId: "plugin_ctx_access",
          category: "plugins 互換性",
          severity: "error",
          label: "context アクセス",
          desc: `${match[0]} が検出されました`,
          file: filePath,
          line: lineNum,
          lineText: lines[lineNum - 1]?.trim() ?? "",
          migration:
            "useNuxtApp(), useRouter(), useRoute() に移行",
          docs: "https://nuxt.com/docs/migration/plugins-and-middleware",
        });
      }

      // plugin_vue_use: Vue.use(
      const vueUseRe = /\bVue\.use\s*\(/gm;
      while ((match = vueUseRe.exec(content)) !== null) {
        const lineNum = content.substring(0, match.index).split("\n").length;
        findings.push({
          checkId: "plugin_vue_use",
          category: "plugins 互換性",
          severity: "warning",
          label: "Vue.use()",
          desc: "Vue.use() が検出されました",
          file: filePath,
          line: lineNum,
          lineText: lines[lineNum - 1]?.trim() ?? "",
          migration:
            "Nuxt plugin 内で nuxtApp.vueApp.use() に変更",
          docs: "https://nuxt.com/docs/migration/plugins-and-middleware",
        });
      }

      // plugin_no_define: export default without defineNuxtPlugin
      const hasExportDefault = /\bexport\s+default\b/.test(content);
      const hasDefineNuxtPlugin = /\bdefineNuxtPlugin\b/.test(content);
      if (hasExportDefault && !hasDefineNuxtPlugin) {
        findings.push({
          checkId: "plugin_no_define",
          category: "plugins 互換性",
          severity: "warning",
          label: "defineNuxtPlugin 未使用",
          desc: "export default があるが defineNuxtPlugin が使われていません",
          file: filePath,
          migration:
            "defineNuxtPlugin(() => { ... }) でラップ",
          docs: "https://nuxt.com/docs/migration/plugins-and-middleware",
        });
      }

      // plugin_client_server: no .client or .server suffix
      const fileName = filePath.split("/").pop() ?? "";
      if (
        !fileName.includes(".client") &&
        !fileName.includes(".server")
      ) {
        findings.push({
          checkId: "plugin_client_server",
          category: "plugins 互換性",
          severity: "info",
          label: "client/server 分離",
          desc: "ファイル名に .client/.server サフィックスがありません",
          file: filePath,
          migration:
            "Nuxt 3 では .client.ts / .server.ts サフィックスで制御可能",
          docs: "https://nuxt.com/docs/migration/plugins-and-middleware",
        });
      }
    }

    return findings;
  },
};
