# endless_war 素材索引

## 2026-12-23 石破成年 V4 原稿

依故事過場成人版更新設定集 I10；本體 T 字三視圖、獨立岩盾及兩份完整原模已歸檔。原 V3 保留，新素材尚未實裝。詳見 [原檔雜湊與分片](shipo-v4/manifest.json)、[交接](../../../docs/handoffs/2026-12-23-endless-war-shipo-v4.md)。

- 更新：2026-12-10，④ 美術需求與收檔部。機器可讀版：[asset-inventory.json](endless_war_asset-inventory.json)（每檔一筆，含 SHA-256 基準）；改名紀錄：[asset-renames.json](endless_war_asset-renames.json)。
- 收件檢查：`node 03_endless_war/tools/art/check-delivery.mjs --ar all`（自測 `node --test 03_endless_war/tools/art/check-delivery.test.mjs`）。對照 GPT 的 [V1 清單](endless_war_art_delivery_2026-12-10.csv)、[V2 清單](endless_war_art_delivery_v2_2026-12-10.csv)、[精靈增補紀錄](endless_war_spirit_expansion.json)。
- 本次結果：118 檔通過、75 項待中央決定、0 失敗。所有 V1 都保留，新版用 `_v2`／`_v3`；git 歷史與 SHA-256 都沒有覆蓋或刪除。66 個原生原檔在 ZIP 內以 SHA-256 找到並核對尺寸。
- 版本狀態：現役／已取代（保留歷史）／備選（未採用）／原檔封存。驗收狀態：除 logo06 繁中主標（使用者 2026-12-10 認可）外，現役檔一律「規格檢查完成，待遊戲總監審核」。規格檢查只證明尺寸、透明、命名、雜湊與覆蓋，不代表美術驗收。

## 總覽

| 需求單 | 內容 | 原清單 | 現役 | 已取代 | 備選 | 原檔 ZIP | 現役規格檢查 |
|---|---|---:|---:|---:|---:|---:|---|
| AR-030 | 風格示意 3 張（另附標誌 logo01/05/06） | 3 | 5 | 3 | 13 | 3 | 0 通過、5 待決定 |
| AR-031 | 人物設定集 10 張（另附精靈、配角、分鏡） | 10 | 37 | 10 | 0 | 7 | 35 通過、2 待決定 |
| AR-032 | 巨獸與神祇設定集 8 張 | 8 | 8 | 8 | 0 | 3 | 全部通過 |
| AR-033 | 場景視覺設定集 13 張 | 13 | 13 | 14 | 0 | 2 | 0 通過、13 待決定 |
| AR-034 | 專輯新曲封面 3 張 | 3 | 3 | 3 | 0 | 2 | 0 通過、3 待決定 |
| AR-035 | 山海精靈增補 16 種 | 16 | 16 | 0 | 0 | 0 | 全部通過 |
| AR-037 | 遊戲介面 | 4 | 4 | 0 | 0 | 0 | 0 通過、4 待決定 |
| AR-038 | 載入畫面 | 2 | 2 | 0 | 0 | 0 | 0 通過、2 待決定 |
| REF | 既有參考（專輯封面、Steam、灰模） | — | 47 | 0 | 0 | 0 | 全部通過 |
| NONE | 無需求單的交付 | — | 1 | 0 | 0 | 0 | 全部通過 |

「原清單」是需求單原本列出的現役檔數；現役多出的是 GPT 另附（精靈、配角、分鏡、標誌）。

## 規格問題（交中央決定）

1. **放大交付。** AR-030、AR-033、AR-034 的現役 V2 是原生圖以 Lanczos 放大到需求尺寸（×1.15～×1.67），GPT 在 CSV 註明「審稿尺寸」並把原生圖放在同資料夾 ZIP。V1 的 AR-031／032 設定集是 1536×1024 原圖組成 3000×2000（×1.95，已被 V2 取代）。AGENTS 第 9 條不允許插值放大冒充細節：細節以 ZIP 內原生圖為準，若需要原生 3000×2000／2560×1440／2048×2048，需重開需求。
2. **concept05 雷暴 V3** 是 1672×941，未放大到需求的 2560×1440；GPT 在 AR-033「雷暴高架鐵道修訂」註明尺寸與 SHA-256（相符）。
3. **沒有 SHA-256 交付紀錄：** logo05、logo06（含已認可的 logo06_primary）、loading01、ui01～05。logo05／06 的 PNG 與 `artbook/downloads/` 的 v5／v6 ZIP 內 wordmark-zh.png 位元組相同。
4. **命名：** `spirit_cast04_zheng.png`、`spirit_cast07_qinggeng.png` 不符 `前綴_類別NN_用途`（建議 `spirit27_zheng`、`spirit28_qinggeng`，改名要中央同意並記入改名紀錄）。標誌以類別號 logo01／05／06 當版本號，logo02～04 不在 `branding/`（v3／v4 只在 `artbook/downloads/` 的 ZIP，檔名無前綴）；AGENTS 規定同一用途用 `_vN`。
5. **AR-033 需求單** V1 表格有 12 個檔名省略 `endless_war_` 前綴（實際交付檔名正確）。
6. **未引用的原檔包：** `sheet/endless_war_ar031_v2_layout.zip` 不在任何 CSV 或需求單。
7. **已認可標誌的配套只在 ZIP：** logo06 的英文、日文字標與 App 圖示（1024、512、192、180、48、32）只在 `artbook/downloads/bifang-centered-v6.zip`（v5 ZIP 的圖示位元組相同），沒有以正式檔名放進 `source/pic/branding/`。
8. **精靈系統未定：** AR-035 與 spirit01～10 規格全過（真透明、邊緣透明、無假棋盤格），但 VISUAL_DIRECTION 列為「是否納入遊戲待使用者決定」。

