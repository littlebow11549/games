# AR-069 第 1 項 — 遊戲內繁中字標（2 張，待程式端套入）

原需求：Games `docs/art-requests/2026-12-25_event-games-fixes.md`。交 Games 分支 `claude/fervent-ride-4h0vjm` 的 `assets/source/event-fixes/`。僅第 1 項美術母稿，未修改 CMS 或遊戲程式、未部署；其他挖寶提示光、配樂及守衛動作另行收件。

## 交付

| 檔名 | 文字／規格 | 視覺 |
|---|---|---|
| `lucky_wheel_title-zh.png` | 幸運轉盤／1380×480 PNG RGBA | 舞台霓虹燈泡、金色立體字、上方彩色輪盤及星芒 |
| `christmas_star_title-zh.png` | 聖誕星願／1380×480 PNG RGBA | 使用者曾要求並核可的橫式版；黃金倒角字、紅絨牌、松葉、冬雪、冬青漿果與金星 |

## 原稿來源／查核

先比對 Games AR063 既有遊戲中心真透明母稿與 CMS 現行英韓泰標題，避免重做已核准設計。兩款既有母稿**文字、材質、厚度及裝飾皆與本活動相符**，所以保留識別與橫式造型，只調整為活動標題槽專用 1380×480，非新生圖。

| 用途 | Repo、路徑與 blob SHA |
|---|---|
| 幸運轉盤繁中母稿 | Games `assets/source/pic/hub-refresh/game_center_event01_lucky_wheel_logo_zh.png`　4bc8699ce9bf3fb7a80a6234612f02110331a9a5 |
| 聖誕星願已核准橫式 V2 | Games `assets/source/pic/hub-refresh/game_center_event04_christmas_star_logo_zh_v2.png`　deeb12ef4e1a8a13de92e67a360ec626241187c0 |
| 幸運轉盤官方英文字標原稿 | CMS `event/20261111_lucky_wheel/source/images/lucky_wheel_SRC006_title-v4/title-en-original.png`　8b136b5ed27bdef2df53de29d5d2b9bdca47f9b7 |
| 幸運轉盤官方英文現役 | CMS `event/20261111_lucky_wheel/assets/images/title/lucky_wheel_IMG029_title-en.webp`　5036df0ee76149adb4bb6415d3e8237122639c53 |
| 聖誕星願正式字標合集 | CMS `event/20261204_christmas_star/source/images/christmas_star_SRC001_locked_art/titles.png`　db60b480fa164aec41504a663945d7fc558a8fde |
| 聖誕星願官方英文現役 | CMS `event/20261204_christmas_star/assets/images/title/christmas_star_IMG029_title-en.webp`　5356d1ddc8919c691e7137c705d23d77f189b6db |

已讀上述實際原圖，最新 CMS 的幸運轉盤 `config.js` zh 指向 en；聖誕星願 title 僅有 en/ko/th。母稿復用解決缺中文標題，現有圖案、主題與既有正式語系都不必改。原檔不覆蓋。

## 工具／後製記錄
- Pillow 原生 RGBA alpha bbox 取像、保留 6 px 護邊，原稿縮小後**不變形**置中於真透明 1380×480 畫布。只去掉星願母稿遠離主圖、alpha=1 的幾乎不可見畫布雜訊；保留圖案邊緣抗鋸齒與漸層透明，未做顏色或字形修改。
- Lucky 實際等比縮放 77.108%；Christmas 86.822%；兩檔都從 1536×1024 原稿實際縮小，不是放大舊 WebP 交差。原生設計素材維持原位置。沒有新生圖、提示詞、付費工具或字體新增。
- 設計調用：skill-library README/projects/cms_system、event-workflow、N01 定案沿用、N03 同尺寸驗收；字標依現行官方材質，不使用 Bootstrap/UI 假 Logo、不把系統字打進圖片。

## 驗收及限制
- 兩檔 PNG 1380×480、真 RGBA，四邊 alpha 最大值為 0；alpha=0 比例 54.15%／40.85%。英文字標活動槽為 690×240，這兩張為需求指定 2x 母稿。
- 230 CSS px 實際縮圖，以深藍與淺底逐張確認「幸運轉盤」「聖誕星願」繁中筆畫正確，沒有英文、日文或額外文字，兩款可辨識。Lucky 圖形實際 165.17×72.5px，Christmas 216.5×72.5px（alpha≥16）。前者徽章比較高、寬度較小是四字母稿原比例，刻意不橫向拉伸。
- `metrics.json` 記錄來源、裁切、尺寸、透明度、實際 230 px 量測、SHA256。 `*_230px_QA.png` 是軟體合成檢查，不是實際遊戲畫面。
- **待 Claude**：照各活動現行內部 zh 預覽規則新增/替換 zh 的標題資源映射，在 390px 及 230px 標題實際套圖檢查；其他公開語系、玩法、配置不變。未實體手機實測、未接入 CMS、未上線。兩張都需使用者對活動位置與大小審核後才供正式使用。

