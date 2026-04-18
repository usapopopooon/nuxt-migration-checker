# Nuxt Migration Checker — 検出ルール一覧

Nuxt 2 → Nuxt 3 移行において検出する構造・設定・互換性の問題。

---

## Error（必ず修正が必要）

Nuxt 3 で**動作しない**コード。そのままではビルドエラーまたは実行時エラーになる。

| チェックID | カテゴリ | ラベル | 検出対象 | 対応方法 |
|---|---|---|---|---|
| `config_public_runtime` | nuxt.config | publicRuntimeConfig | `publicRuntimeConfig:` プロパティ | `runtimeConfig.public` に書き換え |
| `config_private_runtime` | nuxt.config | privateRuntimeConfig | `privateRuntimeConfig:` プロパティ | `runtimeConfig` の直下プロパティに書き換え |
| `config_build_extend` | nuxt.config | build.extend | `build:` 内の `extend()` 関数 | `vite` プロパティまたは `nitro.rollupConfig` に置き換え |
| `plugin_export_function` | plugins | export default function | `export default function` / `export default (ctx` | `defineNuxtPlugin()` に書き換え |
| `plugin_inject` | plugins | inject 使用 | `inject('key', value)` パターン | `nuxtApp.provide('key', value)` + `useNuxtApp()` に変更 |
| `plugin_ctx_access` | plugins | context アクセス | `ctx.app`, `ctx.store`, `ctx.route`, `ctx.redirect` | `useNuxtApp()`, `useRouter()`, `useRoute()` に移行 |
| `store_classic_mode` | store | クラシックモード | `new Vuex.Store()` | Pinia の `defineStore()` に書き換え |
| `store_nuxt_store_access` | store | nuxtServerInit | `nuxtServerInit` アクション | `server/` API routes + `useAsyncData` で代替 |
| `mw_export_function` | middleware | export default function | `export default function` で始まるミドルウェア | `defineNuxtRouteMiddleware()` に書き換え |
| `mw_ctx_params` | middleware | context パラメータ | 引数に `context`, `ctx`, `{ redirect, route, store }` | `to`, `from` パラメータに変更 |
| `layout_nuxt_tag` | layouts | `<Nuxt />` コンポーネント | `<Nuxt />` または `<Nuxt/>` | `<slot />` に変更 |

---

## Warning（対応を推奨）

互換性に**問題がある可能性**がある。動作する場合もあるが、移行時に対応を推奨。

| チェックID | カテゴリ | ラベル | 検出対象 | 対応方法 |
|---|---|---|---|---|
| `config_build_modules` | nuxt.config | buildModules | `buildModules:` プロパティ | `modules` に統合。buildModules の内容を modules に移動 |
| `config_mode_spa` | nuxt.config | mode: 'spa' | `mode: 'spa'` / `mode: "spa"` | `ssr: false` に変更 |
| `config_server_prop` | nuxt.config | server プロパティ | `server: {` (host, port 等) | `devServer` または `nitro.devServer` に移動 |
| `config_head` | nuxt.config | head プロパティ | `head: {` トップレベル設定 | `app.head` に移動 |
| `config_axios` | nuxt.config | @nuxtjs/axios | modules 内の `@nuxtjs/axios` | `useFetch` / `$fetch` (ohmyfetch) に移行 |
| `config_auth` | nuxt.config | @nuxtjs/auth | modules 内の `@nuxtjs/auth` | Nuxt 3 互換モジュール（sidebase/nuxt-auth 等）に移行 |
| `config_router` | nuxt.config | router カスタム設定 | `router: {` プロパティ | `app/router.options.ts` でカスタマイズ |
| `config_env` | nuxt.config | env プロパティ | `env: {` トップレベル設定 | `runtimeConfig` に移行 |
| `plugin_vue_use` | plugins | Vue.use() | `Vue.use(` パターン | `nuxtApp.vueApp.use()` に変更 |
| `plugin_no_define` | plugins | defineNuxtPlugin 未使用 | `export default` があるが `defineNuxtPlugin` がない | `defineNuxtPlugin(() => { ... })` でラップ |
| `store_exists` | store | Vuex store ディレクトリ | `store/` ディレクトリの存在 | Pinia に移行するか、Vuex 4 を手動インストール |
| `store_modules` | store | store モジュール | `store/` 内の複数ファイル | 各モジュールを個別の Pinia store に分割 |
| `store_state_function` | store | state が関数でない | `state: {` (オブジェクト直書き) | `state: () => ({...})` に変更（Pinia 必須） |
| `store_mutations` | store | mutations 使用 | `mutations: {` プロパティ | Pinia では mutations 廃止。actions に統合 |
| `mw_redirect` | middleware | redirect() 使用 | `redirect('/')` パターン | `navigateTo('/')` に変更 |
| `mw_store_access` | middleware | store アクセス | `context.store` / `ctx.store` | `useState` or Pinia store に移行 |
| `layout_error_prop` | layouts | error layout | `layouts/error.vue` の存在 | `error.vue` をプロジェクトルートに移動 |
| `layout_nested` | layouts | ネストレイアウト | `<Nuxt />` 前後にレイアウト固有マークアップ | `<NuxtPage />` + ネストルーティングで対応 |