## 資料夾規則問題

- `03_endless_war/artbook/`（24 檔、約 270 MB）：統一結構沒有這個資料夾。內含兩本 80～85 MB 的 PDF（接近 GitHub 單檔 100 MB 上限）、建置程式（.py）、手機版 PDF，以及重複 repo 內容的 ZIP：`spirit-expansion.zip`（重複 16 張精靈）、`field-interface-loading.zip`（重複 ui、loading、logo06 與 proto 程式）、logo v3～v6 ZIP。
- `03_endless_war/proto/`：GPT 新增 `assets/field/` 7 個執行期 WebP／SVG、`js/field-ui.js`、`css/field.css`，並改 `index.html`、`js/hud.js`、`js/input.js`（commit 29b4c80）。README 規定 GPT 不改程式；PLAN 規定 proto 只作灰模參考、執行期素材放 `assets/runtime/`。
- `source/pic/ui/` 的 ui01～05 是原型實機截圖（780×1688＝390×844 @2x），不是介面母檔；AGENTS 資料夾鐵則第 4 條不留驗收截圖。
- `concept/` 內的 `storyboard01_weiyan-awakening`（分鏡，§3.7 應在 `source/pic/cinematics/`）與 `editorial01_visual-book-cover`（設定冊封面，無需求單）。
- AR-034 新封面依需求單放在 `reference/`，和使用者的參考封面混放。

## 現役檔案

### AR-030 風格示意 3 張（另附標誌 logo01/05/06）

需求單：[2026-12-10_endless-war_style-samples.md](../../../docs/art-requests/2026-12-10_endless-war_style-samples.md)

| 用途 ID | 檔案 | 像素 | 版本 | 驗收狀態 | 備註 |
|---|---|---|---|---|---|
| `style.main-menu` | [style01_main-menu_v2.png](../source/pic/style/endless_war_style01_main-menu_v2.png) | 1080x1920 | v2 | 規格檢查完成，待遊戲總監審核 | 原生 941x1672 放大 ×1.15（Lanczos 審稿尺寸） |
| `style.combat` | [style02_combat_v2.png](../source/pic/style/endless_war_style02_combat_v2.png) | 1080x1920 | v2 | 規格檢查完成，待遊戲總監審核 | 原生 941x1671 放大 ×1.15（Lanczos 審稿尺寸） |
| `style.boss-xiangliu` | [style03_boss-xiangliu_v2.png](../source/pic/style/endless_war_style03_boss-xiangliu_v2.png) | 1920x1080 | v2 | 規格檢查完成，待遊戲總監審核 | 原生 1672x941 放大 ×1.15（Lanczos 審稿尺寸） |
| `brand.logo.application` | [logo06_application.png](../source/pic/branding/endless_war_logo06_application.png) | 1720x950 | v6 另附 | 規格檢查完成，待遊戲總監審核 | 交付紀錄沒有 SHA-256 |
| `brand.logo.zh` | [logo06_primary.png](../source/pic/branding/endless_war_logo06_primary.png) | 1800x1350 | v6 另附 | 使用者已認可（2026-12-10） | 位元組同 artbook/downloads/bifang-centered-v6.zip:wordmark-zh.png；交付紀錄沒有 SHA-256 |

### AR-031 人物設定集 10 張（另附精靈、配角、分鏡）

需求單：[2026-12-10_endless-war_character-sheets.md](../../../docs/art-requests/2026-12-10_endless-war_character-sheets.md)

