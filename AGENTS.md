# AGENTS.md — 開發與協作契約

本專案 **マネの助詞工坊**（`study-mane-no-particle-workshop`）基於 `template-phone-study-ui` 架構規範建立。

## 核心開發鐵則

1. **薄視圖原則（Thin Views）**：`.vue` 檔案只包含 `<template>`、極簡狀態綁定與 `<style scoped>`。所有解析、篩選、排序與網址處理邏輯抽離至 `src/study/`、`src/ui/` 或 `src/commands/` 的純 `.js` 模組。
2. **單一命令通道（Single Command Dispatch）**：所有使用者可見的操作透過 `store.send(id, params)`（底層呼叫 `registry.dispatch`）執行。
3. **錯誤信封不拋例外**：命令回傳 `{ ok: true, result }` 或 `{ ok: false, error: { code, message, details? } }`，主動拒絕請拋出 `CommandError`。
4. **零字面色碼原則**：`src/styles/app.css` 是全專案唯一允許出現 `#hex`、`rgb()`、`rgba()`、`hsl()`、`hsla()` 的地方，`src/styles/color-literal.test.js` 會在每次 `npm test` 自動驗證。
5. **禁止 `overflow-x: hidden` 破壞吸頂**：根節點與殼層使用 `overflow-x: clip`，確保 `.bar--sticky` 與 `StickyFooter` 正常吸頂。
6. **完成驗證**：每次修改後必須執行 `npm test` 與 `npm run build` 並確認全數通過。

## 畫面清單（5 個畫面）

| Screen ID | Vue 檔案 | 用途 |
|---|---|---|
| `loading` | `src/views/LoadingView.vue` | 啟動載入、綠色品牌圖示、弧形 Spinner 與失敗重試 |
| `home` | `src/views/HomeView.vue` | 三行標頭、主題切換鈕、【學習】【練習】入口與頁尾 |
| `learn` | `src/views/LearnView.vue` | 助詞分類目錄與即時搜尋篩選 |
| `particle` | `src/views/ParticleView.vue` | 單一助詞獨立頁面，渲染對應 Markdown 筆記與前後切換 |
| `practice` | `src/views/PracticeView.vue` | 助詞填空、易混淆比較練習、錯題重練與練習結果回顧 |

## 命令總覽

| Command ID | 所在模組 | 職責 |
|---|---|---|
| `app.boot` | `src/commands/boot.js` | 載入 `content/particles/*.md` 並完成排序初始化 |
| `nav.go` | `src/commands/nav.js` | 切換 `session.screen` |
| `theme.toggle` | `src/commands/theme.js` | 切換淺／深色主題並寫入儲存 |
| `particle.open` / `particle.prev` / `particle.next` | `src/commands/particle.js` | 開啟指定助詞獨立頁面與前後助詞切換 |
| `practice.start` / `practice.answer` / `practice.next` / `practice.quit` / `practice.resetStats` | `src/commands/practice.js` | 啟動練習（填空／比較／錯題）、作答計分、推進題目與重設紀錄 |
| `link.copy` | `src/commands/link.js` | 複製含 `?particle=<id>` 的分享連結 |

## 儲存鍵與深層連結

- 主題儲存鍵：`study-mane-no-particle-workshop-theme`（`localStorage`）
- 練習紀錄儲存鍵：`study-mane-no-particle-workshop-practice`（`localStorage`）
- 深層連結參數：`?particle=<id>`（例如 `?particle=ga`）
