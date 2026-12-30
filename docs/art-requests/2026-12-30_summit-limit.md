# AR-SL02　巔峰極限 · 雙站活動圖包

既有 CMS 全 2D 攀登活動接入遊戲中心。基準 games 1bee44e、cms_system 2515758。已讀製作鐵則，中央交總監派④美術收件的 AR-SL02 入口展示、⑩介面的卡片及主視覺、⑫複測的多語及啟動路徑，Codex 依序承辦。沿用既有內容與其餘作品順序。限首頁與對應資產、QA、登錄和交接。

## 階段規劃及設計調用紀錄

技能庫 d8d0b82、專案查表、AR-063 B1/B3、AR-064 §2/3/5/7 及合格／退回參考。N01 先列尺寸與安全區，E56 確認雪山字標在三語實際位置，VIS-01 核對 390 及 1440 的主角視線和手勢。無立體引擎、無額外遊戲目錄。先預覽代表樣及量測，再落版、獨立複測、核對實際發佈連結。現有雪豹造型見 cms_system 的 summit_limit_SRC002，圖件不共用其他遊戲角色。

| 槽 | 路徑（assets/source/pic 下） | 規格 |
|---|---|---|
| 無字 icon | hub-refresh/game_center_event08_summit_limit_icon_base.png | 1024²，白色雪豹和紅衣、黃圍巾在上半。x92–932 y583–973 由程式疊標。 |
| 直式 | hub-stage/game_center_stage_summit_limit_mobile.png | 1024×1536，臉 50%/34%，頭頂 10–16%，主體寬 78–92%，下方完整冰台。 |
| 橫式 | hub-stage/game_center_stage_summit_limit_desktop.png | 1536×1024，臉 68%/38%，頭頂 10–16%，主體寬 46–56%，下方完整地面，左側留白。 |
| 繁中字標 | hub-refresh/game_center_event08_summit_limit_logo_zh.png | 1536×1024 透明，巔峰極限 |
| 英文字標 | hub-refresh/game_center_event08_summit_limit_logo_en.png | 1536×1024 透明，SUMMIT LIMIT |
| 日文字標 | hub-refresh/game_center_event08_summit_limit_logo_ja.png | 1536×1024 透明，限界登頂 |

CMS 另交獨立封面、分享圖、韓泰字標、直式玩法背景與碎冰動畫。遊戲內角色、獎勵、結局、操作與手機直式玩法由 CMS 原活動負責。遊戲中心使用獨立完整首屏構圖，無裁出另一版或加框、加字。

## SL02.2 · 交付與複驗

採用既有雪豹造型。角色在 CMS 會轉身、兩手交替持鎬、屈膝上攀和翻落。錯誤的轉身試稿整張排除，詳見 [CMS 退修紀錄](https://github.com/mootech-asia/cms_system/blob/db28e6e/event/20261230_summit_limit/source/images/summit_limit_SRC021_climbing/README.md)。配音改為原創成年嚮導。分享鍵已移除。

| 交付編號 | 維護位置 | 介面用途 | 驗收 |
|---|---|---|---|
| AR-SL02-I | event08 的 icon_base → summit-limit_icon.webp | 遊戲縮圖，文字分層顯示，以各語標題壓在下方 | 檢查亮暗背景和實際縮圖 |
| AR-SL02-M | stage 的 mobile → summit-limit_mobile.webp | 手機主圖、窄版收藏卡 | 360、390 寬，臉與冰鎬完整，底部由標題和操作區覆蓋 |
| AR-SL02-D | stage 的 desktop → summit-limit_desktop.webp | 寬螢幕主圖、橫版收藏卡 | 820、1440 寬，臉和寶石位於右側，左側呈現按鈕及標題 |
| AR-SL02-ZH／EN／JA | logo_zh、logo_en、logo_ja → summit-limit_logo_*.webp | 主視覺、縮圖、收藏卡分語系置換 | 繁中、英文、日文各四種尺寸，切語系後導向對應介面 |

原始 PNG 與網頁 WebP 一對一同尺寸，分別逐像素比較 RGBA，六組不同像素皆為零。SHA-256、尺寸和用途見 [record06](../../assets/records/game_center_record06_summit_limit.json)。本作沿用「巔峰極限」繁中正式題字，英文、日文各有獨立圖檔。AR-SH16 已使用 event07，這次新增的編號為 event08。

美術製作提示摘要。無字方圖以晴空逆光、雪豹、冰鎬和帶暗部的冰台組成。獨立直圖以極光雪山和紅衣雪豹為中心，保留帽頂，金色護目鏡和冰鎬由月光描邊。獨立橫圖使角色由山脊伸手取綠寶石，視線和光線往右上集中。字標延續冰雪稜角與深藍立體外輪廓，保留透明外圍。手機與桌面各自覆蓋下方漸層，不互裁。原圖構圖以實際覆核為準，橫圖臉部高於原始目標線。待玩家最終視覺確認。