| 用途 ID | 檔案 | 像素 | 版本 | 驗收狀態 | 備註 |
|---|---|---|---|---|---|
| `sheet.cast.yanlie-brother` | [cast01_yanlie-brother.png](../source/pic/sheet/endless_war_cast01_yanlie-brother.png) | 3000x2000 | v1 另附 | 規格檢查完成，待遊戲總監審核 |  |
| `sheet.cast.zhuyan-human` | [cast02_zhuyan-human.png](../source/pic/sheet/endless_war_cast02_zhuyan-human.png) | 3000x2000 | v1 另附 | 規格檢查完成，待遊戲總監審核 |  |
| `sheet.cast.harbor-villager` | [cast03_harbor-villager.png](../source/pic/sheet/endless_war_cast03_harbor-villager.png) | 3000x2000 | v1 另附 | 規格檢查完成，待遊戲總監審核 |  |
| `sheet.cast.hunter-elite` | [cast04_hunter-elite.png](../source/pic/sheet/endless_war_cast04_hunter-elite.png) | 3000x2000 | v1 另附 | 規格檢查完成，待遊戲總監審核 |  |
| `sheet.cast.core-guard` | [cast05_core-guard.png](../source/pic/sheet/endless_war_cast05_core-guard.png) | 3000x2000 | v1 另附 | 規格檢查完成，待遊戲總監審核 |  |
| `sheet.cast.yan-family` | [cast06_yan-family.png](../source/pic/sheet/endless_war_cast06_yan-family.png) | 3000x2000 | v1 另附 | 規格檢查完成，待遊戲總監審核 |  |
| `sheet.cast.academy-trainee` | [cast07_academy-trainee.png](../source/pic/sheet/endless_war_cast07_academy-trainee.png) | 3000x2000 | v1 另附 | 規格檢查完成，待遊戲總監審核 |  |
| `sheet.cast.festival-citizen` | [cast08_festival-citizen.png](../source/pic/sheet/endless_war_cast08_festival-citizen.png) | 3000x2000 | v1 另附 | 規格檢查完成，待遊戲總監審核 |  |
| `sheet.cast.shu` | [cast09_shu.png](../source/pic/sheet/endless_war_cast09_shu.png) | 3000x2000 | v1 另附 | 規格檢查完成，待遊戲總監審核 |  |
| `sheet.cast.hu` | [cast10_hu.png](../source/pic/sheet/endless_war_cast10_hu.png) | 3000x2000 | v1 另附 | 規格檢查完成，待遊戲總監審核 |  |
| `sheet.cast.queen-mother` | [cast11_queen-mother.png](../source/pic/sheet/endless_war_cast11_queen-mother.png) | 3000x2000 | v1 另附 | 規格檢查完成，待遊戲總監審核 |  |
| `sheet.cast.xingtian` | [cast12_xingtian.png](../source/pic/sheet/endless_war_cast12_xingtian.png) | 3000x2000 | v1 另附 | 規格檢查完成，待遊戲總監審核 |  |
| `sheet.cast.zhulong-deity` | [cast13_zhulong-deity.png](../source/pic/sheet/endless_war_cast13_zhulong-deity.png) | 3000x2000 | v1 另附 | 規格檢查完成，待遊戲總監審核 |  |
| `sheet.cast.dijiang-true` | [cast14_dijiang-true.png](../source/pic/sheet/endless_war_cast14_dijiang-true.png) | 3000x2000 | v1 另附 | 規格檢查完成，待遊戲總監審核 |  |
| `sheet.char.weiyan` | [sheet01_weiyan_v2.png](../source/pic/sheet/endless_war_sheet01_weiyan_v2.png) | 3000x2000 | v2 | 規格檢查完成，待遊戲總監審核 |  |
| `sheet.char.shenting` | [sheet02_shenting_v2.png](../source/pic/sheet/endless_war_sheet02_shenting_v2.png) | 3000x2000 | v2 | 規格檢查完成，待遊戲總監審核 |  |
| `sheet.char.baizhi` | [sheet03_baizhi_v2.png](../source/pic/sheet/endless_war_sheet03_baizhi_v2.png) | 3000x2000 | v2 | 規格檢查完成，待遊戲總監審核 |  |
| `sheet.char.yueli` | [sheet04_yueli_v2.png](../source/pic/sheet/endless_war_sheet04_yueli_v2.png) | 3000x2000 | v2 | 規格檢查完成，待遊戲總監審核 |  |
| `sheet.char.hailan` | [sheet05_hailan_v2.png](../source/pic/sheet/endless_war_sheet05_hailan_v2.png) | 3000x2000 | v2 | 規格檢查完成，待遊戲總監審核 |  |
| `sheet.char.shipo` | [sheet06_shipo_v2.png](../source/pic/sheet/endless_war_sheet06_shipo_v2.png) | 3000x2000 | v2 | 規格檢查完成，待遊戲總監審核 |  |
| `sheet.char.weiyan-final` | [sheet07_weiyan-final_v2.png](../source/pic/sheet/endless_war_sheet07_weiyan-final_v2.png) | 3000x2000 | v2 | 規格檢查完成，待遊戲總監審核 |  |
| `sheet.char.baichong` | [sheet08_baichong_v2.png](../source/pic/sheet/endless_war_sheet08_baichong_v2.png) | 3000x2000 | v2 | 規格檢查完成，待遊戲總監審核 |  |
| `sheet.char.yanlie` | [sheet09_yanlie_v2.png](../source/pic/sheet/endless_war_sheet09_yanlie_v2.png) | 3000x2000 | v2 | 規格檢查完成，待遊戲總監審核 |  |
| `sheet.char.sijing` | [sheet10_sijing_v2.png](../source/pic/sheet/endless_war_sheet10_sijing_v2.png) | 3000x2000 | v2 | 規格檢查完成，待遊戲總監審核 |  |
| `spirit.zheng` | [spirit_cast04_zheng.png](../source/pic/sheet/endless_war_spirit_cast04_zheng.png) | 1254x1254 | v1 另附 | 規格檢查完成，待遊戲總監審核 | 掌上精靈；是否納入遊戲待使用者決定（VISUAL_DIRECTION）；命名不符 類別NN_用途 |
| `spirit.qinggeng` | [spirit_cast07_qinggeng.png](../source/pic/sheet/endless_war_spirit_cast07_qinggeng.png) | 1254x1254 | v1 另附 | 規格檢查完成，待遊戲總監審核 | 掌上精靈；是否納入遊戲待使用者決定（VISUAL_DIRECTION）；命名不符 類別NN_用途 |
| `spirit.weiyan` | [spirit01_weiyan.png](../source/pic/sheet/endless_war_spirit01_weiyan.png) | 1254x1254 | v1 另附 | 規格檢查完成，待遊戲總監審核 | 掌上精靈；是否納入遊戲待使用者決定（VISUAL_DIRECTION） |
| `spirit.shenting` | [spirit02_shenting.png](../source/pic/sheet/endless_war_spirit02_shenting.png) | 1254x1254 | v1 另附 | 規格檢查完成，待遊戲總監審核 | 掌上精靈；是否納入遊戲待使用者決定（VISUAL_DIRECTION） |
| `spirit.baizhi` | [spirit03_baizhi.png](../source/pic/sheet/endless_war_spirit03_baizhi.png) | 1254x1254 | v1 另附 | 規格檢查完成，待遊戲總監審核 | 掌上精靈；是否納入遊戲待使用者決定（VISUAL_DIRECTION） |
| `spirit.yueli` | [spirit04_yueli.png](../source/pic/sheet/endless_war_spirit04_yueli.png) | 1254x1254 | v1 另附 | 規格檢查完成，待遊戲總監審核 | 掌上精靈；是否納入遊戲待使用者決定（VISUAL_DIRECTION） |
| `spirit.hailan` | [spirit05_hailan.png](../source/pic/sheet/endless_war_spirit05_hailan.png) | 1254x1254 | v1 另附 | 規格檢查完成，待遊戲總監審核 | 掌上精靈；是否納入遊戲待使用者決定（VISUAL_DIRECTION） |
| `spirit.shipo` | [spirit06_shipo.png](../source/pic/sheet/endless_war_spirit06_shipo.png) | 1536x1024 | v1 另附 | 規格檢查完成，待遊戲總監審核 | 掌上精靈；是否納入遊戲待使用者決定（VISUAL_DIRECTION） |
| `spirit.weiyan-final` | [spirit07_weiyan-final.png](../source/pic/sheet/endless_war_spirit07_weiyan-final.png) | 1254x1254 | v1 另附 | 規格檢查完成，待遊戲總監審核 | 掌上精靈；是否納入遊戲待使用者決定（VISUAL_DIRECTION） |
| `spirit.baichong` | [spirit08_baichong.png](../source/pic/sheet/endless_war_spirit08_baichong.png) | 1254x1254 | v1 另附 | 規格檢查完成，待遊戲總監審核 | 掌上精靈；是否納入遊戲待使用者決定（VISUAL_DIRECTION） |
| `spirit.yanlie` | [spirit09_yanlie.png](../source/pic/sheet/endless_war_spirit09_yanlie.png) | 1254x1254 | v1 另附 | 規格檢查完成，待遊戲總監審核 | 掌上精靈；是否納入遊戲待使用者決定（VISUAL_DIRECTION） |
| `spirit.sijing` | [spirit10_sijing.png](../source/pic/sheet/endless_war_spirit10_sijing.png) | 1254x1254 | v1 另附 | 規格檢查完成，待遊戲總監審核 | 掌上精靈；是否納入遊戲待使用者決定（VISUAL_DIRECTION） |
| `cine.weiyan-awakening` | [storyboard01_weiyan-awakening.png](../source/pic/concept/endless_war_storyboard01_weiyan-awakening.png) | 3136x3120 | v1 另附 | 規格檢查完成，待遊戲總監審核 |  |

