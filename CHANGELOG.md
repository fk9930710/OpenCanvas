# OpenCanvas Changelog

## 專案定位

OpenCanvas 是一個 local-first、agent-controllable 的 pixel art 畫布。它的目標不是在 App 內部呼叫 AI 生圖，而是提供一個可以被 Codex、opencode、Claude Code 或其他 AI agent 直接操作的本機畫布環境。

目前核心流程是：

```
AI agent / CLI
  -> POST /api/commands
  -> 本機 Command Server
  -> Browser SSE
  -> Canvas SDK
  -> Pixel Art Canvas
```

專案重點是讓外部 agent 透過可審查、可重播、可跳過的 Command Batch 逐步畫圖，保留創作過程，而不是只輸出一張最終圖片。

---

## v0.1.27 — GIF Color Export Fix

### 修正

- **fix**: GIF encoder 改用穩定的 LZW reset stream，避免瀏覽器解碼 animated GIF 時顏色 index 錯亂，造成下載結果看起來變成單色圖。

---

## v0.1.26 — GIF Export

### 新增

- **feat**: 新增 `Export GIF`，會把目前 project 的所有 frames 合成為 animated GIF 下載，使用目前 timeline FPS 作為播放速度。
- **feat**: GIF 匯出會一起合成 shared background 和每格 frame layers，並用 nearest-neighbor 放大到至少 512px，避免像素圖下載後太小。

---

## v0.1.25 — Agent Onboarding Guide

### 新增

- **docs**: 新增 `AGENTS.md`，整理外部 AI agent 進入專案時該讀哪些檔案、如何啟動 app/command server、如何透過 `POST /api/commands` 操作畫布，以及圖層、shared background、history、project persistence 的注意事項。

---

## v0.1.24 — Playback Thumbnail Performance

### 修正

- **perf**: 新增 `thumbnailRevision`，timeline thumbnails 只在畫面內容變更時重繪，不再因播放切換 frame 每格全部重畫。
- **perf**: `nextFrame` / `previousFrame` 播放切格只更新目前 frame，不觸發 thumbnail redraw 或 workspace save。

---

## v0.1.23 — Background Fill Fix And Lab Scene

### 修正

- **fix**: Flood fill 先檢查座標 bounds 再標記 visited，避免邊界外座標和有效 pixel key 碰撞，造成填充少一格或背景填充不完整。
- **fix**: 對繪圖目標 layer 做 project size 正規化，舊 project 或 shared background pixel matrix 尺寸不一致時，填充前會自動補齊。
- **fix**: History / Command Inspector 使用 `id + index` 作為 React key，避免舊 history id 重複造成 UI warning。

### 調整

- **ui**: Shared background layer 在 Layers panel 中移到一般 frame layers 下方，符合圖層堆疊順序。
- **api**: Command API 支援 `layerId: "background"` / `"shared-background"`，讓外部 agent 可以穩定繪製 shared background。
- **art**: 新增 `minion_lab_fireworks_64`，包含小小兵實驗房間 shared background，以及五格小煙火動畫。

---

## v0.1.22 — Shared Background Layer

### 新增

- **feat**: 新增 project-level `Shared Background` layer，所有 frames 都會共用同一個背景層。
- **feat**: 在 Layers panel 中可以直接選取、顯示/隱藏、重新命名 shared background layer；編輯它會同步影響所有 frames。

### 調整

- **ui**: 右側 inspector panels (`Layers`、`Palette`、`Command Inspector`、`History`、`AI Assistant`) 改成可用 `▾ / ▸` 展開與收合。
- **render**: 畫布、timeline thumbnails、PNG export 都會以 `shared background -> frame layers` 的順序合成。
- **compat**: 舊 project 載入時會自動補上 shared background layer，不需要手動遷移。

---

## v0.1.21 — Compact Sidebar And Canvas Zoom

### 調整