---

## Info（確認推奨）

動作に直接影響しないが、Nuxt 3 の**新方式に変更可能**。書き換えで保守性が向上する。

| チェックID | カテゴリ | ラベル | 検出対象 | 対応方法 |
|---|---|---|---|---|
| `config_target_static` | nuxt.config | target: 'static' | `target: 'static'` | `nitro.prerender` で制御。`nuxi generate` を使用 |
| `config_css` | nuxt.config | css 配列 | `css: [` の存在 | パスが正しいか確認。`~` エイリアスは `~/` に統一 |
| `config_i18n` | nuxt.config | @nuxtjs/i18n | modules 内の `@nuxtjs/i18n` | `@nuxtjs/i18n` の Nuxt 3 版に更新 |
| `config_loading` | nuxt.config | loading プロパティ | `loading: {` 設定 | `<NuxtLoadingIndicator>` コンポーネントに置き換え |
| `plugin_client_server` | plugins | client/server 分離 | ファイル名に `.client` / `.server` サフィックスがない | `.client.ts` / `.server.ts` サフィックスで制御可能 |
| `mw_named_global` | middleware | 名前付き/グローバルミドルウェア | `nuxt.config` 内の `router.middleware` 設定 | `definePageMeta({ middleware: ['name'] })` に変更 |
| `layout_option` | layouts | layout オプション使用 | ページコンポーネント内の `layout: 'name'` | `definePageMeta({ layout: 'name' })` に変更 |

---

## 依存ライブラリの Vue 3 対応状況（参考）

> 自動検出は別ツール **Dependency Compatibility Checker** で行う。以下は参考情報。

### 非対応（Vue 3 で動作しない）

| ライブラリ | ラベル | 代替候補 | 移行方法 |
|---|---|---|---|
| `bootstrap-vue` | 非対応（最大ブロッカー） | bootstrap-vue-next（alpha 段階） | 全コンポーネントの置き換えが必要。PrimeVue 等の安定ライブラリも検討 |
| `vue-autosuggest` | 非対応 | PrimeVue AutoComplete 等 | API が異なるため全箇所書き換え |
| `vuejs-datepicker` | 非対応 | @vuepic/vue-datepicker | props 互換なし。テンプレート・バインディングを全て書き換え |
| `vue-monthly-picker` | 非対応（6年以上未更新） | @vuepic/vue-datepicker（月選択モードあり） | 代替ライブラリへ移行 |
| `vue-tabs-component` | 非対応 | vue3-tabs-component | API 類似だがインポート変更が必要 |
| `vue-toasted` | 非対応 | vue-toastification | API が異なる。トースト呼び出し箇所を全て書き換え |
| `vue-moment` | 非対応 | day.js + カスタムフィルタ | Vue.filter 廃止のため根本的に書き換え |
| `vue-js-modal` | 非対応 | vue-final-modal (Vue 3 対応) | API が異なるため全箇所書き換え |
| `vue-notification` | 非対応 | @kyvg/vue3-notification | API が異なる。Vue 3 対応フォーク版に移行 |
| `vue-perfect-scrollbar` | 非対応 | vue3-perfect-scrollbar | Vue 3 対応版に差し替え |
| `vue-clipboard2` | 非対応 | vue-clipboard3 or navigator.clipboard API | Vue 3 対応版に差し替え |
| `nuxt-property-decorator` | 非対応（クラスコンポーネント） | Composition API | クラスコンポーネントを `<script setup>` / Composition API に書き換え |
| `vuejs-logger` | 非対応 | consola 等 | Vue 2 プラグイン形式。直接ロガーライブラリを使用 |
| `vue-sweetalert` | 非対応（Vue 2 ラッパー） | sweetalert2 を直接使用 | Vue プラグインラッパーを外し、sweetalert2 を直接 import |
| `vue2-timepicker` | 非対応（Vue 2 専用） | vue3-timepicker 等 | Vue 3 対応の時刻ピッカーに移行 |
| `vue-infinite-loading` | 非対応 | @ts-pro/vue-eternal-loading 等 | Vue 3 対応の無限スクロールライブラリに移行 |
| `vue-scrollto` | 非対応 | vue3-scroll-to or vue-scrollto@3 | Vue 3 対応版に移行 |
| `nuxt-fontawesome` | 非対応（Nuxt 2 専用モジュール） | @fortawesome/vue-fontawesome v3 | Nuxt モジュールを外し、Vue 3 対応版を直接使用 |