### AR-032 巨獸與神祇設定集 8 張

需求單：[2026-12-10_endless-war_beast-sheets.md](../../../docs/art-requests/2026-12-10_endless-war_beast-sheets.md)

| 用途 ID | 檔案 | 像素 | 版本 | 驗收狀態 | 備註 |
|---|---|---|---|---|---|
| `sheet.beast.zhuyan` | [sheet11_zhuyan_v2.png](../source/pic/sheet/endless_war_sheet11_zhuyan_v2.png) | 3000x2000 | v2 | 規格檢查完成，待遊戲總監審核 |  |
| `sheet.beast.xiangliu` | [sheet12_xiangliu_v2.png](../source/pic/sheet/endless_war_sheet12_xiangliu_v2.png) | 3000x2000 | v2 | 規格檢查完成，待遊戲總監審核 |  |
| `sheet.beast.kui` | [sheet13_kui_v2.png](../source/pic/sheet/endless_war_sheet13_kui_v2.png) | 3000x2000 | v2 | 規格檢查完成，待遊戲總監審核 |  |
| `sheet.beast.paoxiao` | [sheet14_paoxiao_v2.png](../source/pic/sheet/endless_war_sheet14_paoxiao_v2.png) | 3000x2000 | v2 | 規格檢查完成，待遊戲總監審核 |  |
| `sheet.beast.zhulong` | [sheet15_zhulong_v2.png](../source/pic/sheet/endless_war_sheet15_zhulong_v2.png) | 3000x2000 | v2 | 規格檢查完成，待遊戲總監審核 |  |
| `sheet.beast.cangjingzhe` | [sheet16_cangjingzhe_v2.png](../source/pic/sheet/endless_war_sheet16_cangjingzhe_v2.png) | 3000x2000 | v2 | 規格檢查完成，待遊戲總監審核 |  |
| `sheet.god.ancient-gods` | [sheet17_ancient-gods_v2.png](../source/pic/sheet/endless_war_sheet17_ancient-gods_v2.png) | 3000x2000 | v2 | 規格檢查完成，待遊戲總監審核 |  |
| `sheet.enemy.minor-enemies` | [sheet18_minor-enemies_v2.png](../source/pic/sheet/endless_war_sheet18_minor-enemies_v2.png) | 3000x2000 | v2 | 規格檢查完成，待遊戲總監審核 |  |

### AR-033 場景視覺設定集 13 張

需求單：[2026-12-10_endless-war_scene-concepts.md](../../../docs/art-requests/2026-12-10_endless-war_scene-concepts.md)