- **ui**: 移除底部 `Animation Preview` 視窗，保留 timeline 作為主要動畫播放/預覽區。
- **ui**: `Properties` 移到左側工具欄下方，並和左側欄位一起支援三角形展開/收合。
- **ui**: 左側工具列縮小間距與字級，讓工具更緊湊。
- **ui**: Zoom 控制移到繪圖視窗右下角，不再佔用左側欄位。
- **feat**: 繪圖視窗支援滑鼠滾輪/觸控板縮放。
- **fix**: Timeline frame thumbnail 會隨 store version 重新繪製，修正第一幀縮圖可能看起來空白的問題。
- **art**: 新增 `minion_clean_wave_jump_64`，改成更乾淨塊狀、無黑框線的小小兵跳起來招手動畫。

---

## v0.1.20 — Playable Timeline Preview

### 新增

- **feat**: Timeline 播放按鈕現在可以真的播放 frame animation，會依照 FPS 自動切換目前 frame。
- **feat**: Timeline 支援上一格、下一格、回到第一格，以及 6/8/10/12/15/24 FPS 選擇。
- **feat**: Animation Preview 會顯示目前 frame 的像素預覽，並提供 Play/Pause 與 Step 控制。

### 調整

- **art**: 新增一版 `minion_soft_wave_jump_64`，使用深黃/深藍陰影邊緣取代硬黑框，做成 5-frame 跳起來招手動畫。

---

## v0.1.19 — Reference Layout Pass

### 調整

- **ui**: 依照參考圖重新分割主工作區比例：上方大畫布、底部獨立 timeline、最底部 properties + animation preview。
- **ui**: 右側 inspector 欄加寬，整體更接近參考圖的 OpenCanvas 編輯器排版。
- **feat**: `Open Project` 檔案選擇支援一次選多個 project 檔，會逐個載入成 project tabs。

---

## v0.1.18 — Animation Editor Layout

### 調整

- **ui**: 整體介面改成更接近 pixel animation editor 的工作台：上方品牌/專案 tab/檔案操作，左側工具列，中間畫布，右側 inspector，底部 timeline/properties/preview。
- **ui**: Timeline 改為底部縮圖列，會顯示目前 frame、duplicate/delete、add frame。
- **ui**: Layers、Palette、Command Inspector、AI Assistant 改成更接近參考圖的 dark inspector panel 樣式。
- **fix**: Workspace 在 IndexedDB hydrate 完成前不再保存暫時狀態，避免重開時用空白預設 project 覆蓋原本的檔案/圖層/frames。

---

## v0.1.17 — Fixed Preview Port

### 修正

- **fix**: Vite dev server 和 preview server 固定使用 `5175`，並啟用 `strictPort`，避免 port 被占用時自動跳到別的 port。
- **fix**: Vite 綁定 `0.0.0.0`，讓 Codex/外部預覽工具可以連到本機開發伺服器。

---

## v0.1.16 — Eyedropper Tool

### 新增

- **feat**: 新增 `Eyedropper` 吸管工具，可以從目前 frame 的可見圖層合成結果取色，並設定為目前畫筆顏色。
- **behavior**: 點到透明格時不改變目前顏色，避免誤吸透明色。

---

## v0.1.15 — IndexedDB Workspace Persistence

### 修正

- **fix**: Workspace 主儲存從 localStorage 改為 IndexedDB，避免 128px、多檔案、多 layer 的 pixel data 超過 localStorage 容量後保存失敗。
- **fix**: App 啟動時會從 IndexedDB 非同步還原完整 workspace。
- **fix**: localStorage 現在只作為舊資料/active project 備援，不再承擔完整 workspace 保存。

---

## v0.1.14 — Reliable Workspace Storage

### 修正

- **fix**: Persistence 不再保存 history snapshot 的 `before` / `after` project 複本，避免大像素圖造成 localStorage 超限。
- **fix**: Workspace 保存失敗時會自動 fallback 成不含 history 的 compact workspace，優先保住 project tabs、frames、layers、visibility、active layer 和畫布內容。
- **fix**: Restore 對缺少 history 的舊/精簡資料加入容錯。

---

## v0.1.13 — Visible File Actions

### 修正

- **fix**: Header 重新常駐顯示 `Save`、`Open`、`Export PNG`，避免檔案操作藏在 File menu 裡看起來像消失。
- **ui**: `File` menu 保留完整檔案操作，top bar 提供常用快捷入口。

---

