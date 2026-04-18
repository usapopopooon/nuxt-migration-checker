import type { Finding } from "../types";
import type { CheckContext, CheckModule } from "./nuxtConfig";

function isStoreFile(filePath: string): boolean {
  const parts = filePath.split("/");
  return parts.includes("store");
}

export const storeCheck: CheckModule = {
  id: "store",
  category: "store 構造",
  run(ctx: CheckContext) {
    const findings: Finding[] = [];
    const storeFiles: [string, string][] = [];

    for (const [filePath, content] of ctx.files) {
      if (isStoreFile(filePath)) {
        storeFiles.push([filePath, content]);
      }
    }

    // store_exists: store/ directory exists
    if (storeFiles.length > 0) {
      findings.push({
        checkId: "store_exists",
        category: "store 構造",
        severity: "warning",
        label: "Vuex store ディレクトリ",
        desc: "store/ ディレクトリが存在します",
        file: "store/",
        migration:
          "Pinia に移行するか、Vuex 4 を手動インストール",
        docs: "https://nuxt.com/docs/migration/configuration#vuex",
      });
    }

    for (const [filePath, content] of storeFiles) {
      const lines = content.split("\n");
      let match: RegExpExecArray | null;

      // store_classic_mode: new Vuex.Store()
      const classicRe = /new\s+Vuex\.Store\s*\(/gm;
      while ((match = classicRe.exec(content)) !== null) {
        const lineNum = content.substring(0, match.index).split("\n").length;
        findings.push({
          checkId: "store_classic_mode",
          category: "store 構造",
          severity: "error",
          label: "クラシックモード",
          desc: "new Vuex.Store() が検出されました",
          file: filePath,
          line: lineNum,
          lineText: lines[lineNum - 1]?.trim() ?? "",
          migration: "Pinia の defineStore() に書き換え",
          docs: "https://nuxt.com/docs/migration/configuration#vuex",
        });
      }

      // store_modules: multiple files in store/
      const storeFileCount = storeFiles.length;
      if (storeFileCount > 1 && filePath === storeFiles[0][0]) {
        findings.push({
          checkId: "store_modules",
          category: "store 構造",
          severity: "warning",
          label: "store モジュール",
          desc: `store/ 内に ${String(storeFileCount)} ファイルがあります`,
          file: "store/",
          migration: "各モジュールを個別の Pinia store に分割",
          docs: "https://nuxt.com/docs/migration/configuration#vuex",
        });
      }

      // store_state_function: state: { (not a function)
      const stateObjRe = /\bstate\s*:\s*\{/gm;
      while ((match = stateObjRe.exec(content)) !== null) {
        const lineNum = content.substring(0, match.index).split("\n").length;
        findings.push({
          checkId: "store_state_function",
          category: "store 構造",
          severity: "warning",
          label: "state が関数でない",
          desc: "state がオブジェクト直書きです",
          file: filePath,
          line: lineNum,
          lineText: lines[lineNum - 1]?.trim() ?? "",
          migration: "state: () => ({...}) に変更（Pinia 必須）",
          docs: "https://nuxt.com/docs/migration/configuration#vuex",
        });
      }

      // store_mutations: mutations property
      const mutationsRe = /\bmutations\s*:\s*\{/gm;
      while ((match = mutationsRe.exec(content)) !== null) {
        const lineNum = content.substring(0, match.index).split("\n").length;
        findings.push({
          checkId: "store_mutations",
          category: "store 構造",
          severity: "warning",
          label: "mutations 使用",
          desc: "mutations プロパティが検出されました",
          file: filePath,
          line: lineNum,
          lineText: lines[lineNum - 1]?.trim() ?? "",
          migration: "Pinia では mutations 廃止。actions に統合",
          docs: "https://nuxt.com/docs/migration/configuration#vuex",
        });
      }

      // store_nuxt_store_access: nuxtServerInit
      const nuxtServerInitRe = /\bnuxtServerInit\b/gm;
      while ((match = nuxtServerInitRe.exec(content)) !== null) {
        const lineNum = content.substring(0, match.index).split("\n").length;
        findings.push({
          checkId: "store_nuxt_store_access",
          category: "store 構造",
          severity: "error",
          label: "nuxtServerInit",
          desc: "nuxtServerInit アクションが検出されました",
          file: filePath,
          line: lineNum,
          lineText: lines[lineNum - 1]?.trim() ?? "",
          migration:
            "Nuxt 3 にはない。server/ API routes + useAsyncData で代替",
          docs: "https://nuxt.com/docs/migration/configuration#vuex",
        });
      }
    }

    return findings;
  },
};
