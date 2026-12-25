# Games｜設計系統總入口

> 文件性質：2026-12-25 現行設計系統整理（基準 Git `9d5ef70659115dd57a69d485c0402c081815ec28`）。保留原始規則，不改程式、素材或發布；來源宣告非新實機量測。

## 1. 範圍與個別資料
每款有**獨立設計系統**，不能把另一款的 token／畫風硬套上來。本檔是查詢入口及遊戲中心共用設計規格；依實際首頁 [GAMES](../assets/js/stage.js) 四款本 repo 遊戲、六款外部 CMS 活動（遊戲中心共10款，不重算 CMS 活動為本 repo 遊戲）。正式遊戲與候選分開。

| 正式遊戲 | 遊戲設計系統 |
|---|---|
| 記憶水晶 | [獨立文件](../01_memory_crash/DESIGN_SYSTEM.md) |
| 勇氣超人 | [獨立文件](../02_brave_guy/DESIGN_SYSTEM.md) |
| 無盡之戰 | [獨立文件](../03_endless_war/DESIGN_SYSTEM.md) |
| 星之旅途 | [獨立入口](../04_idle_party/DESIGN_SYSTEM.md)，保留 DS-01／UI_GUIDELINE／VISUAL_SYSTEM |

**候選：** [巴哥星晶隊](../01_memory_crash/crew/DESIGN_SYSTEM.md)（九關，未取代正式入口）；不計入四款正式作品，不將其他開發原型列作正式遊戲。

**外部活動：** 幸運轉盤、生存轉盤、魔幻卡包、聖誕星願、狗狗波特的驚喜、喵來神掌由 [CMS 的 event 專案](https://github.com/mootech-asia/cms_system/tree/main/event) 管理活動內設計系統。Games 只維護入口、美術標準、分類與語系傳遞，不重做活動或複製玩法。活動存檔、發獎、收件及各自鎖定規格以 CMS 為準。

## 2. 遊戲中心現行版式（不是第5款遊戲）
來源 [index.html](../index.html)、[stage.css](../assets/css/stage.css)、[stage.js](../assets/js/stage.js)；原金框 hub-shell、AR-063 部分圖示底框已停用，不恢復為現行背景。
| 基礎語意 | 實際值 |
|---|---|
| 頁面 tint | `--tint #0B0B10` 預設；世界切換由 WORLD 取各遊戲 tint；transition .7s |
| 文字 | `--ink #FFF`、`--soft #FFFFFFB8`、`--faint #FFFFFF80` |
| 主操作 | #FF7A1A 橘底白字、17px 800、10px 圓角、桌面 min-height56、手機54px |
| 最愛 | 未選白框、已選 #FF3B5C，熱區48px、圖示24px；aria-pressed |
| 版面 | `--edge clamp(20px,4vw,64px)`；首屏100svh min640/max1100，手機600–860；工具44px、品牌桌面20／手機18px、說明桌面16–20px／手機15px |
| 卡片／收藏 | 桌面12欄 gap14px／列高300–460px，1000px以下240–380px；手機gap10px／列高58vw；rail 桌面116基礎×104、gap10px，手機92×72、gap8px，選中白框 |

字體 Inter／SF Pro Display／系統、繁中 PingFang TC／Noto Sans TC／微軟正黑、日文 Hiragino／Noto Sans JP。名稱字標是各遊戲核准三語獨立圖，背景、人物與 logo 分層，不把多語烘在底圖；Logo、描述和 CTA 同一組寬度。手機760px以下置中、卡片與分類列可橫向捲動，桌面藝術圖靠右；不得因短視窗把重要字壓到底板外。主題色隨選擇、輪播 pause/play、分類、最愛、空狀態、儲存失敗文案，焦點3px白框 offset3，skip link、aria 及 reduced-motion 保持。新增款必補 GAMES/WORLD/ORDER 和語系文案，驗 mosaic 無空格；不擅改主入口順序。

## 3. 上架美術鐵則（沿用，不重製）
依[AR-063](art-requests/2026-12-23_game-center_refresh.md)、[AR-064](art-requests/2026-12-23_game-center_stage-art.md)、[AR-065](art-requests/2026-12-23_game-center_meow-palm.md)、[素材設計鐵則](../AGENTS.md)。
- 必備包：無字 icon底圖1024×1024、獨立手機1024×1536與桌機1536×1024主視覺、繁中／英／日獨立真透明 logo（依需求單尺寸，現行原稿1536×1024；可復用核准舊字標）；另按需求盤點分享及特有 UI 狀態。六槽位都列出，未使用仍保留母稿與引用狀態，不稱已正式套用。
- 主視覺尺寸、同一把尺：手機主角臉/輪軸中心 x50%±6%、y34%±4%，主體寬78–92%；桌機 x68%±5%、y38%±5%，主體寬46–56%；左中留字區、地面及身體完整、四邊滿版。有前中後景且背景暗1–2階；直橫各自構圖，不相互裁切，源文件無字。
- 參考合格與退回圖分別附於 AR-064；各款沿用原設定，生存轉盤無蒙面守衛與影集識別符號。主視覺實際使用 WebP 在 runtime/pic/stage，方形舊 icon／金框為已交稿不等於目前載入。
- 代表樣先審：390px/1440px 並排原圖，量臉/輪中心、寬度、頭頂與腳底。對照同裝置畫面，不因來源圖好看就聲稱實際合格。實際多語字標縮成可看尺寸；原稿與 runtime 遵循 [素材結構](handoffs/2026-12-24-asset-layout.md)。

## 4. 多語與 QA
中心 `zh-Hant/en/ja` 儲存及選擇獨立；目前 URL builder 只將中心語系傳給勇氣超人、無盡之戰，外部活動繁中 zh，其餘 en；日文活動即使已有字串，也不代表中心已發送 ja。未授權不得改此映射。新系統維護必驗：320/390手機、760邊界、820/1440桌機、三語長名、輪播與暫停、收藏持續、空類型、失敗狀態、無橫向溢位、鍵盤／焦點與減少動態、各實際遊戲入口。遊戲中心無需為設計系統新增音樂，保持現有頁面行為；各遊戲內 BGM、FX 沿用各自規格。
本文件沒有測試瀏覽器實畫、CDN、實體手機，也未改任何程式；既有來源證據參見 [中心交接](handoffs/2026-12-23-hub-events.md)。跨 repo QA 不等同正式部署驗收。

## 5. 未來閱讀規則
開工先讀 [AGENTS](../AGENTS.md)、[遊戲收件庫](../game-library/README.md)、[共用技能庫](https://github.com/littlebow11549/skill-library/blob/main/README.md) 與對應作品本文件及權威規格；再讀畫面、程式引用和最新交接。新設計需代表樣/獨立複核，保留既定角色、素材路徑與版本；任何現行 token 或元件不一致先列差異，不為文檔改程式／強行統一。新增作時同目錄新增一份相同名 `DESIGN_SYSTEM.md`、總入口增列，標清正式／候選、動態資產及實際驗收結果。不把文件盤點當成已製作/已上線/已獲玩家認可。