### 要アップグレード（バージョンアップで Vue 3 対応可能）

| ライブラリ | ラベル | 代替候補 | 移行方法 |
|---|---|---|---|
| `v-calendar` | v3 で Vue 3 対応 | v-calendar 3 にアップグレード | メジャーバージョンアップ。一部 API 変更あり |
| `vuedraggable` | v4（@next）で Vue 3 対応 | vuedraggable@next | `npm install vuedraggable@next` でアップグレード |
| `vuex` | Vue 3 対応あり（メンテナンスモード） | Pinia（公式推奨） | Vuex 4 は Vue 3 対応だが、Pinia 移行を強く推奨 |
| `vue-multiselect` | v3 で Vue 3 対応 | @vueform/multiselect（Tailwind 対応） | vue-multiselect v3 にアップグレード、または @vueform/multiselect に移行 |
| `vue-i18n` | v9+ で Vue 3 対応 | vue-i18n@11（最新メインストリーム） | v9/v10 はメンテナンスモード。v11 への移行を推奨 |
| `vue-router` | v4+ で Vue 3 対応 | vue-router@5（最新） | v4 から v5 への破壊的変更なし |
| `@nuxtjs/axios` | 非対応 | useFetch / $fetch | Nuxt 3 のビルトイン fetch に移行 |
| `@nuxtjs/auth-next` | 非対応 | @sidebase/nuxt-auth | Nuxt 3 対応の認証モジュールに移行 |
| `@nuxtjs/i18n` | v8 で Nuxt 3 対応 | @nuxtjs/i18n@8 | メジャーバージョンアップ |
| `@nuxtjs/style-resources` | 非対応 | Vite の css.preprocessorOptions | Nuxt 3 はビルトインで対応。モジュール自体が不要 |
| `portal-vue` | v3 で Vue 3 対応 | Teleport（Vue 3 ビルトイン） | Vue 3 の `<Teleport>` に置き換え推奨 |
| `vee-validate` | v4 で Vue 3 対応 | vee-validate@4 | Composition API ベースに書き換え |
| `vue-the-mask` | 非対応 | maska or v-maska | Vue 3 対応のマスクライブラリに移行 |
| `@fortawesome/vue-fontawesome` | v3 で Vue 3 対応 | @fortawesome/vue-fontawesome@3 | v0.1.x は Vue 2 専用。v3 にアップグレード |
| `vuex-persistedstate` | v4 で Vue 3 対応 | pinia-plugin-persistedstate | Pinia 移行時は pinia-plugin-persistedstate に切り替え |
| `vue-chartjs` | v5 で Vue 3 対応 | vue-chartjs@5 | Chart.js v4 + vue-chartjs v5 にアップグレード |
| `@nuxtjs/gtm` | 非対応 | @zadigetvoltaire/nuxt-gtm 等 | Nuxt 3 対応の GTM モジュールに移行 |
| `@nuxtjs/svg` | 非対応 | nuxt-svgo 等 | Nuxt 3 対応の SVG モジュールに移行 |

### 対応済み / フレームワーク非依存

| ライブラリ | ラベル | 代替候補 | 移行方法 |
|---|---|---|---|
| `axios` | フレームワーク非依存 | — | そのまま使用可能 |
| `lodash` | フレームワーク非依存 | — | そのまま使用可能 |
| `dayjs` | フレームワーク非依存 | — | そのまま使用可能 |
| `moment` | フレームワーク非依存（メンテナンスモード） | dayjs | 動作するが dayjs への移行を推奨 |
| `chart.js` | フレームワーク非依存 | — | vue-chartjs v5 と併用で Vue 3 対応 |
| `sweetalert2` | フレームワーク非依存 | — | そのまま使用可能。Composition API で直接呼び出し |
| `@nuxtjs/composition-api` | Nuxt 3 では不要 | — | Nuxt 3 は Composition API をビルトインサポート。インポートを削除 |
