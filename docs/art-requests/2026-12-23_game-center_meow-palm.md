# AR-065 喵來神掌：遊戲中心上架美術

- 狀態：**4 張全數收圖；主視覺與日文字標已套用，icon 底圖歸檔（現行首頁不使用）**
- 主責：④ 美術收檔。協作：⑩ 介面。工作分支：遊戲中心／AR-065。承辦：GPT 製圖，Claude 收圖、壓縮、套用
- repo `littlebow11549/games`，分支 `claude/fervent-ride-4h0vjm`
- 合計 4 張新圖；繁中、英文字標沿用既有正式檔，不重做
- 遊戲：喵來神掌（Meow Fu Master），<https://mootech-asia.github.io/cms_system/event/20261223_meow_palm/>

## 1. 盤點

| 必備槽位 | 狀態 | 檔案 |
|---|---|---|
| 手機主視覺 | **已收圖套用** | `assets/source/pic/hub-stage/game_center_stage_meow_palm_mobile.png` |
| 電腦主視覺 | **已收圖套用** | `assets/source/pic/hub-stage/game_center_stage_meow_palm_desktop.png` |
| 無字 icon 底圖 | **已交付待檢查** | `assets/source/pic/hub-refresh/game_center_event06_meow_palm_icon_base.png` |
| 日文字標 | **已交付待檢查** | `assets/source/pic/hub-refresh/game_center_event06_meow_palm_logo_ja.png` |
| 繁中字標 | 沿用 | [Logo.png](https://github.com/mootech-asia/cms_system/blob/main/event/20261223_meow_palm/source/images/meow_palm_SRC012_logo/Logo.png) |
| 英文字標 | 沿用 | [title.en.webp](https://github.com/mootech-asia/cms_system/blob/main/event/20261223_meow_palm/source/images/meow_palm_SRC012_logo/title.en.webp) |

- 玩法內美術（角色、場景、道具、介面、音效）由 cms_system 的製作線負責，不在本單。
- 分享圖沿用[現有封面](https://github.com/mootech-asia/cms_system/blob/main/event/20261223_meow_palm/assets/images/share/meow_palm_IMG068_cover.webp)。
- 現有[直式主畫面](https://github.com/mootech-asia/cms_system/blob/main/event/20261223_meow_palm/assets/images/ui/meow_palm_IMG001_keyart.webp)下半部是給機台面板用的，身體在腰部淡掉，不能直接當遊戲中心手機主視覺。

## 2. 參考

- 角色定案：[喵喵設定圖](https://github.com/mootech-asia/cms_system/blob/main/event/20261223_meow_palm/source/images/meow_palm_SRC007_miao/00-approved.png)。橘虎斑、白肚白掌、粉紅肉球、粗黑眉、尖牙，沒有穿衣服。毛色 `#F79038`、深紋 `#AB471B`、白 `#FFF3E6`、肉球 `#F38E91`。
- 動作與氣勢：[封面](https://github.com/mootech-asia/cms_system/blob/main/event/20261223_meow_palm/assets/images/share/meow_palm_IMG068_cover.webp)
- 場景：[練武場](https://github.com/mootech-asia/cms_system/blob/main/event/20261223_meow_palm/assets/images/ui/meow_palm_IMG030_card-gym.webp)
- 合格標準：[AR-064 合格三款](refs/ar064_approved.jpg)，以及已上線的 `game_center_stage_card_pack_*.png`、`game_center_stage_porter_*.png`

## 3. 主視覺 2 張

喵喵朝鏡頭正面打出一掌，肉球最靠近鏡頭、有強烈透視。掌下木箱炸開，木片與金色貓掌代幣飛散。金橘色掌風斜向貫穿畫面。場景是練武場：深藍地板、紅色擂台與貓掌旗幟、頂燈光束，地板反光連續到底。

| 項目 | 手機 `_mobile`，1024×1536 | 電腦 `_desktop`，1536×1024 |
|---|---|---|
| 臉中心 | 寬 50%±6%，高 34%±4% | 寬 68%±5%，高 38%±5% |
| 耳朵頂端 | 高 10%–16% | 高 10%–16% |
| 角色加手掌、木箱寬度 | 78%–92% | 46%–56%，左緣不超過寬 40% |
| 身體 | 雙腳完整，延伸到高 75% 以下 | 雙腳完整，延伸到高 85% 以下 |
| 疊文字區（偏暗、細節少） | 最上 9%、最下 30% | 左側 38%、最下 20% |
| 可能被裁 | 左右各 5% | 上下各 8% |

- 手掌與木箱不可遮住臉。
- 喵喵最亮，背景暗一到兩階，邊緣有藍色與暖金輪廓光。橘毛要和背景清楚分開。
- 場景鋪滿四邊，有前、中、後三層，不可淡成空黑。
- 直式和橫式各自構圖，不可互相裁切或延伸拼貼。
- 旗幟與代幣只能有貓掌圖案，沒有文字、商標、真實品牌。

## 4. icon 底圖 1 張

1024×1024，不透明滿版。喵喵臉部與正面肉球特寫，深藍放射光背景。臉與肉球重點都在 y570 以上；x92–932、y583–973 保持偏暗、簡潔，留給程式疊字標。不畫字、字標底座、緞帶、外框或圓角。縮到 140 px 仍認得出貓臉與肉球。

## 5. 日文字標 1 張

- 文字逐字：**にゃんこ神掌**
- 1536×1024，真透明。照[繁中字標](https://github.com/mootech-asia/cms_system/blob/main/event/20261223_meow_palm/source/images/meow_palm_SRC012_logo/Logo.png)保留金橘漸層筆刷字、上方金色貓掌、深紅潑墨底、下方藍色掌風弧線，只換文字，三語看起來是同一套。
- 縮到 270 px 寬、放在深藍底上仍要好讀。不可加英文副標或其他文字。

## 6. 共同規格

PNG、sRGB。主視覺與 icon 不透明、完全無字、無 logo、無按鈕、無邊框。角色長相與比例照設定圖，不可重新設計；四趾、耳朵、尾巴完整不變形。原稿不壓縮。

## 7. 順序

1. 代表樣：手機、電腦主視覺各 1 張。推上後停下，等使用者認可。
2. 認可後做 icon 底圖與日文字標。

## 8. 交付前自檢

1. 與合格三款、魔幻卡包、狗狗波特並排，直式 390 px 寬、橫式 1440 px 寬，主角大小、臉的高度、明暗是同一套。
2. 量出臉中心、耳頂、寬度、左緣、腳底百分比，寫進本單，對照第 3 節。
3. 尺寸、檔名、sRGB 正確，能重新開啟；字標真透明、逐字核對。
4. 推送後從遠端讀回檔案清單，回報提交編號，並把本單與 `README.md` 的狀態改成已交付待檢查。
5. 只推素材與這兩份文件，不改程式，不 force push。

## 9. 上架條件（Claude 負責，不是美術工作）

- 開局遊戲幣已改為 50 枚並上線（cms_system `9434964`），從遊戲中心進入可以直接開玩。50 枚用完後可在投幣口免費重領 50 枚。
- 卡片、分類、三語說明、排序（12/23，最新）與首頁預載，收圖後一次套用。

## 10. 代表樣交付紀錄（2026-12-24）

本輪僅交手機及電腦主視覺兩張源 PNG。依 CMS main `272830ebe674ac17b74141f4d520f2ce08580d73` 已核准喵喵設定圖、實際封面及練武場原件製作；分別獨立生成直式與橫式，並對照 AR-064 合格三款展示圖、勇氣超人、魔幻卡包及狗狗波特的原稿，於 390 px 寬（390×585）和 1440 px 寬（1440×960）並排檢視。喵喵頭部在同系列範圍內，前掌近景大、雙腳均完整，較暗背景保留深藍練武場、紅擂台、旗幟、反光及前中後景。臉、耳、尾、白肚白掌及四枚小肉球、粗黑眉、尖牙均目視核對；無服裝、無文字、無 logo 或 UI；木箱未遮住臉、腳底。圖像色彩保持 sRGB，PNG 原始 IDAT 不重新編碼，僅標示 sRGB metadata；像素逐一相同，兩張重新開啟驗證。

### 第 3 節構圖量測（原稿像素，目視取輪廓，約值）

以臉部五官區中心為準（不含雙耳、鬚），寬度是角色、近景掌、箱體的實體輪廓（不含獨立金幣、飛散木屑及光跡）；以輪廓最外沿取左緣與最低腳底。

| 項目 | 手機 1024×1536 | 電腦 1536×1024 |
|---|---|---|
| 臉中心 X / Y | 約 (560, 480) → 54.7% / 31.3% | 約 (1120, 355) → 72.9% / 34.7% |
| 耳朵最高點 Y | 約 243 → 15.8% | 約 150 → 14.6% |
| 主體+掌+箱體 X 左至右 | 約 66–975 → 6.4%–95.2% | 約 612–1454 → 39.8%–94.7% |
| 主體+掌+箱體寬度 | 約 909 px → 88.8% | 約 842 px → 54.8% |
| 最低腳底 Y | 約 1176 → 76.6% | 約 903 → 88.2% |
| 文字安全區 | 上緣暗色屋架；下方以低細節地板反光為主；約 5% 側緣只可能觸細毛 | 左側 38% 暗色練武場、下方以地板反光為主；上下 8% 保留雙腳與耳朵 |

量測符合目標範圍（為目視邊界約值，桌面臉中心接近右界；手機尾巴細毛近右側安全裁線），待使用者視覺認可。純原稿比較並不等同遊戲 CSS 實際裁切或手機實機驗證；此輪不更動程式、不宣稱已套用上線。

| 交付檔 | 原始像素 | SHA-256 |
|---|---|---|
| `game_center_stage_meow_palm_mobile.png` | 1024×1536 RGB sRGB | `aed042f5c79cc301306f10678b0490784655dfe6ebe0daea74ec3b57244d75e0` |
| `game_center_stage_meow_palm_desktop.png` | 1536×1024 RGB sRGB | `c1fbc30d1275e2b43145f2b26d3e703bf8bd7d309b7eccec9c57280b3a6773a8` |

兩張原稿交付後停止，等待使用者認可；icon 無字底圖及日文字標未製作。繁中、英文字標沿用既有正式檔，未重新製作。Claude 收圖後再負責套用及實際顯示驗收，另應檢查短高桌面（1440×810）舞台 CSS 裁切；不得先行更動本輪代表樣或程式。

## 11. 收圖紀錄（2026-12-24）

主視覺 2 張檢查合格並套入遊戲中心，繁中、英文字標沿用既有正式檔。日文字標交付前，日文版顯示英文字標；交付後輸出 `assets/runtime/pic/stage/meow-palm_logo_ja.webp`，並移除 `stage.js` 內該遊戲的 `logos` 設定。下一步：icon 底圖與日文字標各 1 張，規格見第 4、5 節。

## 12. 第 2 批交付紀錄（2026-12-24）

依使用者認可主視覺且已上線的指示，補完第 4、5 節剩餘原稿，共兩張。以 CMS main `272830ebe674ac17b74141f4d520f2ce08580d73` 的喵喵設定、現有封面和繁中／英文字標為基準。獨立無字底圖不含 Logo、底座、緞帶、邊框或圓角；四枚小粉紅肉球及中央掌心、橘毛粗黑眉與白口鼻均對圖。臉部五官與粉紅肉球重點位於原稿 y570 以上；x92–932 / y583–973 區域 90 分位亮度約 35/255（中位 15/255），低細節深藍，只有少量肩部漸暗尾緣；140 px 預覽確認貓臉／前掌仍清楚。日文逐字目視確認「にゃんこ神掌」（に・ゃ・ん・こ・神・掌），獨立真 alpha，保留金橘筆刷字、金色貓掌、深紅潑墨、藍色弧線，與原繁中／英文字標於 270 px 寬深藍底並排，完整可讀，無副標。

| 檔案 | 尺寸／格式 | SHA-256 | 自檢 |
|---|---|---|---|
| `game_center_event06_meow_palm_icon_base.png` | 1024×1024 RGB sRGB | `487f2b7eac521e48217a4738e96d1849b3884e749b9c4878c6a096ca3a0a571e` | 不透明滿版、無字，生成 1254×1254 等比縮小，PNG 無損編碼 |
| `game_center_event06_meow_palm_logo_ja.png` | 1536×1024 RGBA sRGB | `da6dcf8e9cf80dd0fa3f9cec04c1181ccbfc49c931744367e3a2166504bca0d8` | 生成 1942×809，等比縮小後置中透明畫布；alpha 0–255，完全透明像素約 62.46%，四角透明 |

均重新開啟核對尺寸、色彩與透明。兩張主視覺與既有繁中、英文字標保持不變。至此 AR-065 新製 4/4 原稿交付，本次僅新增兩張素材、更新本單與 README；未更改程式、未套用新 icon／日文字標。待 Claude 收圖、壓縮、接入與上線驗證。