| 用途 ID | 檔案 | 像素 | 版本 | 驗收狀態 | 備註 |
|---|---|---|---|---|---|
| `concept.city.keyart` | [concept01_city_v2.png](../source/pic/concept/endless_war_concept01_city_v2.png) | 2560x1440 | v2 | 規格檢查完成，待遊戲總監審核 | 原生 1672x941 放大 ×1.53（Lanczos 審稿尺寸） |
| `concept.city.kit` | [concept02_city-kit_v2.png](../source/pic/concept/endless_war_concept02_city-kit_v2.png) | 2560x1440 | v2 | 規格檢查完成，待遊戲總監審核 | 原生 1672x941 放大 ×1.53（Lanczos 審稿尺寸） |
| `concept.deepsea.keyart` | [concept03_deepsea_v2.png](../source/pic/concept/endless_war_concept03_deepsea_v2.png) | 2560x1440 | v2 | 規格檢查完成，待遊戲總監審核 | 原生 1672x941 放大 ×1.53（Lanczos 審稿尺寸） |
| `concept.deepsea.kit` | [concept04_deepsea-kit_v2.png](../source/pic/concept/endless_war_concept04_deepsea-kit_v2.png) | 2560x1440 | v2 | 規格檢查完成，待遊戲總監審核 | 原生 1672x941 放大 ×1.53（Lanczos 審稿尺寸） |
| `concept.storm.keyart` | [concept05_storm_v3.png](../source/pic/concept/endless_war_concept05_storm_v3.png) | 1672x941 | v3 | 規格檢查完成，待遊戲總監審核 | 實際 1672x941，需求 2560x1440（GPT 已註明） |
| `concept.storm.kit` | [concept06_storm-kit_v2.png](../source/pic/concept/endless_war_concept06_storm-kit_v2.png) | 2560x1440 | v2 | 規格檢查完成，待遊戲總監審核 | 原生 1672x941 放大 ×1.53（Lanczos 審稿尺寸） |
| `concept.earth.keyart` | [concept07_earth_v2.png](../source/pic/concept/endless_war_concept07_earth_v2.png) | 2560x1440 | v2 | 規格檢查完成，待遊戲總監審核 | 原生 1672x941 放大 ×1.53（Lanczos 審稿尺寸） |
| `concept.earth.kit` | [concept08_earth-kit_v2.png](../source/pic/concept/endless_war_concept08_earth-kit_v2.png) | 2560x1440 | v2 | 規格檢查完成，待遊戲總監審核 | 原生 1672x941 放大 ×1.53（Lanczos 審稿尺寸） |
| `concept.kunlun.day` | [concept09_kunlun-day_v2.png](../source/pic/concept/endless_war_concept09_kunlun-day_v2.png) | 2560x1440 | v2 | 規格檢查完成，待遊戲總監審核 | 原生 1672x941 放大 ×1.53（Lanczos 審稿尺寸） |
| `concept.kunlun.night` | [concept10_kunlun-night_v2.png](../source/pic/concept/endless_war_concept10_kunlun-night_v2.png) | 2560x1440 | v2 | 規格檢查完成，待遊戲總監審核 | 原生 1671x941 放大 ×1.53（Lanczos 審稿尺寸） |
| `concept.kunlun.kit` | [concept11_kunlun-kit_v2.png](../source/pic/concept/endless_war_concept11_kunlun-kit_v2.png) | 2560x1440 | v2 | 規格檢查完成，待遊戲總監審核 | 原生 1672x941 放大 ×1.53（Lanczos 審稿尺寸） |
| `concept.mirror-abyss.keyart` | [concept12_mirror-abyss_v2.png](../source/pic/concept/endless_war_concept12_mirror-abyss_v2.png) | 2560x1440 | v2 | 規格檢查完成，待遊戲總監審核 | 原生 1672x941 放大 ×1.53（Lanczos 審稿尺寸） |
| `concept.academy.keyart` | [concept13_academy_v2.png](../source/pic/concept/endless_war_concept13_academy_v2.png) | 1440x2560 | v2 | 規格檢查完成，待遊戲總監審核 | 原生 1024x1536 放大 ×1.67（Lanczos 審稿尺寸） |

### AR-034 專輯新曲封面 3 張

需求單：[2026-12-10_endless-war_new-covers.md](../../../docs/art-requests/2026-12-10_endless-war_new-covers.md)

| 用途 ID | 檔案 | 像素 | 版本 | 驗收狀態 | 備註 |
|---|---|---|---|---|---|
| `cover.bronze-bell` | [cover33_bronze-bell_v2.png](../source/pic/reference/endless_war_cover33_bronze-bell_v2.png) | 2048x2048 | v2 | 規格檢查完成，待遊戲總監審核 | 原生 1254x1254 放大 ×1.63（Lanczos 審稿尺寸） |
| `cover.dijiang` | [cover34_dijiang_v2.png](../source/pic/reference/endless_war_cover34_dijiang_v2.png) | 2048x2048 | v2 | 規格檢查完成，待遊戲總監審核 | 原生 1254x1254 放大 ×1.63（Lanczos 審稿尺寸） |
| `cover.nishen` | [cover35_nishen_v2.png](../source/pic/reference/endless_war_cover35_nishen_v2.png) | 2048x2048 | v2 | 規格檢查完成，待遊戲總監審核 | 原生 1254x1254 放大 ×1.63（Lanczos 審稿尺寸） |

### AR-035 山海精靈增補 16 種

需求單：[2026-12-10_endless-war_spirit-expansion.md](../../../docs/art-requests/2026-12-10_endless-war_spirit-expansion.md)

