# Claude → Fal → Tripo 3D 網頁遊戲流程（Ossuary 案例）

- 來源：Lucca Cerf 在 X 的貼文，2026-12-08，附 160 秒製作影片：<https://x.com/luccacerf/status/2130316523051069738>。貼文說用「Sonnet 5.6 → Fal → Tripo H3.5」不到一小時做出類似《Returnal》的 roguelike。
- 取得方式：用 fxtwitter 公開 API 讀取貼文全文與影片；逐格看影片中的流程說明；實際載入成品 <https://ossuary-seven.vercel.app/> 量測；讀作者公開的 [character-factory-skills](https://github.com/luccacerfz/character-factory-skills)（MIT 授權）README 與範例 prompt。
- 未取得：19 則回覆、成品原始碼、各 skill 的 SKILL.md 全文、實際花費金額。「不到一小時」是作者自述，無法驗證。

## 一、成品：Ossuary

太空死亡巨獸體內的彈幕 roguelike，分三區（肋骨、腸道、核心），每區最後一隻首領，可選天賦（perk），死亡後一切重來。使用 Three.js WebGPU。

## 二、流程（影片中的 6 個步驟）

| 步驟 | 內容 | 重點 |
|---|---|---|
| 1 一段需求 | 一段話寫完整個遊戲：玩法、結構、死亡規則、「瀏覽器 80 fps 以上」、「圖片、3D、配音、音效、音樂全部生成」、「原創」 | 需求裡直接寫可量化的門檻 |
| 2 流水線 | Claude 寫出所有生成工作 → 經 Fal 平台呼叫：GPT Image 2.5／2.6 做 27 張圖、Tripo H3.5 做 15 個模型、ElevenLabs Sound Effects v4 做音效與無線電配音；Suno 做 2 首音樂 → Three.js WebGPU 執行 | 每項工作寫成資料：`docs/fal-manifest.json` 記錄端點、prompt 和耗時；批次指令 `gen-fal.mjs`、`gen-images.mjs`、`gen-models.mjs`、`optimize.mjs` |
| 3 概念圖 | 每區一張環境概念畫，在做任何模型之前先畫；角色設定圖一律畫正面，方便轉 3D | 先定氛圍，再做模型 |
| 4 角色 | 8 個模型，在遊戲尺寸下並排檢視。每個模型都減面：爬蟲 19k→6k、水母 19k→7k、首領 29k→24k、39k→26k 面 | 水母不綁骨架，在 shader 裡做脈動；首領「心臟」不走路 |
| 5 樓層 | 由程式產生：房間順序固定（戰鬥 → 選天賦 → 封鎖波次 → 守住信號 → 首領），每次潛入的地圖依種子重新排列 | 關卡不用手繪，換來重玩性與速度 |
| 6 聲音 | 每個音效一句文字描述（例：「巨大魚叉砲爆炸、深沉轟響、鏈鞭、電流爆裂」）；無線電配音與字幕來自同一個檔案；音樂分探索、首領兩首 | 聲音也寫成清單批次生成 |

批次紀錄顯示的 Tripo 點數：首領網格 50 點、綁骨 25 點，動作套用 idle、walk、slash、shoot、hurt。

### 影片記錄的錯誤

套用的跑步動作把髖骨移動了約 1 公尺，角色「跑在自己旁邊」、步槍飄在空中。修正方式是減去根骨的平均位移，並把 y 歸零：

```js
// remove the root bone's mean offset
off.copy(mean).sub(bone.position);
off.y = 0;
```

勇氣超人 12-09 處理過的怪物追擊足底滑動，也屬於同一類問題。

## 三、實測（2026-12-09，本機 Chromium、1280×720、軟體 WebGL）

- 停在標題畫面 15 秒，就已下載 115 個請求、**21.7 MB**：GLB 14.4 MB、MP3 5.3 MB、WebP 1.6 MB、JS 0.3 MB。最大的檔案：`boss_mourner.glb` 2.37 MB、`hero_nara.glb` 2.25 MB、首領音樂 1.90 MB。
- console 沒有錯誤。標題畫面是一張概念畫，加上大字標題和操作說明，介面相當精簡。
- 沒有實際遊玩，沒有量幀率（軟體 WebGL 的數字不能當證據）。
- 判讀：Ossuary 在標題畫面就把全部模型和音樂載完，以本 repo「首屏 ≤ 5 MB」的門檻看是超標的。它優先的是製作速度，不是手機載入量。

