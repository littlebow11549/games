# AR-069 抽獎遊戲補件：字標、音樂、慶祝動作、挖寶提示

- 狀態：**第1項兩張繁中字標已交付待套入活動；第2項挖寶提示光製作中**。第3、4項依序製作
- 用途：遊戲中心的幸運轉盤、生存轉盤、聖誕星願、狗狗波特的驚喜。程式在 [cms_system 的 event](https://github.com/mootech-asia/cms_system/tree/main/event)
- 原稿交到本 repo `assets/source/event-fixes/`，推 `claude/fervent-ride-4h0vjm`；套進活動由程式端處理

| 順序 | 內容 | 規格 | 檔名 |
|---|---|---|---|
| 1 | 遊戲內繁中字標：幸運轉盤、聖誕星願。現在中文版顯示英文字標 | 各 1380×480、真透明。造型、材質、厚度照該活動英文字標 | `lucky_wheel_title-zh.png`、`christmas_star_title-zh.png` |
| 2 | 挖寶提示光。現在的閃光粗糙，要重畫 | 序列圖 12 格，每格 256×256、真透明、頭尾相接。土裡透出的暖金光加兩三顆小星，不要十字星芒或整片白光 | `porters_surprise_dig_glint.png`（4×3 排列） |
| 3 | 生存轉盤背景音樂。現在偏陰沉 | 60～90 秒可無縫循環，WAV 48 kHz 立體聲。緊張但俏皮，木琴、撥弦加輕鼓，110～120 BPM，純演奏；不可模仿任何影集配樂 | `survival_spin_bgm.wav` |
| 4 | 生存轉盤守衛：慶祝動作（中獎），以及幅度更大的期待動作 | 沿用現有桃紅守衛造型，RGBA 連續圖，約 24 fps，頭尾接回待機。照[連續動畫標準](https://github.com/littlebow11549/skill-library/blob/main/skills/character-motion-rabbit/SKILL.md) | `survival_spin_guard_{celebrate,anticipation}/` |

## 驗收
- 字標縮到寬 230px 仍讀得清楚，繁中筆畫正確。
- 動作先交關鍵姿勢，使用者看過再補完整影格。
- 音樂附來源與授權，頭尾循環沒有爆音或停頓。
- 使用付費工具前先問使用者。


## 交付紀錄（2026-12-25）
第1項 `lucky_wheel_title-zh.png`、`christmas_star_title-zh.png` 已提交 `af658a2fa3cfd29a8afb30f0518b359c3b239497`，遠端該目錄6檔確認。`assets/source/event-fixes/`，真透明1380×480 RGBA，230px深／淺底檢查清晰，原已核准的 AR063 繁中字標母稿與 CMS 英文材質對照後直接等比取真 alpha 置中，沒有重生或扭曲文字。README 附兩份原始來源與製作方法、metrics、compose.py、QA。已在對話展示，未改 CMS 正式程式；由 Claude 接入 zh 後實機驗收。第2項以原波特挖寶光位置做12格貼圖；其餘未交。
