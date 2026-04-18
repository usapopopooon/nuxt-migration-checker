import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildChecksSummary, countBySeverity, runCheck } from "./analyzer";
import type { Finding } from "./types";

function createTmpDir(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), "checker-test-"));
}

function removeTmpDir(dir: string): void {
  fs.rmSync(dir, { recursive: true, force: true });
}

function createFinding(
  checkId: string,
  file: string,
  severity: "error" | "warning" | "info" = "error",
): Finding {
  return {
    checkId,
    category: "test",
    severity,
    label: checkId,
    desc: "test desc",
    file,
    migration: "test migration",
    docs: "https://example.com",
  };
}

// ── nuxtConfig checks ──
describe("nuxtConfig checks", () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = createTmpDir();
  });

  afterEach(() => {
    removeTmpDir(tmpDir);
  });

  it("buildModules を含む設定ファイルで検出", () => {
    fs.writeFileSync(
      path.join(tmpDir, "nuxt.config.js"),
      `export default {
  buildModules: ['@nuxtjs/tailwindcss'],
}`,
    );
    const report = runCheck({ targetDir: tmpDir });
    expect(
      report.findings.some((f) => f.checkId === "config_build_modules"),
    ).toBe(true);
  });

  it("publicRuntimeConfig / privateRuntimeConfig を検出", () => {
    fs.writeFileSync(
      path.join(tmpDir, "nuxt.config.js"),
      `export default {
  publicRuntimeConfig: { apiUrl: '' },
  privateRuntimeConfig: { secret: '' },
}`,
    );
    const report = runCheck({ targetDir: tmpDir });
    expect(
      report.findings.some((f) => f.checkId === "config_public_runtime"),
    ).toBe(true);
    expect(
      report.findings.some((f) => f.checkId === "config_private_runtime"),
    ).toBe(true);
  });

  it("mode: 'spa' を検出", () => {
    fs.writeFileSync(
      path.join(tmpDir, "nuxt.config.js"),
      `export default { mode: 'spa' }`,
    );
    const report = runCheck({ targetDir: tmpDir });
    expect(
      report.findings.some((f) => f.checkId === "config_mode_spa"),
    ).toBe(true);
  });

  it("build.extend を検出", () => {
    fs.writeFileSync(
      path.join(tmpDir, "nuxt.config.js"),
      `export default {
  build: {
    extend(config) { config.resolve.alias['~'] = ''; }
  }
}`,
    );
    const report = runCheck({ targetDir: tmpDir });
    expect(
      report.findings.some((f) => f.checkId === "config_build_extend"),
    ).toBe(true);
  });

  it("modules 内の @nuxtjs/axios を検出", () => {
    fs.writeFileSync(
      path.join(tmpDir, "nuxt.config.js"),
      `export default {
  modules: ['@nuxtjs/axios'],
}`,
    );
    const report = runCheck({ targetDir: tmpDir });
    expect(
      report.findings.some((f) => f.checkId === "config_axios"),
    ).toBe(true);
  });

  it("クリーンな Nuxt 3 設定で空配列を返す", () => {
    fs.writeFileSync(
      path.join(tmpDir, "nuxt.config.ts"),
      `export default defineNuxtConfig({
  modules: [],
  runtimeConfig: { public: {} },
})`,
    );
    const report = runCheck({ targetDir: tmpDir });
    // Should have no config-related findings (may have 0 or very few)
    const configFindings = report.findings.filter((f) =>
      f.checkId.startsWith("config_"),
    );
    expect(configFindings).toHaveLength(0);
  });
});

// ── plugins checks ──
describe("plugins checks", () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = createTmpDir();
    fs.mkdirSync(path.join(tmpDir, "plugins"));
  });

  afterEach(() => {
    removeTmpDir(tmpDir);
  });

  it("export default function(ctx, inject) パターンを検出", () => {
    fs.writeFileSync(
      path.join(tmpDir, "plugins", "api.js"),
      `export default function(ctx, inject) {
  inject('api', ctx.app.$axios);
}`,
    );
    const report = runCheck({ targetDir: tmpDir });
    expect(
      report.findings.some((f) => f.checkId === "plugin_export_function"),
    ).toBe(true);
  });

  it("inject() 使用を検出", () => {
    fs.writeFileSync(
      path.join(tmpDir, "plugins", "helper.js"),
      `export default function(ctx, inject) {
  inject('helper', () => {});
}`,
    );
    const report = runCheck({ targetDir: tmpDir });
    expect(
      report.findings.some((f) => f.checkId === "plugin_inject"),
    ).toBe(true);
  });

  it("defineNuxtPlugin 未使用を検出", () => {
    fs.writeFileSync(
      path.join(tmpDir, "plugins", "old.js"),
      `export default function() {}`,
    );
    const report = runCheck({ targetDir: tmpDir });
    expect(
      report.findings.some((f) => f.checkId === "plugin_no_define"),
    ).toBe(true);
  });

  it("Nuxt 3 形式のプラグインで export_function/no_define を返さない", () => {
    fs.writeFileSync(
      path.join(tmpDir, "plugins", "modern.ts"),
      `import { defineNuxtPlugin } from '#app';
export default defineNuxtPlugin(() => {});`,
    );
    const report = runCheck({ targetDir: tmpDir });
    expect(
      report.findings.some((f) => f.checkId === "plugin_export_function"),
    ).toBe(false);
    expect(
      report.findings.some((f) => f.checkId === "plugin_no_define"),
    ).toBe(false);
  });
});

