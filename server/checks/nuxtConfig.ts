import type { Finding } from "../types";

export interface CheckContext {
  rootDir: string;
  files: Map<string, string>;
}

export interface CheckModule {
  id: string;
  category: string;
  run: (ctx: CheckContext) => Finding[];
}

interface ConfigCheck {
  checkId: string;
  label: string;
  severity: "error" | "warning" | "info";
  pattern: RegExp;
  migration: string;
  docs: string;
}

const CONFIG_CHECKS: ConfigCheck[] = [
  {
    checkId: "config_build_modules",
    label: "buildModules",
    severity: "warning",
    pattern: /\bbuildModules\s*:/,
    migration:
      "Nuxt 3 では modules に統合。buildModules の内容を modules に移動",
    docs: "https://nuxt.com/docs/migration/configuration",
  },
  {
    checkId: "config_public_runtime",
    label: "publicRuntimeConfig",
    severity: "error",
    pattern: /\bpublicRuntimeConfig\s*:/,
    migration: "runtimeConfig.public に書き換え",
    docs: "https://nuxt.com/docs/migration/configuration#runtime-config",
  },
  {
    checkId: "config_private_runtime",
    label: "privateRuntimeConfig",
    severity: "error",
    pattern: /\bprivateRuntimeConfig\s*:/,
    migration: "runtimeConfig の直下プロパティに書き換え",
    docs: "https://nuxt.com/docs/migration/configuration#runtime-config",
  },
  {
    checkId: "config_mode_spa",
    label: "mode: 'spa'",
    severity: "warning",
    pattern: /\bmode\s*:\s*['"]spa['"]/,
    migration: "ssr: false に変更",
    docs: "https://nuxt.com/docs/migration/configuration",
  },
  {
    checkId: "config_target_static",
    label: "target: 'static'",
    severity: "info",
    pattern: /\btarget\s*:\s*['"]static['"]/,
    migration: "nitro.prerender で制御。nuxi generate を使用",
    docs: "https://nuxt.com/docs/migration/configuration",
  },
  {
    checkId: "config_server_prop",
    label: "server プロパティ",
    severity: "warning",
    pattern: /\bserver\s*:\s*\{/,
    migration: "devServer または nitro.devServer に移動",
    docs: "https://nuxt.com/docs/migration/configuration",
  },
  {
    checkId: "config_head",
    label: "head プロパティ",
    severity: "warning",
    pattern: /\bhead\s*:\s*\{/,
    migration: "app.head に移動",
    docs: "https://nuxt.com/docs/migration/meta",
  },
  {
    checkId: "config_css",
    label: "css 配列",
    severity: "info",
    pattern: /\bcss\s*:\s*\[/,
    migration: "パスが正しいか確認。~ エイリアスは ~/ に統一",
    docs: "https://nuxt.com/docs/migration/configuration",
  },
  {
    checkId: "config_build_extend",
    label: "build.extend",
    severity: "error",
    pattern: /\bextend\s*\(/,
    migration:
      "webpack 設定は vite プロパティまたは nitro.rollupConfig に置き換え",
    docs: "https://nuxt.com/docs/migration/configuration#webpack",
  },
  {
    checkId: "config_axios",
    label: "@nuxtjs/axios",
    severity: "warning",
    pattern: /['"]@nuxtjs\/axios['"]/,
    migration: "useFetch / $fetch (ohmyfetch) に移行",
    docs: "https://nuxt.com/docs/migration/configuration",
  },
  {
    checkId: "config_auth",
    label: "@nuxtjs/auth",
    severity: "warning",
    pattern: /['"]@nuxtjs\/auth['"]/,
    migration:
      "Nuxt 3 互換のモジュール（sidebase/nuxt-auth 等）に移行",
    docs: "https://nuxt.com/docs/migration/configuration",
  },
  {
    checkId: "config_i18n",
    label: "@nuxtjs/i18n",
    severity: "info",
    pattern: /['"]@nuxtjs\/i18n['"]/,
    migration: "@nuxtjs/i18n の Nuxt 3 版に更新",
    docs: "https://nuxt.com/docs/migration/configuration",
  },
  {
    checkId: "config_router",
    label: "router カスタム設定",
    severity: "warning",
    pattern: /\brouter\s*:\s*\{/,
    migration: "app/router.options.ts でカスタマイズ",
    docs: "https://nuxt.com/docs/migration/configuration",
  },
  {
    checkId: "config_env",
    label: "env プロパティ",
    severity: "warning",
    pattern: /\benv\s*:\s*\{/,
    migration: "runtimeConfig に移行",
    docs: "https://nuxt.com/docs/migration/configuration",
  },
  {
    checkId: "config_loading",
    label: "loading プロパティ",
    severity: "info",
    pattern: /\bloading\s*:\s*\{/,
    migration: "<NuxtLoadingIndicator> コンポーネントに置き換え",
    docs: "https://nuxt.com/docs/migration/configuration",
  },
];

/**
 * Track brace nesting depth to determine if a match is at the top level
 * of the config object (depth <= 1 means top-level property).
 */
function isTopLevelMatch(
  content: string,
  matchIndex: number,
  checkId: string,
): boolean {
  // build.extend is expected inside a build block (depth 2)
  if (checkId === "config_build_extend") {
    let depth = 0;
    for (let i = 0; i < matchIndex; i++) {
      if (content[i] === "{") depth++;
      else if (content[i] === "}") depth--;
    }
    return depth >= 1;
  }

  let depth = 0;
  for (let i = 0; i < matchIndex; i++) {
    if (content[i] === "{") depth++;
    else if (content[i] === "}") depth--;
  }
  return depth <= 1;
}

function findConfigFiles(files: Map<string, string>): [string, string][] {
  const result: [string, string][] = [];
  for (const [filePath, content] of files) {
    const name = filePath.split("/").pop() ?? "";
    if (
      name === "nuxt.config.js" ||
      name === "nuxt.config.ts"
    ) {
      result.push([filePath, content]);
    }
  }
  return result;
}

export const nuxtConfigCheck: CheckModule = {
  id: "nuxtConfig",
  category: "nuxt.config 設定項目",
  run(ctx) {
    const findings: Finding[] = [];
    const configFiles = findConfigFiles(ctx.files);

    for (const [filePath, content] of configFiles) {
      const lines = content.split("\n");

      for (const check of CONFIG_CHECKS) {
        const regex = new RegExp(check.pattern.source, "gm");
        let match: RegExpExecArray | null;

        while ((match = regex.exec(content)) !== null) {
          if (!isTopLevelMatch(content, match.index, check.checkId)) continue;

          const beforeMatch = content.substring(0, match.index);
          const lineNum = beforeMatch.split("\n").length;
          const lineText = lines[lineNum - 1]?.trim() ?? "";

          findings.push({
            checkId: check.checkId,
            category: "nuxt.config 設定項目",
            severity: check.severity,
            label: check.label,
            desc: `nuxt.config 内で ${check.label} が検出されました`,
            file: filePath,
            line: lineNum,
            lineText,
            migration: check.migration,
            docs: check.docs,
          });
        }
      }
    }

    return findings;
  },
};