## v0.1.12 — Workspace Persistence

### 修正

- **fix**: localStorage 改為保存整個 workspace，而不是只保存目前 active project。
- **fix**: Refresh 後會還原所有 project tabs、active project、每個 project 的 layers、frames、history、selection、active tool、selected color。
- **fix**: 保存 workspace 時同步保留 legacy active project state，避免舊版本資料完全失效。

---

## v0.1.11 — Layer Panel Interaction Fixes

### 修正

- **fix**: Layer 拖曳改為只能從拖曳把手啟動，避免點名稱、眼睛或刪除按鈕時誤觸拖曳。
- **fix**: Layer 拖曳時加入 drop target 邊框提示，排序位置比較清楚。
- **fix**: 按 Escape 取消 layer rename 不會再因 blur 意外提交名稱。
- **fix**: 禁止刪除最後一個 layer，避免 active layer 變成空值。
- **fix**: `layer.move` 先移除來源 layer 再 clamp 插入位置，拖曳排序更穩定。

---

## v0.1.10 — Top Timeline Placement

### 調整

- **ui**: Frame timeline 從畫面底部移到 project tabs 下方、畫布上方，減少上下分散的文件層級。
- **ui**: Frame timeline 樣式改為上方 strip，不再像底部狀態列。

---

## v0.1.9 — Cleaner File and Timeline UX

### 調整

- **ui**: `Open Project` 現在會將專案檔開成新的 project tab，不再覆蓋目前 project。
- **ui**: 只有一個 project 時會隱藏 project tab bar，避免上方出現多餘的 `Untitled` 層級。
- **ui**: 只有一個 frame 時會隱藏底部 Frame timeline。
- **ui**: `New Frame` 移到 `File` menu，讓 frame 操作更像一般 app 的檔案/文件操作入口。
- **ui**: `Load Project` 文案改為 `Open Project`。

---

## v0.1.8 — Canvas Zoom

### 新增

- **feat**: Toolbar 新增 Canvas Zoom 控制，可放大、縮小、拖曳倍率滑桿與重設倍率。
- **feat**: Canvas zoom 會依 project 尺寸給預設倍率，128x128 預設較小，避免畫布超出視窗。
- **feat**: Canvas 工作區改為可滾動，畫布太大時可以用 scrollbar 移動視野。

### 修正

- **fix**: 滑鼠座標會依照目前 zoom 計算，縮放後畫筆位置仍然對準 pixel。

---

## v0.1.7 — File Menu and Project Naming

### 新增

- **feat**: Header 的 OpenCanvas logo 旁新增 `File` menu。
- **feat**: `File > New` 支援選擇新 project 畫布大小。
- **feat**: `File > Rename Project` 支援修改目前 project 名稱。
- **feat**: Project tab 支援雙擊重新命名。
- **feat**: Command server SSE payload 支援 `type: "newProject"`，外部 agent 可以直接建立指定尺寸的新 project。

### 調整

- **ui**: Project tabs 簡化為純文件切換/關閉區，新增檔案的入口移到 File menu。

---

## v0.1.6 — Project Tabs and Smoother Pencil

### 新增

- **feat**: 新增 Photoshop-like project tabs，同一個視窗可以同時開多個 project 並切換。
- **feat**: Project tabs 支援關閉非最後一個 project。
- **feat**: 新增 project 時可以選擇 16x16、32x32、64x64、128x128 畫布大小。

### 修正

- **fix**: Pencil 快速拖曳時改用上一個 pixel 到目前 pixel 的線段補齊，不再因滑鼠事件取樣不足變成虛線。
- **fix**: Eraser 快速拖曳時同樣用透明線段補齊，擦除手感更連續。
- **fix**: Pencil / Eraser 現在一次按下到放開會合併成一個 stroke history entry，Undo 會撤掉整筆筆畫，而不是只撤掉最後一小段。

---

## v0.1.5 — Layer UX and Stable History

### 新增

- **feat**: Layer Panel 支援拖曳排序，可直接拖動 layer 調整上下順序。
- **feat**: Layer 名稱支援雙擊編輯，按 Enter 或失焦後套用。
- **feat**: PNG export 改為至少 1080px 的整數倍率輸出，避免 pixel art 被模糊拉伸。