// ── store checks ──
describe("store checks", () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = createTmpDir();
    fs.mkdirSync(path.join(tmpDir, "store"));
  });

  afterEach(() => {
    removeTmpDir(tmpDir);
  });

  it("store/ ディレクトリの存在を検出", () => {
    fs.writeFileSync(path.join(tmpDir, "store", "index.js"), "export default {}");
    const report = runCheck({ targetDir: tmpDir });
    expect(
      report.findings.some((f) => f.checkId === "store_exists"),
    ).toBe(true);
  });

  it("new Vuex.Store() を検出", () => {
    fs.writeFileSync(
      path.join(tmpDir, "store", "index.js"),
      `import Vuex from 'vuex';
export default new Vuex.Store({ state: {} });`,
    );
    const report = runCheck({ targetDir: tmpDir });
    expect(
      report.findings.some((f) => f.checkId === "store_classic_mode"),
    ).toBe(true);
  });

  it("mutations の存在を検出", () => {
    fs.writeFileSync(
      path.join(tmpDir, "store", "index.js"),
      `export default {
  mutations: { SET_VALUE(state, val) { state.value = val; } }
}`,
    );
    const report = runCheck({ targetDir: tmpDir });
    expect(
      report.findings.some((f) => f.checkId === "store_mutations"),
    ).toBe(true);
  });

  it("nuxtServerInit を検出", () => {
    fs.writeFileSync(
      path.join(tmpDir, "store", "index.js"),
      `export const actions = {
  nuxtServerInit({ commit }) { commit('init'); }
}`,
    );
    const report = runCheck({ targetDir: tmpDir });
    expect(
      report.findings.some((f) => f.checkId === "store_nuxt_store_access"),
    ).toBe(true);
  });
});

// ── middleware checks ──
describe("middleware checks", () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = createTmpDir();
    fs.mkdirSync(path.join(tmpDir, "middleware"));
  });

  afterEach(() => {
    removeTmpDir(tmpDir);
  });

  it("export default function(context) パターンを検出", () => {
    fs.writeFileSync(
      path.join(tmpDir, "middleware", "auth.js"),
      `export default function(context) {
  if (!context.store.state.user) context.redirect('/login');
}`,
    );
    const report = runCheck({ targetDir: tmpDir });
    expect(
      report.findings.some((f) => f.checkId === "mw_export_function"),
    ).toBe(true);
  });

  it("redirect() 使用を検出", () => {
    fs.writeFileSync(
      path.join(tmpDir, "middleware", "auth.js"),
      `export default function({ redirect }) {
  redirect('/login');
}`,
    );
    const report = runCheck({ targetDir: tmpDir });
    expect(
      report.findings.some((f) => f.checkId === "mw_redirect"),
    ).toBe(true);
  });

  it("Nuxt 3 形式のミドルウェアで export_function を返さない", () => {
    fs.writeFileSync(
      path.join(tmpDir, "middleware", "auth.ts"),
      `export default defineNuxtRouteMiddleware((to, from) => {
  if (!to.meta.auth) return navigateTo('/login');
});`,
    );
    const report = runCheck({ targetDir: tmpDir });
    expect(
      report.findings.some((f) => f.checkId === "mw_export_function"),
    ).toBe(false);
  });
});

// ── layouts checks ──
describe("layouts checks", () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = createTmpDir();
    fs.mkdirSync(path.join(tmpDir, "layouts"));
  });

  afterEach(() => {
    removeTmpDir(tmpDir);
  });

  it("<Nuxt /> を検出", () => {
    fs.writeFileSync(
      path.join(tmpDir, "layouts", "default.vue"),
      `<template>
  <div>
    <header>Header</header>
    <Nuxt />
    <footer>Footer</footer>
  </div>
</template>`,
    );
    const report = runCheck({ targetDir: tmpDir });
    expect(
      report.findings.some((f) => f.checkId === "layout_nuxt_tag"),
    ).toBe(true);
  });

  it("layouts/error.vue の存在を検出", () => {
    fs.writeFileSync(
      path.join(tmpDir, "layouts", "error.vue"),
      `<template><div>Error</div></template>`,
    );
    const report = runCheck({ targetDir: tmpDir });
    expect(
      report.findings.some((f) => f.checkId === "layout_error_prop"),
    ).toBe(true);
  });
});

// ── buildChecksSummary ──
describe("buildChecksSummary", () => {
  it("同一 checkId をまとめてカウントし count 降順でソート", () => {
    const findings = [
      createFinding("config_head", "nuxt.config.js"),
      createFinding("config_head", "nuxt.config.ts"),
      createFinding("config_head", "nuxt.config.js"),
      createFinding("config_axios", "nuxt.config.js"),
    ];

    const summary = buildChecksSummary(findings);
    expect(summary[0]?.checkId).toBe("config_head");
    expect(summary[0]?.count).toBe(3);
    expect(summary[1]?.checkId).toBe("config_axios");
    expect(summary[1]?.count).toBe(1);
  });

  it("files を重複なくリスト化", () => {
    const findings = [
      createFinding("config_head", "nuxt.config.js"),
      createFinding("config_head", "nuxt.config.js"),
      createFinding("config_head", "nuxt.config.ts"),
    ];

    const summary = buildChecksSummary(findings);
    expect(summary[0]?.files).toEqual(["nuxt.config.js", "nuxt.config.ts"]);
  });
});

// ── countBySeverity ──
describe("countBySeverity", () => {
  it("各 severity を正しくカウント", () => {
    const findings = [
      createFinding("a", "a.js", "error"),
      createFinding("b", "b.js", "error"),
      createFinding("c", "c.js", "warning"),
      createFinding("d", "d.js", "info"),
    ];

    const counts = countBySeverity(findings);
    expect(counts).toEqual({ error: 2, warning: 1, info: 1 });
  });

  it("空配列で {error:0, warning:0, info:0}", () => {
    expect(countBySeverity([])).toEqual({ error: 0, warning: 0, info: 0 });
  });
});