| 用途 ID | 檔案 | 像素 | 版本 | 驗收狀態 | 備註 |
|---|---|---|---|---|---|
| `spirit.bo` | [spirit11_bo.png](../source/pic/sheet/endless_war_spirit11_bo.png) | 1254x1254 | v1 | 規格檢查完成，待遊戲總監審核 | 掌上精靈；是否納入遊戲待使用者決定（VISUAL_DIRECTION） |
| `spirit.gudiao` | [spirit12_gudiao.png](../source/pic/sheet/endless_war_spirit12_gudiao.png) | 1254x1254 | v1 | 規格檢查完成，待遊戲總監審核 | 掌上精靈；是否納入遊戲待使用者決定（VISUAL_DIRECTION） |
| `spirit.mingshe` | [spirit13_mingshe.png](../source/pic/sheet/endless_war_spirit13_mingshe.png) | 1254x1254 | v1 | 規格檢查完成，待遊戲總監審核 | 掌上精靈；是否納入遊戲待使用者決定（VISUAL_DIRECTION） |
| `spirit.changyou` | [spirit14_changyou.png](../source/pic/sheet/endless_war_spirit14_changyou.png) | 1254x1254 | v1 | 規格檢查完成，待遊戲總監審核 | 掌上精靈；是否納入遊戲待使用者決定（VISUAL_DIRECTION） |
| `spirit.menghuai` | [spirit15_menghuai.png](../source/pic/sheet/endless_war_spirit15_menghuai.png) | 1254x1254 | v1 | 規格檢查完成，待遊戲總監審核 | 掌上精靈；是否納入遊戲待使用者決定（VISUAL_DIRECTION） |
| `spirit.huan` | [spirit16_huan.png](../source/pic/sheet/endless_war_spirit16_huan.png) | 1254x1254 | v1 | 規格檢查完成，待遊戲總監審核 | 掌上精靈；是否納入遊戲待使用者決定（VISUAL_DIRECTION） |
| `spirit.bashe` | [spirit17_bashe.png](../source/pic/sheet/endless_war_spirit17_bashe.png) | 1254x1254 | v1 | 規格檢查完成，待遊戲總監審核 | 掌上精靈；是否納入遊戲待使用者決定（VISUAL_DIRECTION） |
| `spirit.tiangou` | [spirit18_tiangou.png](../source/pic/sheet/endless_war_spirit18_tiangou.png) | 1254x1254 | v1 | 規格檢查完成，待遊戲總監審核 | 掌上精靈；是否納入遊戲待使用者決定（VISUAL_DIRECTION） |
| `spirit.lushu` | [spirit19_lushu.png](../source/pic/sheet/endless_war_spirit19_lushu.png) | 1254x1254 | v1 | 規格檢查完成，待遊戲總監審核 | 掌上精靈；是否納入遊戲待使用者決定（VISUAL_DIRECTION） |
| `spirit.fuzhu` | [spirit20_fuzhu.png](../source/pic/sheet/endless_war_spirit20_fuzhu.png) | 1254x1254 | v1 | 規格檢查完成，待遊戲總監審核 | 掌上精靈；是否納入遊戲待使用者決定（VISUAL_DIRECTION） |
| `spirit.jingwei` | [spirit21_jingwei.png](../source/pic/sheet/endless_war_spirit21_jingwei.png) | 1254x1254 | v1 | 規格檢查完成，待遊戲總監審核 | 掌上精靈；是否納入遊戲待使用者決定（VISUAL_DIRECTION） |
| `spirit.ershu` | [spirit22_ershu.png](../source/pic/sheet/endless_war_spirit22_ershu.png) | 1254x1254 | v1 | 規格檢查完成，待遊戲總監審核 | 掌上精靈；是否納入遊戲待使用者決定（VISUAL_DIRECTION） |
| `spirit.chenghuang` | [spirit23_chenghuang.png](../source/pic/sheet/endless_war_spirit23_chenghuang.png) | 1254x1254 | v1 | 規格檢查完成，待遊戲總監審核 | 掌上精靈；是否納入遊戲待使用者決定（VISUAL_DIRECTION） |
| `spirit.dangkang` | [spirit24_dangkang.png](../source/pic/sheet/endless_war_spirit24_dangkang.png) | 1254x1254 | v1 | 規格檢查完成，待遊戲總監審核 | 掌上精靈；是否納入遊戲待使用者決定（VISUAL_DIRECTION） |
| `spirit.lu` | [spirit25_lu.png](../source/pic/sheet/endless_war_spirit25_lu.png) | 1254x1254 | v1 | 規格檢查完成，待遊戲總監審核 | 掌上精靈；是否納入遊戲待使用者決定（VISUAL_DIRECTION） |
| `spirit.luanniao` | [spirit26_luanniao.png](../source/pic/sheet/endless_war_spirit26_luanniao.png) | 1254x1254 | v1 | 規格檢查完成，待遊戲總監審核 | 掌上精靈；是否納入遊戲待使用者決定（VISUAL_DIRECTION） |

### AR-037 遊戲介面

需求單：[2026-12-10_endless-war_interface.md](../../../docs/art-requests/2026-12-10_endless-war_interface.md)

| 用途 ID | 檔案 | 像素 | 版本 | 驗收狀態 | 備註 |
|---|---|---|---|---|---|
| `ui.dispatch` | [ui01_dispatch.png](../source/pic/ui/endless_war_ui01_dispatch.png) | 780x1688 | v1 | 規格檢查完成，待遊戲總監審核 | 原型實機畫面截圖（390×844 @2x）；交付紀錄沒有 SHA-256 |
| `ui.hud.portrait` | [ui02_hud-portrait.png](../source/pic/ui/endless_war_ui02_hud-portrait.png) | 780x1688 | v1 | 規格檢查完成，待遊戲總監審核 | 原型實機畫面截圖（390×844 @2x）；交付紀錄沒有 SHA-256 |
| `ui.hud.landscape` | [ui03_hud-landscape.png](../source/pic/ui/endless_war_ui03_hud-landscape.png) | 1688x780 | v1 | 規格檢查完成，待遊戲總監審核 | 原型實機畫面截圖（390×844 @2x）；交付紀錄沒有 SHA-256 |
| `ui.controls` | [ui05_controls.png](../source/pic/ui/endless_war_ui05_controls.png) | 780x1688 | v1 | 規格檢查完成，待遊戲總監審核 | 原型實機畫面截圖（390×844 @2x）；交付紀錄沒有 SHA-256 |

### AR-038 載入畫面

需求單：[2026-12-10_endless-war_loading.md](../../../docs/art-requests/2026-12-10_endless-war_loading.md)

| 用途 ID | 檔案 | 像素 | 版本 | 驗收狀態 | 備註 |
|---|---|---|---|---|---|
| `brand.loading.keyart` | [loading01_weiyan.png](../source/pic/branding/endless_war_loading01_weiyan.png) | 941x1672 | v1 | 規格檢查完成，待遊戲總監審核 | 交付紀錄沒有 SHA-256 |
| `ui.loading` | [ui04_loading.png](../source/pic/ui/endless_war_ui04_loading.png) | 780x1688 | v1 | 規格檢查完成，待遊戲總監審核 | 原型實機畫面截圖（390×844 @2x）；交付紀錄沒有 SHA-256 |

