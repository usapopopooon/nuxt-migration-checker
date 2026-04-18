# Nuxt Migration Checker

Nuxt 2 → Nuxt 3 移行において、コードのパターンマッチだけでは判断できない**構造・設定・互換性の問題**をブラウザから検出・レポートするローカル開発ツール。

[Vue Migration Kit](../vue-migration-kit) がソースコード中の非推奨パターンを grep 的に検出するのに対し、このツールは**意味レベルの解析**（設定項目の棚卸し、プラグイン互換性、ディレクトリ構造差異）を行う。

## クイックスタート

```bash
npm install
npm run dev
```

ブラウザで http://localhost:5174 を開き、フォルダを選択して診断を実行する。

## スクリプト

| コマンド | 説明 |
|---|---|
| `npm run dev` | 開発サーバー起動（port 5174） |
| `npm run build` | TypeScript チェック + 本番ビルド |
| `npm run test` | テスト実行 |
| `npm run test:watch` | テスト（ウォッチモード） |
| `npm run test:ui` | Vitest UI |
| `npm run lint` | ESLint（警告 0 必須） |
| `npm run format` | Prettier フォーマット |
| `npm run spell` | スペルチェック |
| `npm run batch-export` | targets.json の全プロジェクトを一括診断 → Excel 出力 |

## 使い方

### ブラウザ UI

1. **フォルダを選択** — フォルダをキューに追加（複数回クリック可）
2. キューに溜まったフォルダ一覧をタグ表示（× で個別削除可）
3. **診断開始（N件）** — まとめて実行
4. **targets.json** — サーバー側の直接診断
5. **ZIP** — ZIP ファイルアップロード
6. **レポート読込** — JSON レポートの再表示

### バッチエクスポート

```bash
npm run batch-export
```

`targets.json` に記載されたプロジェクトを一括診断し、`exports/` に Excel ファイルを出力する。

## 検出カテゴリ

5 カテゴリ・36 チェック項目で診断する。詳細は [CHECKS.md](CHECKS.md) を参照。

### nuxt.config 設定項目（14 チェック）

`buildModules`, `publicRuntimeConfig`, `privateRuntimeConfig`, `mode: 'spa'`, `target: 'static'`, `head`, `css`, `build.extend`, `@nuxtjs/axios`, `@nuxtjs/auth`, `@nuxtjs/i18n`, `router`, `env`, `loading`

### plugins 互換性（6 チェック）

`export default function` パターン、`inject()` 使用、`ctx.*` アクセス、`Vue.use()`、`defineNuxtPlugin` 未使用、client/server 分離

### store 構造（6 チェック）

`store/` ディレクトリ検出、`new Vuex.Store()` クラシックモード、store モジュール、`state` 関数チェック、`mutations` 使用、`nuxtServerInit`

### middleware 構造（5 チェック）

`export default function` パターン、context パラメータ、`redirect()` 使用、store アクセス、名前付き/グローバルミドルウェア

### layouts 構造（4 チェック）

`<Nuxt />` コンポーネント、`layouts/error.vue` 配置、`layout` オプション、ネストレイアウト

## 重要度

| レベル | 意味 |
|---|---|
| **Error** | 必ず修正が必要 — Nuxt 3 で動作しない |
| **Warning** | 対応を推奨 — 互換性に問題がある可能性 |
| **Info** | 確認推奨 — Nuxt 3 の新方式に変更可能 |

## 技術スタック

| 領域 | 選定 |
|---|---|
| フロントエンド | React 19, TypeScript (strict), Tailwind CSS 4, shadcn/ui |
| バンドラー | Vite 8 |
| バックエンド | Vite dev server plugin |
| テスト | Vitest + Testing Library |
| Lint | ESLint 9 (flat config) + typescript-eslint |
| Format | Prettier |
| Spell | cspell |
| Excel 出力 | ExcelJS |

## ディレクトリ構成

```
nuxt-migration-checker/
├── server/
│   ├── checks/              # 診断チェックモジュール群
│   │   ├── index.ts
│   │   ├── nuxtConfig.ts
│   │   ├── plugins.ts
│   │   ├── store.ts
│   │   ├── middleware.ts
│   │   └── layouts.ts
│   ├── analyzer.ts          # 診断エンジン
│   ├── analyzer.test.ts
│   ├── types.ts             # 共有型定義
│   ├── vitePlugin.ts        # Vite プラグイン（API エンドポイント）
│   └── exportExcel.ts       # Excel エクスポート
├── src/
│   ├── features/
│   │   ├── checker/         # フォルダ選択 UI、診断状態管理
│   │   └── report/          # レポート表示、フィルタ、エクスポート
│   ├── components/ui/       # shadcn/ui コンポーネント
│   ├── shared/              # 共有型・ユーティリティ・API
│   ├── styles/
│   ├── App.tsx
│   └── main.tsx
├── scripts/
│   └── batch-export.ts      # CLI バッチ診断
├── exports/                 # Excel 出力先
├── targets.json             # バッチ対象プロジェクト一覧
└── CHECKS.md                # 検出ルール詳細
```

## 関連ツール

| ツール | 目的 | ポート |
|---|---|---|
| [Vue Migration Kit](../vue-migration-kit) | ソースコード中の非推奨 API パターン検出 | 5173 |
| **Nuxt Migration Checker**（本ツール） | 構造・設定・互換性の意味レベル解析 | 5174 |
| Dependency Compatibility Checker | 依存ライブラリの Vue 3 対応状況調査 | 5175 |