## 四、作者的 character-factory-skills（Unity 版角色工廠）

7 個 Claude Code skill，把一頁角色需求一路做到 Unity 裡可以動的角色：

| skill | 做什麼 | 數字化閘門 |
|---|---|---|
| character-factory | 總指揮，決定階段順序 | 每一階段量測通過才能進下一階段 |
| character-design | 一頁需求 → T-pose 概念 → Tripo 多視角模型，道具獨立成物件 | 真正的 T-pose、空手、左右標記 |
| character-rig | Blender（透過 MCP）+ Rigify 綁骨，道具有自己的骨頭 | 沒有拉伸的邊；檢查肩、腕、髖特寫 |
| character-clips | 待機、攻擊、走路、受擊、死亡，以及特殊動作 | 網格互穿探測 6 mm；不穿地；循環首尾差 ≤ 2 mm；所有動作從同一姿勢開始 |
| character-review | 6 個固定機位、64 px 剪影、武器軌跡；**三個獨立、唯讀的評審 agent**（動畫原則 40%、身體力學 35%、技術美術 25%） | 加權分數 ≥ 9.5 且沒有阻擋項，或美術認可 |
| character-engine | FBX 匯出、Unity 自動匯入、LOD | 來回誤差 ≤ 0.05 cm；每個轉場都有滑步表 |
| character-show | 多角色同場（召喚、對戰） | 落地腳每幀滑動 ≤ 0.1 cm |

- 用 `/loop` 加上 `loop.json` 記錄每一輪狀態，反覆評審到 ≥ 9.5。範例角色的分數是 7.62 → 8.69，最後由作者在第 13 輪認可。
- 範例角色花了 376 Tripo 點數（預算 5,000）。
- 「閘門就是數字」：評審只看證據，不看程式。以遊戲尺寸判斷，1 px ≈ 2 cm，小於 2 px 的動作玩家看不到。
- 限制：依賴作者私有的 Python、Blender 和 C# 工具鏈，以及 Unity 6 + Blender 4.5 MCP。只能當作流程範本，不能直接安裝使用。

## 五、對照本 repo

| 他們的做法 | 本 repo 現況 | 可以借鏡 |
|---|---|---|
| 一段話的需求，附數字門檻 | 製作人兩輪選擇題、品質門檻 | 已涵蓋；確認單可以加一段「一段話需求」作為總結 |
| 生成工作寫成清單、批次腳本 | 2D 美術用需求單交給 GPT，人工交付；Tripo 一隻一隻做 | 3D、音效改成清單＋批次腳本，可重跑、可追溯 |
| 全部透過 Fal 呼叫 API | 本環境已接 Tripo API，但餘額 0 美元（2026-12-09 查詢）；沒有 Fal、ElevenLabs、Suno 金鑰 | 需要使用者決定是否儲值或申請金鑰 |
| 概念畫先於模型、設定圖畫正面 | 鐵則已有參考畫面先行、三視圖 | 相同 |
| 每個模型都減面再上線 | `validate-glb.mjs` 只檢查面數，不會減面 | 加一支 `optimize` 減面與壓縮腳本 |
| 程式產生樓層 | 勇氣超人 16 關手繪底圖，成本最高的部分 | 新遊戲在確認期把「程式產生關卡」列為選項 |
| 不綁骨的生物用 shader 做動態 | 小怪也綁骨 | 無肢體的敵人改用 shader，省綁骨點數與動畫成本 |
| 根骨位移修正 | 勇氣超人追擊滑步曾逐一修 | 寫成接入 Tripo 動作時的固定步驟 |
| 三個唯讀評審 agent、加權分數 | 自我 QA 由 Claude 從三個角度自評 | 三個角度可以改由獨立評審 agent 執行，只看截圖和量測證據 |
| 標題畫面就載入 21.7 MB | 首屏 ≤ 5 MB 門檻 | 不要學；維持按關延後載入 |