### NONE 無需求單的交付



| 用途 ID | 檔案 | 像素 | 版本 | 驗收狀態 | 備註 |
|---|---|---|---|---|---|
| `book.visual-book-cover` | [editorial01_visual-book-cover.png](../source/pic/concept/endless_war_editorial01_visual-book-cover.png) | 1487x1058 | v1 另附 | 規格檢查完成，待遊戲總監審核 | 設定冊封面，無需求單 |

## 已取代與備選（保留歷史，不送審）

| 需求單 | 狀態 | 檔案 |
|---|---|---|
| AR-030 | 已取代 | `style01_main-menu.png`、`style02_combat.png`、`style03_boss-xiangliu.png` |
| AR-030 | 備選 | `logo01_application.png`、`logo01_emblem.png`、`logo01_emblem.svg`、`logo01_en.png`、`logo01_en.svg`、`logo01_ja.png`、`logo01_ja.svg`、`logo01_mono.png`、`logo01_mono.svg`、`logo01_primary.png`、`logo01_primary.svg`、`logo05_application.png`、`logo05_primary.png` |
| AR-031 | 已取代 | `sheet01_weiyan.png`、`sheet02_shenting.png`、`sheet03_baizhi.png`、`sheet04_yueli.png`、`sheet05_hailan.png`、`sheet06_shipo.png`、`sheet07_weiyan-final.png`、`sheet08_baichong.png`、`sheet09_yanlie.png`、`sheet10_sijing.png` |
| AR-032 | 已取代 | `sheet11_zhuyan.png`、`sheet12_xiangliu.png`、`sheet13_kui.png`、`sheet14_paoxiao.png`、`sheet15_zhulong.png`、`sheet16_cangjingzhe.png`、`sheet17_ancient-gods.png`、`sheet18_minor-enemies.png` |
| AR-033 | 已取代 | `concept01_city.png`、`concept02_city-kit.png`、`concept03_deepsea.png`、`concept04_deepsea-kit.png`、`concept05_storm_v2.png`、`concept05_storm.png`、`concept06_storm-kit.png`、`concept07_earth.png`、`concept08_earth-kit.png`、`concept09_kunlun-day.png`、`concept10_kunlun-night.png`、`concept11_kunlun-kit.png`、`concept12_mirror-abyss.png`、`concept13_academy.png` |
| AR-034 | 已取代 | `cover33_bronze-bell.png`、`cover34_dijiang.png`、`cover35_nishen.png` |

已取代的 V1 也有放大問題：AR-030／033／034 為 Lanczos ×1.15～×1.63，AR-031／032 為 1536×1024 組成 3000×2000。

## 原檔封存（ZIP）

| 需求單 | 檔案 | 檔數 | 大小 |
|---|---|---:|---:|
| AR-030 | [logo01_originals.zip](../source/pic/branding/endless_war_logo01_originals.zip) | 5 | 5.7 MB |
| AR-033 | [ar033_scenes_native.zip](../source/pic/concept/endless_war_ar033_scenes_native.zip) | 14 | 34.7 MB |
| AR-033 | [ar033_v2_native.zip](../source/pic/concept/endless_war_ar033_v2_native.zip) | 14 | 32.2 MB |
| AR-031 | [storyboard01_v2_frames.zip](../source/pic/concept/endless_war_storyboard01_v2_frames.zip) | 7 | 11.5 MB |
| AR-034 | [ar034_covers_native.zip](../source/pic/reference/endless_war_ar034_covers_native.zip) | 4 | 8.5 MB |
| AR-034 | [ar034_v2_native.zip](../source/pic/reference/endless_war_ar034_v2_native.zip) | 4 | 8.1 MB |
| AR-031 | [ar031_characters_native.zip](../source/pic/sheet/endless_war_ar031_characters_native.zip) | 31 | 67.3 MB |
| AR-031 | [ar031_v2_art-01-05.zip](../source/pic/sheet/endless_war_ar031_v2_art-01-05.zip) | 20 | 34.2 MB |
| AR-031 | [ar031_v2_art-06-10.zip](../source/pic/sheet/endless_war_ar031_v2_art-06-10.zip) | 21 | 40.8 MB |
| AR-031 | [ar031_v2_layout.zip](../source/pic/sheet/endless_war_ar031_v2_layout.zip) | 12 | 1.3 MB |
| AR-032 | [ar032_beasts_native.zip](../source/pic/sheet/endless_war_ar032_beasts_native.zip) | 25 | 61.3 MB |
| AR-032 | [ar032_v2_art-11-14.zip](../source/pic/sheet/endless_war_ar032_v2_art-11-14.zip) | 13 | 32.2 MB |
| AR-032 | [ar032_v2_art-15-18.zip](../source/pic/sheet/endless_war_ar032_v2_art-15-18.zip) | 13 | 25.8 MB |
| AR-031 | [cast_layout.zip](../source/pic/sheet/endless_war_cast_layout.zip) | 13 | 1.1 MB |
| AR-031 | [cast_v2_native.zip](../source/pic/sheet/endless_war_cast_v2_native.zip) | 17 | 28.9 MB |
| AR-030 | [ar030_style_native.zip](../source/pic/style/endless_war_ar030_style_native.zip) | 4 | 7.6 MB |
| AR-030 | [ar030_v2_native.zip](../source/pic/style/endless_war_ar030_v2_native.zip) | 4 | 7.7 MB |

## 既有參考（`source/pic/reference/`，不進遊戲）

