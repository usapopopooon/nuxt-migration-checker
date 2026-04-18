import type { Finding } from "../types";
import type { CheckContext, CheckModule } from "./nuxtConfig";

function isLayoutFile(filePath: string): boolean {
  const parts = filePath.split("/");
  return parts.includes("layouts");
}

function isPageFile(filePath: string): boolean {
  const parts = filePath.split("/");
  return parts.includes("pages");
}

export const layoutsCheck: CheckModule = {
  id: "layouts",
  category: "layouts 構造",
  run(ctx: CheckContext) {
    const findings: Finding[] = [];

    for (const [filePath, content] of ctx.files) {
      if (!isLayoutFile(filePath)) continue;

      const lines = content.split("\n");
      let match: RegExpExecArray | null;

      // layout_nuxt_tag: <Nuxt /> or <Nuxt/>
      const nuxtTagRe = /<Nuxt\s*\/?>/gm;
      while ((match = nuxtTagRe.exec(content)) !== null) {
        const lineNum = content.substring(0, match.index).split("\n").length;
        findings.push({
          checkId: "layout_nuxt_tag",
          category: "layouts 構造",
          severity: "error",
          label: "<Nuxt /> コンポーネント",
          desc: "<Nuxt /> が検出されました",
          file: filePath,
          line: lineNum,
          lineText: lines[lineNum - 1]?.trim() ?? "",
          migration: "<slot /> に変更",
          docs: "https://nuxt.com/docs/migration/pages-and-layouts",
        });
      }

      // layout_error_prop: layouts/error.vue
      const fileName = filePath.split("/").pop() ?? "";
      if (fileName === "error.vue") {
        findings.push({
          checkId: "layout_error_prop",
          category: "layouts 構造",
          severity: "warning",
          label: "error layout",
          desc: "layouts/error.vue が存在します",
          file: filePath,
          migration: "error.vue をプロジェクトルートに移動",
          docs: "https://nuxt.com/docs/migration/pages-and-layouts",
        });
      }

      // layout_nested: <Nuxt /> with surrounding markup
      const templateMatch =
        /<template[^>]*>([\s\S]*?)<\/template>/u.exec(content);
      if (templateMatch) {
        const templateContent = templateMatch[1];
        const hasNuxt = /<Nuxt\s*\/?>/.test(templateContent);
        if (hasNuxt) {
          const trimmed = templateContent
            .replace(/<Nuxt\s*\/?>/g, "")
            .trim();
          if (trimmed.length > 0) {
            findings.push({
              checkId: "layout_nested",
              category: "layouts 構造",
              severity: "warning",
              label: "ネストレイアウト",
              desc: "<Nuxt /> の前後にレイアウト固有のマークアップがあります",
              file: filePath,
              migration:
                "<NuxtPage /> + ネストルーティングで対応",
              docs: "https://nuxt.com/docs/migration/pages-and-layouts",
            });
          }
        }
      }
    }

    // layout_option: pages with layout property
    for (const [filePath, content] of ctx.files) {
      if (!isPageFile(filePath)) continue;

      const lines = content.split("\n");
      const layoutOptRe = /\blayout\s*:\s*['"`]\w+/gm;
      let match: RegExpExecArray | null;
      while ((match = layoutOptRe.exec(content)) !== null) {
        const lineNum = content.substring(0, match.index).split("\n").length;
        findings.push({
          checkId: "layout_option",
          category: "layouts 構造",
          severity: "info",
          label: "layout オプション使用",
          desc: "ページコンポーネント内の layout プロパティが検出されました",
          file: filePath,
          line: lineNum,
          lineText: lines[lineNum - 1]?.trim() ?? "",
          migration:
            "definePageMeta({ layout: 'name' }) に変更",
          docs: "https://nuxt.com/docs/migration/pages-and-layouts",
        });
      }
    }

    return findings;
  },
};