### 修正

- **fix**: Undo / Redo 改用 before/after snapshot 還原 project 與 selection，避免 replay command 時重新生成 layer id 造成指定 layer 的內容消失。
- **fix**: 新增 layer 的顯示名稱改用目前 frame 的 layer 數量命名，不再跟著全域 id counter 跳動。

---

## v0.1.4 — Layer Ordering, Colors, Project Files, Export

### 新增

- **feat**: Layer Panel 支援調整圖層上下順序。
- **feat**: Layer Panel 改成以實際視覺順序顯示，最上層會顯示在清單最上方。
- **feat**: Palette Panel 新增自訂畫筆顏色，可用 color picker 選色。
- **feat**: 自訂顏色可以加入目前專案 palette。
- **feat**: Header 新增 `Save Project`，可將整個 OpenCanvas 工作狀態輸出成 `.opencanvas.json` 專案檔。
- **feat**: Header 新增 `Load Project`，可載入 `.opencanvas.json` / JSON 專案檔。
- **feat**: Header 新增 `Export PNG`，可輸出目前 frame 的可見圖層合成結果。

### 修正

- **fix**: Canvas 空白透明區域現在會顯示棋盤背景，不再被白色底誤判為實際像素。
- **fix**: `layer.move` command 會 clamp 目標位置，避免超出 layer 陣列範圍。

---

## v0.1.3 — Bugfix Pass

### 修正

- **fix**: 修正 `selection.*` command 寫到錯誤位置的問題。Selection 現在由 Canvas SDK 傳入 command executor，不再透過 `(project as any).selection` 存取。
- **fix**: 修正 `move.pixels` 會被舊 layer clone 覆蓋、導致像素移動無效的問題。
- **fix**: Undo / Skip rebuild 時會重建 selection，並在 replay history 時正確重播 selection commands。
- **fix**: Frame Panel 現在點擊 frame 本身可以切換目前 frame，並同步 active layer。
- **fix**: 複製 frame 時會為複製出的 layers 產生新的 layer id，避免跨 frame layer id 重複。
- **fix**: 刪除 frame 後會把 active layer 對齊到目前 frame 的第一個 layer。
- **fix**: 複製 frame 後會把 active layer 對齊到新 frame 的第一個 layer。
- **fix**: Palette 選中狀態改用 RGBA 值比較，不再依賴陣列 reference equality。
- **fix**: 修正 Command Inspector 的 `Unsike` typo。
- **fix**: Command Server 的 invalid JSON catch 不再宣告未使用參數。
- **chore**: `npm run lint` 忽略 macOS AppleDouble `._*` metadata 檔案。
- **chore**: `tsconfig.node.json` 納入 `server/**/*.ts`，讓 build 也檢查本機 command server。

---

## v0.1.0 — MVP

### 專案架構

```
OpenCanvas/
├── server/                 # 本地 Command Server (HTTP + SSE)
├── src/
│   ├── canvas-core/        # 核心繪圖引擎
│   │   ├── types.ts        #   Command 型別、Canvas 型別
│   │   ├── constants.ts    #   色盤預設、尺寸常數
│   │   ├── project.ts      #   專案/Frame/Layer 管理
│   │   ├── layer.ts        #   像素操作 (pixel/line/rect/fill)
│   │   ├── history.ts      #   Undo/Redo/History 記錄
│   │   ├── selection.ts    #   選取範圍操作
│   │   ├── palette.ts      #   色盤管理
│   │   └── tools/          #   6 種繪圖工具
│   ├── command-api/        # Command API 定義 & 執行器
│   ├── canvas-sdk/         # Canvas SDK (包裝 Core + History)
│   ├── ai/                 # AI 抽象層 (Provider Pattern)
│   ├── hooks/              # React Hooks
│   ├── stores/             # Zustand 狀態管理
│   └── components/         # React UI 元件
├── bin/cmd                 # 指令傳送腳本
└── CHANGELOG.md
```

### 已完成功能