| 用途 ID | 檔案 | 像素 | 來源與限制 |
|---|---|---|---|
| `ref.cover.02`～`ref.cover.32` | cover02～cover30、cover32（30 張；01 與 02 同圖只存 02） | 1024x1024 | 使用者專輯封面原檔，美術主要參考；逐張曲目見 [album-covers.md](../source/pic/reference/album-covers.md) |
| `ref.doc.` | [album-covers.md](../source/pic/reference/album-covers.md) | — |  |
| `ref.cover.contact-sheet` | [cover00_contact-sheet.jpg](../source/pic/reference/endless_war_cover00_contact-sheet.jpg) | 2400x1336 | 封面一覽 |
| `ref.game.hades.combat-camera` | [reference01_hades_combat-camera.jpg](../source/pic/reference/endless_war_reference01_hades_combat-camera.jpg) | 1600x900 | Steam 官方截圖，只作內部參考，不得進遊戲或描圖 |
| `ref.game.hades.boss-arena` | [reference02_hades_boss-arena.jpg](../source/pic/reference/endless_war_reference02_hades_boss-arena.jpg) | 1600x900 | Steam 官方截圖，只作內部參考，不得進遊戲或描圖 |
| `ref.game.zzz.squad-switch-combat` | [reference03_zzz_squad-switch-combat.jpg](../source/pic/reference/endless_war_reference03_zzz_squad-switch-combat.jpg) | 1600x900 | Steam 官方截圖，只作內部參考，不得進遊戲或描圖 |
| `ref.game.children-of-morta.room-objective` | [reference04_children-of-morta_room-objective.jpg](../source/pic/reference/endless_war_reference04_children-of-morta_room-objective.jpg) | 1600x900 | Steam 官方截圖，只作內部參考，不得進遊戲或描圖 |
| `ref.game.ravenswatch.boss-telegraph` | [reference05_ravenswatch_boss-telegraph.jpg](../source/pic/reference/endless_war_reference05_ravenswatch_boss-telegraph.jpg) | 1600x900 | Steam 官方截圖，只作內部參考，不得進遊戲或描圖 |
| `ref.game.zzz.anime-city-character` | [reference06_zzz_anime-city-character.jpg](../source/pic/reference/endless_war_reference06_zzz_anime-city-character.jpg) | 1600x900 | Steam 官方截圖，只作內部參考，不得進遊戲或描圖 |
| `ref.game.nier-automata.ruined-city` | [reference07_nier-automata_ruined-city.jpg](../source/pic/reference/endless_war_reference07_nier-automata_ruined-city.jpg) | 1600x900 | Steam 官方截圖，只作內部參考，不得進遊戲或描圖 |
| `ref.game.black-myth-wukong.giant-beast` | [reference08_black-myth-wukong_giant-beast.jpg](../source/pic/reference/endless_war_reference08_black-myth-wukong_giant-beast.jpg) | 1600x900 | Steam 官方截圖，只作內部參考，不得進遊戲或描圖 |
| `ref.greybox.combat-room` | [reference09_greybox_combat-room.jpg](../source/pic/reference/endless_war_reference09_greybox_combat-room.jpg) | 1600x739 | 本專案灰模截圖，可疊畫（非 16:9） |
| `ref.greybox.team-ult` | [reference10_greybox_team-ult.jpg](../source/pic/reference/endless_war_reference10_greybox_team-ult.jpg) | 1600x739 | 本專案灰模截圖，可疊畫（非 16:9） |
| `ref.greybox.boss-room` | [reference11_greybox_boss-room.jpg](../source/pic/reference/endless_war_reference11_greybox_boss-room.jpg) | 1600x739 | 本專案灰模截圖，可疊畫（非 16:9） |
| `ref.greybox.portrait-combat-room` | [reference12_greybox_portrait_combat-room.jpg](../source/pic/reference/endless_war_reference12_greybox_portrait_combat-room.jpg) | 1080x1920 | 本專案灰模截圖，可疊畫 |
| `ref.greybox.portrait-team-ult` | [reference13_greybox_portrait_team-ult.jpg](../source/pic/reference/endless_war_reference13_greybox_portrait_team-ult.jpg) | 1080x1920 | 本專案灰模截圖，可疊畫 |
| `ref.greybox.portrait-boss-room` | [reference14_greybox_portrait_boss-room.jpg](../source/pic/reference/endless_war_reference14_greybox_portrait_boss-room.jpg) | 1080x1920 | 本專案灰模截圖，可疊畫 |
| `ref.doc.ard` | [reference-board.md](../source/pic/reference/reference-board.md) | — |  |

## 保留區（之後的需求單）

| 需求單 | 預定內容 | 用途 ID 前綴 | 收件檢查 |
|---|---|---|---|
| AR-036 | ⑥ Tripo 巨獸、首領、敵人模型與動作 | `model.beast. / model.enemy.` | validate-glb.mjs |
| AR-039 | ⑧ 特效貼圖與參考 | `fx.` | check-delivery.mjs |
| AR-040 | ⑨ 過場分鏡與劇情插畫 | `cine.` | check-delivery.mjs |
| AR-041 | ⑪ 音效（使用者 ComfyUI） | `sfx. / voice.` | 音訊部量測 |
| AR-042~AR-052 | ⑤ 1-1～5-2、6-1 關卡母圖＋Tripo 場景（副本規劃通過後才開） | `map.<關卡>. / stage.<關卡>.` | check-delivery.mjs + validate-glb.mjs |
| (待分配) | ⑥ Tripo 可玩角色模型（PLAN 原訂 AR-035，該號已被精靈增補使用） | `model.char.` | validate-glb.mjs |

新需求單交付後：把逐張清單加進 inventory（request、要求尺寸、alpha），跑收件檢查，再更新本頁。