- **Canvas 繪圖**：支援 32×32 預設畫布，6 種工具 (Pencil/Eraser/Fill/Line/Rect/Move)
- **圖層系統**：新增/刪除/顯示隱藏/切換圖層
- **Undo/Redo**：基於 Command History，支援 Ctrl+Z / Cmd+Z
- **Command Inspector**：顯示每個 Command Batch，可展開檢視、Skip/Unskip
- **色盤系統**：16/32/64 色預設，點擊選色
- **影格管理**：新增/複製/刪除影格
- **AI 串接**：
  - 本地 Command Server (port 1972)
  - SSE 雙向溝通
  - Agent (opencode) 可透過 curl 直接操控 Canvas
- **AIPanel**：內建 AI 輸入介面（目前為 Mock Provider）

### Command Schema（v0.1）

| Command | 參數 | 說明 |
|---------|------|------|
| `draw.pixel` | x, y, color | 單像素繪製 |
| `draw.line` | from, to, color | 直線繪製 (Bresenham) |
| `draw.rect` | from, to, color, fill | 矩形繪製/填滿 |
| `draw.eraser` | x, y | 橡皮擦 |
| `fill.region` | x, y, color | 區域填色 (Flood Fill) |
| `layer.create` | name? | 新增圖層 |
| `layer.delete` | layerId | 刪除圖層 |
| `layer.rename` | layerId, name | 重新命名圖層 |
| `layer.toggle` | layerId, visible | 切換圖層可見度 |
| `layer.move` | layerId, targetIndex | 移動圖層順序 |
| `selection.set` | x, y, width, height | 矩形選取 |
| `selection.clear` | - | 清除選取 |
| `selection.move` | dx, dy | 移動選取範圍 |
| `move.pixels` | dx, dy | 移動像素 |
| `palette.set` | index, color | 設定色盤顏色 |
| `palette.add` | color | 新增色盤顏色 |
| `palette.remove` | index | 刪除色盤顏色 |
| `palette.replace` | colors[] | 取代整個色盤 |
| `frame.create` | name? | 新增影格 |
| `frame.duplicate` | frameId | 複製影格 |
| `frame.delete` | frameId | 刪除影格 |

---

## v0.1.2

### 變更

- **feat**: localStorage 自動暫存，重整頁面後自動還原狀態（Canvas、History、選取工具、顏色等）
- **perf**: 每次 store 變更自動寫入 localStorage

---

## v0.1.1

### 變更

- **rename**: `draw.fill` → `fill.region`（AI Command Schema 統一）
- **feat**: Command Inspector 支援個別指令 Skip/Unskip（每行指令旁的 ⏭/↩ 按鈕）
- **feat**: Command Inspector 支援 Replay（批次 ↻ 按鈕）
- **feat**: 新增 Style Constraints 輸入（可展開面板 + 快速預設按鈕）
- **fix**: Undo 重建時只 replay cursor 範圍內的 entry
- **fix**: Store 改用 module-level SDK 引用 + version 計數器，解決工具切換失效 bug
- **fix**: Layer 點擊可切換 active layer
- **feat**: Ctrl+Z / Cmd+Z Undo, Cmd+Shift+Z Redo 快捷鍵

### Command Schema（v0.1.1）

| Command | 參數 |
|---------|------|
| `draw.pixel` | x, y, color |
| `draw.line` | from, to, color |
| `draw.rect` | from, to, color, fill |
| `draw.eraser` | x, y |
| `fill.region` | x, y, color |
| `layer.create` | name? |
| `layer.delete` | layerId |
| `layer.rename` | layerId, name |
| `layer.toggle` | layerId, visible |
| `layer.move` | layerId, targetIndex |
| `selection.set` | x, y, width, height |
| `selection.clear` | - |
| `selection.move` | dx, dy |
| `move.pixels` | dx, dy |
| `palette.set` | index, color |
| `palette.add` | color |
| `palette.remove` | index |
| `palette.replace` | colors[] |
| `frame.create` | name? |
| `frame.duplicate` | frameId |
| `frame.delete` | frameId |

---

## [Next] 下一版預計

- 整合 Pixelorama Web (iframe)
- AI Provider: OpenAI / Claude 串接
- Timeline 動畫編輯
- 匯出 PNG / GIF / OCP
