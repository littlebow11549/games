# brave_guy 素材索引

- AR-029 前景深度圖依各關底圖的物件輪廓產生。[尺寸、SHA256 與取樣座標](brave_guy_foreground_masks.json)

- AR-028 關卡過場共有 36 張三格原稿與 1 張透明反應圖集。112 幅遊戲圖片的原稿、裁切範圍與雜湊見[過場素材清冊](brave_guy_ar028_cinema_frames.json)。

- AR-027 現役 16 關手繪場景。15 關的新原圖、像素尺寸、來源與遊戲檔案 SHA256 見[分區素材清冊](brave_guy_ar027_production_tiles.json)，1-1 沿用 AR-025 的 NW、NE、SW、SE 四張。

原始圖像、音訊與影片內容未修改。角色採用使用者指定的 `charactor` 拼法；同角色共用編號，視角、表情、版本以用途後綴區別。

## 分類位置

- `source/pic/sheet/`：角色設定集；`unified/` 為遊戲現役裁切圖集。
- `source/pic/expressions/`：獨立表情特輯（勇氣超人）。
- `source/pic/icons/`、`ui/`、`titles/`：技能按鈕、介面與藝術文字。
- `runtime/`：程式實際載入的交付檔。
- `_alternate/`：尚未使用的備選素材。
- `records/`：交付、提示詞、檢查、來源和新舊檔名對照。

下方三份舊表沿用首輪盤點的 230 個現役檔、201 份母檔／參考與 106 個備選檔。後續批次的分類、雜湊與引用位置請查[機器可讀索引](brave_guy_asset-inventory.json)。

### 2026-12-04 正式戰鬥場景

16 關共用[分關場景包與貼圖](../runtime/stage-art/mesh-batch/)。每個 `.stagebin` 包含該關的基礎碰撞圖、網格與材質設定，依關卡載入。[載入器](../../js/stage-art/mesh-batch.js) 對應關卡與貼圖，[擴區配置](../../js/stage-art/expansion.js) 定義 40 個新增區域。[接入與驗證紀錄](../../../docs/handoffs/2026-12-03-brave-guy-scene-upgrade.md#production-20261204)

16 個場景包和 31 張貼圖已逐檔登錄。19 件來源檔包含 15 個早期高精度網格、村落的碰撞與模型 JSON，以及兩張早期材質。各檔原名、關聯版本、取用方式與 SHA-256 見[場景來源對照](brave_guy_record58_campaign_mesh_sources.json)。

### 2026-12-04 勇氣推掌與主角普攻

學生與上班族共用[推掌按鈕](../runtime/lossless/pic/icons/brave_guy_skill04_勇氣推掌_classic2d.webp)和[繁中、英文、日文招式字卡](../runtime/lossless/pic/titles/brave_guy_dialogue04_勇氣推掌_三語.webp)。掌心向量在 `source/pic/icons/`，原始生成字稿與組版 SVG 在 `source/pic/titles/`。字卡格位、製作工具、共用底圖與還原方式見[推掌來源對照](brave_guy_record59_courage_palm_sources.json)。

學生、上班族、變身主角的左右拳沿用現役 GLB，六段動作的校準參數與骨架取樣在[主角普攻模組](../../js/protagonist-punch.js)。[功能與驗證紀錄](../../../docs/handoffs/2026-12-04-brave-guy-courage-palm.md)

[新舊檔名對照](./brave_guy_asset-renames.json) · [機器可讀索引](./brave_guy_asset-inventory.json)

**惡夢超人獨立表情特輯：尚未找到原檔。** 已有定案設定集內的六個表情，兩者明確區分。技能圖集重繪須等本次歸檔驗證完成。

## 現役載入

| 檔案 | 大小 |
|---|---:|
| [brave_guy_font01_huninn-subset.woff2](../fonts/brave_guy_font01_huninn-subset.woff2) | 376,668 B |
| [brave_guy_font02_notosansjp-subset.woff2](../fonts/brave_guy_font02_notosansjp-subset.woff2) | 658,636 B |
| [brave_guy_font03_notosanstc-black-subset.woff2](../fonts/brave_guy_font03_notosanstc-black-subset.woff2) | 330,196 B |
| [brave_guy_branding05_icon_01_logo.webp](../runtime/lossless/pic/branding/brave_guy_branding05_icon_01_logo.webp) | 1,407,970 B |
| [brave_guy_branding10_logo_ja.webp](../runtime/lossless/pic/branding/brave_guy_branding10_logo_ja.webp) | 1,118,748 B |
| [brave_guy_branding11_menu_keyart_01.webp](../runtime/lossless/pic/branding/brave_guy_branding11_menu_keyart_01.webp) | 1,656,730 B |
| [brave_guy_branding12_menu_keyart_portrait_01.webp](../runtime/lossless/pic/branding/brave_guy_branding12_menu_keyart_portrait_01.webp) | 1,582,824 B |
| [brave_guy_cinematic01_awakening_armor_a.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic01_awakening_armor_a.webp) | 435,814 B |
| [brave_guy_cinematic02_awakening_armor_b.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic02_awakening_armor_b.webp) | 463,170 B |
| [brave_guy_cinematic03_boss_baguashe_storyboard.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic03_boss_baguashe_storyboard.webp) | 329,834 B |
| [brave_guy_cinematic04_boss_ganqiaoFull_storyboard.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic04_boss_ganqiaoFull_storyboard.webp) | 490,186 B |
| [brave_guy_cinematic05_boss_guan_storyboard.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic05_boss_guan_storyboard.webp) | 441,472 B |
| [brave_guy_cinematic06_boss_hell_storyboard.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic06_boss_hell_storyboard.webp) | 524,528 B |
| [brave_guy_cinematic07_boss_incubus_storyboard.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic07_boss_incubus_storyboard.webp) | 306,266 B |
| [brave_guy_cinematic08_boss_jiamangKing_storyboard.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic08_boss_jiamangKing_storyboard.webp) | 310,110 B |
| [brave_guy_cinematic09_boss_kabanKing_storyboard.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic09_boss_kabanKing_storyboard.webp) | 374,658 B |
| [brave_guy_cinematic10_boss_lanMgr_storyboard.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic10_boss_lanMgr_storyboard.webp) | 387,068 B |
| [brave_guy_cinematic11_boss_lan_storyboard.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic11_boss_lan_storyboard.webp) | 416,766 B |
| [brave_guy_cinematic12_boss_midKing_storyboard.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic12_boss_midKing_storyboard.webp) | 469,562 B |
| [brave_guy_cinematic13_boss_nightmare_storyboard.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic13_boss_nightmare_storyboard.webp) | 454,348 B |
| [brave_guy_cinematic14_boss_qianBiz_storyboard.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic14_boss_qianBiz_storyboard.webp) | 434,146 B |
| [brave_guy_cinematic15_boss_qian_storyboard.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic15_boss_qian_storyboard.webp) | 526,274 B |
| [brave_guy_cinematic16_boss_xinji_storyboard.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic16_boss_xinji_storyboard.webp) | 294,036 B |
| [brave_guy_cinematic17_defeat_retry.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic17_defeat_retry.webp) | 327,228 B |
| [brave_guy_cinematic18_defeat_storyboard.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic18_defeat_storyboard.webp) | 323,538 B |
| [brave_guy_cinematic19_ending_applause.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic19_ending_applause.webp) | 487,430 B |
| [brave_guy_cinematic20_ending_applause_final.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic20_ending_applause_final.webp) | 524,778 B |
| [brave_guy_cinematic21_folaidi_corridor.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic21_folaidi_corridor.webp) | 235,688 B |
| [brave_guy_cinematic22_folaidi_eyes.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic22_folaidi_eyes.webp) | 181,186 B |
| [brave_guy_cinematic23_folaidi_reveal.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic23_folaidi_reveal.webp) | 291,718 B |
| [brave_guy_cinematic24_incubus_firststrike.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic24_incubus_firststrike.webp) | 511,464 B |
| [brave_guy_cinematic38_victory_baguashe.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic38_victory_baguashe.webp) | 483,086 B |
| [brave_guy_cinematic39_victory_folaidiKing.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic39_victory_folaidiKing.webp) | 554,866 B |
| [brave_guy_cinematic40_victory_ganqiaoFull.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic40_victory_ganqiaoFull.webp) | 588,972 B |
| [brave_guy_cinematic41_victory_guan.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic41_victory_guan.webp) | 580,224 B |
| [brave_guy_cinematic42_victory_hell.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic42_victory_hell.webp) | 590,108 B |
| [brave_guy_cinematic43_victory_incubus.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic43_victory_incubus.webp) | 586,418 B |
| [brave_guy_cinematic44_victory_jiamangKing.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic44_victory_jiamangKing.webp) | 350,868 B |
| [brave_guy_cinematic45_victory_kabanKing.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic45_victory_kabanKing.webp) | 551,360 B |
| [brave_guy_cinematic46_victory_lan.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic46_victory_lan.webp) | 557,208 B |
| [brave_guy_cinematic47_victory_lanMgr.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic47_victory_lanMgr.webp) | 482,886 B |
| [brave_guy_cinematic48_victory_midKing.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic48_victory_midKing.webp) | 590,976 B |
| [brave_guy_cinematic49_victory_nightmare.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic49_victory_nightmare.webp) | 580,582 B |
| [brave_guy_cinematic50_victory_qian.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic50_victory_qian.webp) | 649,840 B |
| [brave_guy_cinematic51_victory_qianBiz.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic51_victory_qianBiz.webp) | 416,062 B |
| [brave_guy_cinematic52_victory_xinji.webp](../runtime/lossless/pic/cinematics/brave_guy_cinematic52_victory_xinji.webp) | 469,644 B |
| [brave_guy_charactor02_小天使_正面.webp](../runtime/lossless/pic/concept/brave_guy_charactor02_小天使_正面.webp) | 794,268 B |
| [brave_guy_charactor03_小幹譙_正面.webp](../runtime/lossless/pic/concept/brave_guy_charactor03_小幹譙_正面.webp) | 829,628 B |
| [brave_guy_ui24_小天使五點結界.webp](../runtime/lossless/pic/icons/brave_guy_ui24_小天使五點結界.webp) | 1,869,910 B |
| [brave_guy_ui29_普攻按鈕圖集.webp](../runtime/lossless/pic/icons/brave_guy_ui29_普攻按鈕圖集.webp) | 697,840 B |
| [brave_guy_ui36_閃避變身按鈕圖集.webp](../runtime/lossless/pic/icons/brave_guy_ui36_閃避變身按鈕圖集.webp) | 1,036,274 B |
| [brave_guy_ui19_勇氣寶石.webp](../runtime/lossless/pic/icons/brave_guy_ui19_勇氣寶石.webp) | 986,416 B |
| [brave_guy_ui18_功能按鈕圖集.webp](../runtime/lossless/pic/icons/brave_guy_ui18_功能按鈕圖集.webp) | 1,084,464 B |
| [brave_guy_ui32_語系地球.webp](../runtime/lossless/pic/icons/brave_guy_ui32_語系地球.webp) | 682,216 B |
| [brave_guy_ui35_鎖定治療圖集.webp](../runtime/lossless/pic/icons/brave_guy_ui35_鎖定治療圖集.webp) | 975,476 B |
| [brave_guy_ui20_勇氣超人技能圖集.webp](../runtime/lossless/pic/icons/brave_guy_ui20_勇氣超人技能圖集.webp) | 1,305,234 B |
| [brave_guy_charactor02_小天使_現役裁切圖集.webp](../runtime/lossless/pic/sheet/unified/brave_guy_charactor02_小天使_現役裁切圖集.webp) | 1,443,474 B |
| [brave_guy_charactor20_八卦蛇_現役裁切圖集.webp](../runtime/lossless/pic/sheet/unified/brave_guy_charactor20_八卦蛇_現役裁切圖集.webp) | 1,467,126 B |
| [brave_guy_charactor04_勇氣超人_現役裁切圖集.webp](../runtime/lossless/pic/sheet/unified/brave_guy_charactor04_勇氣超人_現役裁切圖集.webp) | 1,423,256 B |
| [brave_guy_charactor03_小幹譙_現役裁切圖集.webp](../runtime/lossless/pic/sheet/unified/brave_guy_charactor03_小幹譙_現役裁切圖集.webp) | 1,456,772 B |
| [brave_guy_charactor25_冠老闆_現役裁切圖集.webp](../runtime/lossless/pic/sheet/unified/brave_guy_charactor25_冠老闆_現役裁切圖集.webp) | 1,358,926 B |
| [brave_guy_charactor14_地獄超人_現役裁切圖集.webp](../runtime/lossless/pic/sheet/unified/brave_guy_charactor14_地獄超人_現役裁切圖集.webp) | 1,591,724 B |
| [brave_guy_charactor26_夢魘超人_現役裁切圖集.webp](../runtime/lossless/pic/sheet/unified/brave_guy_charactor26_夢魘超人_現役裁切圖集.webp) | 1,365,544 B |
| [brave_guy_charactor05_佛賴弟_現役裁切圖集.webp](../runtime/lossless/pic/sheet/unified/brave_guy_charactor05_佛賴弟_現役裁切圖集.webp) | 1,269,524 B |
| [brave_guy_charactor10_藍教頭_現役裁切圖集.webp](../runtime/lossless/pic/sheet/unified/brave_guy_charactor10_藍教頭_現役裁切圖集.webp) | 1,434,852 B |
| [brave_guy_charactor11_惡夢超人_現役裁切圖集.webp](../runtime/lossless/pic/sheet/unified/brave_guy_charactor11_惡夢超人_現役裁切圖集.webp) | 1,376,516 B |
| [brave_guy_charactor09_錢大姐_現役裁切圖集.webp](../runtime/lossless/pic/sheet/unified/brave_guy_charactor09_錢大姐_現役裁切圖集.webp) | 1,447,854 B |
| [brave_guy_charactor01_主角學生_現役裁切圖集.webp](../runtime/lossless/pic/sheet/unified/brave_guy_charactor01_主角學生_現役裁切圖集.webp) | 1,280,508 B |
| [brave_guy_charactor15_主角上班族_現役裁切圖集.webp](../runtime/lossless/pic/sheet/unified/brave_guy_charactor15_主角上班族_現役裁切圖集.webp) | 1,375,542 B |
| [brave_guy_charactor19_新雞_現役裁切圖集.webp](../runtime/lossless/pic/sheet/unified/brave_guy_charactor19_新雞_現役裁切圖集.webp) | 1,416,948 B |
| [brave_guy_ui01_system_combat_en.webp](../runtime/lossless/pic/titles/brave_guy_ui01_system_combat_en.webp) | 466,452 B |
| [brave_guy_ui02_system_combat_ja.webp](../runtime/lossless/pic/titles/brave_guy_ui02_system_combat_ja.webp) | 460,612 B |
| [brave_guy_ui03_system_combat_zh.webp](../runtime/lossless/pic/titles/brave_guy_ui03_system_combat_zh.webp) | 457,236 B |
| [brave_guy_ui04_system_labels_en.webp](../runtime/lossless/pic/titles/brave_guy_ui04_system_labels_en.webp) | 432,342 B |
| [brave_guy_ui05_system_labels_ja.webp](../runtime/lossless/pic/titles/brave_guy_ui05_system_labels_ja.webp) | 382,372 B |
| [brave_guy_ui06_system_labels_zh.webp](../runtime/lossless/pic/titles/brave_guy_ui06_system_labels_zh.webp) | 392,712 B |
| [brave_guy_ui07_system_outcomes_en.webp](../runtime/lossless/pic/titles/brave_guy_ui07_system_outcomes_en.webp) | 418,812 B |
| [brave_guy_ui08_system_outcomes_ja.webp](../runtime/lossless/pic/titles/brave_guy_ui08_system_outcomes_ja.webp) | 386,574 B |
| [brave_guy_ui09_system_outcomes_zh.webp](../runtime/lossless/pic/titles/brave_guy_ui09_system_outcomes_zh.webp) | 325,284 B |
| [brave_guy_cinematic25_tf_bg_stars.webp](../runtime/lossless/pic/transform/brave_guy_cinematic25_tf_bg_stars.webp) | 205,572 B |
| [brave_guy_cinematic26_tf_glove.webp](../runtime/lossless/pic/transform/brave_guy_cinematic26_tf_glove.webp) | 213,714 B |
| [brave_guy_cinematic27_tf_hair.webp](../runtime/lossless/pic/transform/brave_guy_cinematic27_tf_hair.webp) | 242,340 B |
| [brave_guy_cinematic28_tf_jacket.webp](../runtime/lossless/pic/transform/brave_guy_cinematic28_tf_jacket.webp) | 223,138 B |
| [brave_guy_cinematic29_tf_knee.webp](../runtime/lossless/pic/transform/brave_guy_cinematic29_tf_knee.webp) | 193,174 B |
| [brave_guy_cinematic30_tf_pose.webp](../runtime/lossless/pic/transform/brave_guy_cinematic30_tf_pose.webp) | 307,334 B |
| [brave_guy_cinematic31_tf_scarf.webp](../runtime/lossless/pic/transform/brave_guy_cinematic31_tf_scarf.webp) | 272,786 B |
| [brave_guy_cinematic32_tf_sign.webp](../runtime/lossless/pic/transform/brave_guy_cinematic32_tf_sign.webp) | 1,101,554 B |
| [brave_guy_cinematic33_tf_silhouette.webp](../runtime/lossless/pic/transform/brave_guy_cinematic33_tf_silhouette.webp) | 411,290 B |
| [brave_guy_cinematic34_tf_waiting_1.webp](../runtime/lossless/pic/transform/brave_guy_cinematic34_tf_waiting_1.webp) | 258,148 B |
| [brave_guy_cinematic35_tf_waiting_2.webp](../runtime/lossless/pic/transform/brave_guy_cinematic35_tf_waiting_2.webp) | 286,156 B |
| [brave_guy_cinematic36_tf_waiting_3.webp](../runtime/lossless/pic/transform/brave_guy_cinematic36_tf_waiting_3.webp) | 271,164 B |
| [brave_guy_cinematic37_tf_waiting_4.webp](../runtime/lossless/pic/transform/brave_guy_cinematic37_tf_waiting_4.webp) | 261,046 B |
| [brave_guy_ui34_輔助狀態圖集.webp](../runtime/lossless/pic/ui/brave_guy_ui34_輔助狀態圖集.webp) | 752,056 B |
| [brave_guy_ui33_賓果卡.webp](../runtime/lossless/pic/ui/brave_guy_ui33_賓果卡.webp) | 608,530 B |
| [brave_guy_ui27_文字按鈕圖集.webp](../runtime/lossless/pic/ui/brave_guy_ui27_文字按鈕圖集.webp) | 555,754 B |
| [brave_guy_ui22_對話框圖集.webp](../runtime/lossless/pic/ui/brave_guy_ui22_對話框圖集.webp) | 777,204 B |
| [brave_guy_ui28_方向控制圖集.webp](../runtime/lossless/pic/ui/brave_guy_ui28_方向控制圖集.webp) | 845,578 B |
| [brave_guy_ui37_難度選擇圖集.webp](../runtime/lossless/pic/ui/brave_guy_ui37_難度選擇圖集.webp) | 1,397,988 B |
| [brave_guy_ui30_罪惡感爆裂圖集.webp](../runtime/lossless/pic/ui/brave_guy_ui30_罪惡感爆裂圖集.webp) | 826,480 B |
| [brave_guy_ui31_血量與能量圖集.webp](../runtime/lossless/pic/ui/brave_guy_ui31_血量與能量圖集.webp) | 864,460 B |
| [brave_guy_ui23_小地圖圖集.webp](../runtime/lossless/pic/ui/brave_guy_ui23_小地圖圖集.webp) | 909,190 B |
| [brave_guy_ui26_彈出面板.webp](../runtime/lossless/pic/ui/brave_guy_ui26_彈出面板.webp) | 876,734 B |
| [brave_guy_ui17_介面面板圖集.webp](../runtime/lossless/pic/ui/brave_guy_ui17_介面面板圖集.webp) | 736,692 B |
| [brave_guy_ui38_面板標題底板.webp](../runtime/lossless/pic/ui/brave_guy_ui38_面板標題底板.webp) | 454,936 B |
| [brave_guy_ui16_主角頭像.webp](../runtime/lossless/pic/ui/brave_guy_ui16_主角頭像.webp) | 623,038 B |
| [brave_guy_branding01_banner_01.webp](../runtime/pic/branding/brave_guy_branding01_banner_01.webp) | 672,078 B |
| [brave_guy_branding03_favicon.webp](../runtime/pic/branding/brave_guy_branding03_favicon.webp) | 98,544 B |
| [brave_guy_branding04_icon_01.webp](../runtime/pic/branding/brave_guy_branding04_icon_01.webp) | 316,466 B |
| [brave_guy_branding08_logo_01.webp](../runtime/pic/branding/brave_guy_branding08_logo_01.webp) | 295,292 B |
| [brave_guy_ui21_勇氣超人頭像.webp](../runtime/pic/ui/brave_guy_ui21_勇氣超人頭像.webp) | 52,936 B |
| [brave_guy_ui16_主角頭像.webp](../runtime/pic/ui/brave_guy_ui16_主角頭像.webp) | 43,030 B |
| [brave_guy_bgm01_battle.ogg](../source/music/brave_guy_bgm01_battle.ogg) | 578,069 B |
| [brave_guy_bgm02_boss.ogg](../source/music/brave_guy_bgm02_boss.ogg) | 651,865 B |
| [brave_guy_bgm03_boss_duo.ogg](../source/music/brave_guy_bgm03_boss_duo.ogg) | 1,415,239 B |
| [brave_guy_bgm04_boss_folaidiKing.ogg](../source/music/brave_guy_bgm04_boss_folaidiKing.ogg) | 1,603,420 B |
| [brave_guy_bgm05_boss_ganqiaoFull.ogg](../source/music/brave_guy_bgm05_boss_ganqiaoFull.ogg) | 1,965,871 B |
| [brave_guy_bgm06_boss_guan.ogg](../source/music/brave_guy_bgm06_boss_guan.ogg) | 1,718,339 B |
| [brave_guy_bgm07_boss_jiamangKing.ogg](../source/music/brave_guy_bgm07_boss_jiamangKing.ogg) | 1,884,301 B |
| [brave_guy_bgm08_boss_kabanKing.ogg](../source/music/brave_guy_bgm08_boss_kabanKing.ogg) | 1,621,227 B |
| [brave_guy_bgm09_boss_lan.ogg](../source/music/brave_guy_bgm09_boss_lan.ogg) | 1,623,407 B |
| [brave_guy_bgm10_boss_lanMgr.ogg](../source/music/brave_guy_bgm10_boss_lanMgr.ogg) | 2,067,909 B |
| [brave_guy_bgm11_boss_midKing.ogg](../source/music/brave_guy_bgm11_boss_midKing.ogg) | 1,596,938 B |
| [brave_guy_bgm12_boss_qian.ogg](../source/music/brave_guy_bgm12_boss_qian.ogg) | 1,474,459 B |
| [brave_guy_bgm13_boss_qianBiz.ogg](../source/music/brave_guy_bgm13_boss_qianBiz.ogg) | 1,662,634 B |
| [brave_guy_bgm14_boss_rage.ogg](../source/music/brave_guy_bgm14_boss_rage.ogg) | 1,567,032 B |
| [brave_guy_bgm15_brave.ogg](../source/music/brave_guy_bgm15_brave.ogg) | 779,163 B |
| [brave_guy_bgm18_credits.ogg](../source/music/brave_guy_bgm18_credits.ogg) | 1,092,985 B |
| [brave_guy_bgm19_defeat.ogg](../source/music/brave_guy_bgm19_defeat.ogg) | 84,876 B |
| [brave_guy_bgm20_ending.ogg](../source/music/brave_guy_bgm20_ending.ogg) | 907,406 B |
| [brave_guy_bgm21_stage_1_0_dorm.ogg](../source/music/brave_guy_bgm21_stage_1_0_dorm.ogg) | 620,136 B |
| [brave_guy_bgm22_stage_1_1_school_corridor.ogg](../source/music/brave_guy_bgm22_stage_1_1_school_corridor.ogg) | 1,718,554 B |
| [brave_guy_bgm23_stage_1_2_basketball_court.ogg](../source/music/brave_guy_bgm23_stage_1_2_basketball_court.ogg) | 788,293 B |
| [brave_guy_bgm24_stage_1_3_instructor_office.ogg](../source/music/brave_guy_bgm24_stage_1_3_instructor_office.ogg) | 330,637 B |
| [brave_guy_bgm25_stage_1_4_nightmare_gate.ogg](../source/music/brave_guy_bgm25_stage_1_4_nightmare_gate.ogg) | 543,636 B |
| [brave_guy_bgm26_stage_2_1_dark_forest.ogg](../source/music/brave_guy_bgm26_stage_2_1_dark_forest.ogg) | 619,815 B |
| [brave_guy_bgm27_stage_2_2_hell_village.ogg](../source/music/brave_guy_bgm27_stage_2_2_hell_village.ogg) | 413,218 B |
| [brave_guy_bgm28_stage_3_0_overtime_desk.ogg](../source/music/brave_guy_bgm28_stage_3_0_overtime_desk.ogg) | 486,599 B |
| [brave_guy_bgm29_stage_3_1_clockin_lobby.ogg](../source/music/brave_guy_bgm29_stage_3_1_clockin_lobby.ogg) | 881,472 B |
| [brave_guy_bgm30_stage_3_2_office_pantry.ogg](../source/music/brave_guy_bgm30_stage_3_2_office_pantry.ogg) | 784,093 B |
| [brave_guy_bgm31_stage_3_3_meeting_room.ogg](../source/music/brave_guy_bgm31_stage_3_3_meeting_room.ogg) | 374,223 B |
| [brave_guy_bgm32_stage_3_4_customer_service.ogg](../source/music/brave_guy_bgm32_stage_3_4_customer_service.ogg) | 820,762 B |
| [brave_guy_bgm33_stage_3_5_rooftop_office_guan_entrance.ogg](../source/music/brave_guy_bgm33_stage_3_5_rooftop_office_guan_entrance.ogg) | 832,767 B |
| [brave_guy_bgm34_stage_3_6_finance.ogg](../source/music/brave_guy_bgm34_stage_3_6_finance.ogg) | 1,699,441 B |
| [brave_guy_bgm35_stage_3_7_blame_meeting.ogg](../source/music/brave_guy_bgm35_stage_3_7_blame_meeting.ogg) | 1,324,565 B |
| [brave_guy_bgm36_stage_4_1_chairman_incubus.ogg](../source/music/brave_guy_bgm36_stage_4_1_chairman_incubus.ogg) | 1,129,081 B |
| [brave_guy_bgm37_talk.ogg](../source/music/brave_guy_bgm37_talk.ogg) | 627,569 B |
| [brave_guy_bgm38_title.ogg](../source/music/brave_guy_bgm38_title.ogg) | 570,530 B |
| [brave_guy_bgm39_transform.ogg](../source/music/brave_guy_bgm39_transform.ogg) | 339,401 B |
| [brave_guy_bgm40_victory.ogg](../source/music/brave_guy_bgm40_victory.ogg) | 142,492 B |
| [brave_guy_branding05_icon_01_logo.png](../source/pic/branding/brave_guy_branding05_icon_01_logo.png) | 1,924,355 B |
| [brave_guy_fx01_fx_hit_arcade_8f.png](../source/pic/fx/brave_guy_fx01_fx_hit_arcade_8f.png) | 497,865 B |
| [brave_guy_ui25_小天使惡夢技能舊圖集.png](../source/pic/icons/brave_guy_ui25_小天使惡夢技能舊圖集.png) | 2,876,484 B |
| [brave_guy_sfx13_brave_hit_heavy.wav](../source/sfx/brave/brave_guy_sfx13_brave_hit_heavy.wav) | 27,434 B |
| [brave_guy_sfx14_brave_hit_light.wav](../source/sfx/brave/brave_guy_sfx14_brave_hit_light.wav) | 25,582 B |
| [brave_guy_sfx15_brave_hit_sharp.wav](../source/sfx/brave/brave_guy_sfx15_brave_hit_sharp.wav) | 25,194 B |
| [brave_guy_sfx16_brave_hit_snap.wav](../source/sfx/brave/brave_guy_sfx16_brave_hit_snap.wav) | 19,596 B |
| [brave_guy_sfx17_brave_swing_whoosh.wav](../source/sfx/brave/brave_guy_sfx17_brave_swing_whoosh.wav) | 16,094 B |
| [brave_guy_sfx07_beam_loop_clean.wav](../source/sfx/clean/brave_guy_sfx07_beam_loop_clean.wav) | 229,364 B |
| [brave_guy_sfx19_bubble_clean.wav](../source/sfx/clean/brave_guy_sfx19_bubble_clean.wav) | 35,324 B |
| [brave_guy_sfx21_chips_clean.wav](../source/sfx/clean/brave_guy_sfx21_chips_clean.wav) | 70,604 B |
| [brave_guy_sfx30_crowd_cheer_clean.wav](../source/sfx/clean/brave_guy_sfx30_crowd_cheer_clean.wav) | 141,164 B |
| [brave_guy_sfx36_dodge_clean.wav](../source/sfx/clean/brave_guy_sfx36_dodge_clean.wav) | 35,324 B |
| [brave_guy_sfx38_dodge_perfect_clean.wav](../source/sfx/clean/brave_guy_sfx38_dodge_perfect_clean.wav) | 52,964 B |
| [brave_guy_sfx50_folaidi_reveal_clean.wav](../source/sfx/clean/brave_guy_sfx50_folaidi_reveal_clean.wav) | 88,244 B |
| [brave_guy_sfx53_folaidi_tick_clean.wav](../source/sfx/clean/brave_guy_sfx53_folaidi_tick_clean.wav) | 44,144 B |
| [brave_guy_sfx56_guilt_burst_clean.wav](../source/sfx/clean/brave_guy_sfx56_guilt_burst_clean.wav) | 105,884 B |
| [brave_guy_sfx58_guilt_crack_clean.wav](../source/sfx/clean/brave_guy_sfx58_guilt_crack_clean.wav) | 52,964 B |
| [brave_guy_sfx60_guilt_tick_clean.wav](../source/sfx/clean/brave_guy_sfx60_guilt_tick_clean.wav) | 35,324 B |
| [brave_guy_sfx83_junxiong_pop_clean.wav](../source/sfx/clean/brave_guy_sfx83_junxiong_pop_clean.wav) | 88,244 B |
| [brave_guy_sfx97_pan_fly_clean.wav](../source/sfx/clean/brave_guy_sfx97_pan_fly_clean.wav) | 44,144 B |
| [brave_guy_sfx107_punch_clock_clean.wav](../source/sfx/clean/brave_guy_sfx107_punch_clock_clean.wav) | 35,324 B |
| [brave_guy_sfx156_tf_hair_clean.wav](../source/sfx/clean/brave_guy_sfx156_tf_hair_clean.wav) | 79,424 B |
| [brave_guy_sfx162_tf_silhouette_clean.wav](../source/sfx/clean/brave_guy_sfx162_tf_silhouette_clean.wav) | 141,164 B |
| [brave_guy_sfx114_seal_beam_end.wav](../source/sfx/seal/brave_guy_sfx114_seal_beam_end.wav) | 179,150 B |
| [brave_guy_sfx115_seal_beam_start.wav](../source/sfx/seal/brave_guy_sfx115_seal_beam_start.wav) | 117,704 B |
| [brave_guy_sfx116_seal_boom.wav](../source/sfx/seal/brave_guy_sfx116_seal_boom.wav) | 359,082 B |
| [brave_guy_sfx117_seal_boss_appear.wav](../source/sfx/seal/brave_guy_sfx117_seal_boss_appear.wav) | 102,962 B |
| [brave_guy_sfx118_seal_boss_slam.wav](../source/sfx/seal/brave_guy_sfx118_seal_boss_slam.wav) | 204,424 B |
| [brave_guy_sfx119_seal_boss_warn.wav](../source/sfx/seal/brave_guy_sfx119_seal_boss_warn.wav) | 91,032 B |
| [brave_guy_sfx120_seal_combo_100.wav](../source/sfx/seal/brave_guy_sfx120_seal_combo_100.wav) | 109,642 B |
| [brave_guy_sfx121_seal_courage_full.wav](../source/sfx/seal/brave_guy_sfx121_seal_courage_full.wav) | 35,040 B |
| [brave_guy_sfx122_seal_dash.wav](../source/sfx/seal/brave_guy_sfx122_seal_dash.wav) | 96,754 B |
| [brave_guy_sfx123_seal_enemy_down_1.wav](../source/sfx/seal/brave_guy_sfx123_seal_enemy_down_1.wav) | 215,504 B |
| [brave_guy_sfx124_seal_enemy_down_2.wav](../source/sfx/seal/brave_guy_sfx124_seal_enemy_down_2.wav) | 188,716 B |
| [brave_guy_sfx125_seal_enemy_down_3.wav](../source/sfx/seal/brave_guy_sfx125_seal_enemy_down_3.wav) | 55,662 B |
| [brave_guy_sfx126_seal_enemy_down_4.wav](../source/sfx/seal/brave_guy_sfx126_seal_enemy_down_4.wav) | 87,112 B |
| [brave_guy_sfx127_seal_enemy_down_5.wav](../source/sfx/seal/brave_guy_sfx127_seal_enemy_down_5.wav) | 244,564 B |
| [brave_guy_sfx128_seal_guard.wav](../source/sfx/seal/brave_guy_sfx128_seal_guard.wav) | 176,856 B |
| [brave_guy_sfx133_seal_ki_blast.wav](../source/sfx/seal/brave_guy_sfx133_seal_ki_blast.wav) | 115,744 B |
| [brave_guy_sfx134_seal_ki_shot.wav](../source/sfx/seal/brave_guy_sfx134_seal_ki_shot.wav) | 123,480 B |
| [brave_guy_sfx136_seal_lock_switch.wav](../source/sfx/seal/brave_guy_sfx136_seal_lock_switch.wav) | 42,152 B |
| [brave_guy_sfx137_seal_lose.wav](../source/sfx/seal/brave_guy_sfx137_seal_lose.wav) | 237,482 B |
| [brave_guy_sfx138_seal_notify.wav](../source/sfx/seal/brave_guy_sfx138_seal_notify.wav) | 89,620 B |
| [brave_guy_sfx142_seal_qi_full.wav](../source/sfx/seal/brave_guy_sfx142_seal_qi_full.wav) | 320,958 B |
| [brave_guy_sfx143_seal_revive.wav](../source/sfx/seal/brave_guy_sfx143_seal_revive.wav) | 173,380 B |
| [brave_guy_sfx144_seal_stage_select.wav](../source/sfx/seal/brave_guy_sfx144_seal_stage_select.wav) | 74,294 B |
| [brave_guy_sfx146_seal_ui.wav](../source/sfx/seal/brave_guy_sfx146_seal_ui.wav) | 46,222 B |
| [brave_guy_sfx147_seal_ui_back.wav](../source/sfx/seal/brave_guy_sfx147_seal_ui_back.wav) | 21,912 B |
| [brave_guy_sfx148_seal_ui_confirm.wav](../source/sfx/seal/brave_guy_sfx148_seal_ui_confirm.wav) | 84,226 B |
| [brave_guy_sfx149_seal_ui_tap.wav](../source/sfx/seal/brave_guy_sfx149_seal_ui_tap.wav) | 28,352 B |
| [brave_guy_sfx150_seal_win.wav](../source/sfx/seal/brave_guy_sfx150_seal_win.wav) | 308,782 B |
| [brave_guy_sfx02_applause_crowd.mp3](../source/sfx/brave_guy_sfx02_applause_crowd.mp3) | 33,481 B |
| [brave_guy_sfx05_beam_hit.wav](../source/sfx/brave_guy_sfx05_beam_hit.wav) | 12,426 B |
| [brave_guy_sfx10_boss_defeat_ko_user.wav](../source/sfx/brave_guy_sfx10_boss_defeat_ko_user.wav) | 67,716 B |
| [brave_guy_sfx23_combo_10.mp3](../source/sfx/brave_guy_sfx23_combo_10.mp3) | 13,106 B |
| [brave_guy_sfx26_combo_50.mp3](../source/sfx/brave_guy_sfx26_combo_50.mp3) | 17,285 B |
| [brave_guy_sfx33_dialog_next.wav](../source/sfx/brave_guy_sfx33_dialog_next.wav) | 7,542 B |
| [brave_guy_sfx45_enemy_fly.mp3](../source/sfx/brave_guy_sfx45_enemy_fly.mp3) | 13,106 B |
| [brave_guy_sfx46_enemy_shot.mp3](../source/sfx/brave_guy_sfx46_enemy_shot.mp3) | 9,449 B |
| [brave_guy_sfx47_fan.mp3](../source/sfx/brave_guy_sfx47_fan.mp3) | 15,196 B |
| [brave_guy_sfx48_folaidi_flicker.mp3](../source/sfx/brave_guy_sfx48_folaidi_flicker.mp3) | 11,538 B |
| [brave_guy_sfx51_folaidi_rise.mp3](../source/sfx/brave_guy_sfx51_folaidi_rise.mp3) | 25,122 B |
| [brave_guy_sfx69_hurt.mp3](../source/sfx/brave_guy_sfx69_hurt.mp3) | 11,538 B |
| [brave_guy_sfx93_mask_off.mp3](../source/sfx/brave_guy_sfx93_mask_off.mp3) | 9,449 B |
| [brave_guy_sfx98_pan_hit.mp3](../source/sfx/brave_guy_sfx98_pan_hit.mp3) | 11,538 B |
| [brave_guy_sfx99_pie.mp3](../source/sfx/brave_guy_sfx99_pie.mp3) | 25,122 B |
| [brave_guy_sfx110_quake.mp3](../source/sfx/brave_guy_sfx110_quake.mp3) | 21,465 B |
| [brave_guy_sfx111_revert.mp3](../source/sfx/brave_guy_sfx111_revert.mp3) | 21,465 B |
| [brave_guy_sfx151_spawn.mp3](../source/sfx/brave_guy_sfx151_spawn.mp3) | 11,538 B |
| [brave_guy_sfx154_tf_glove.mp3](../source/sfx/brave_guy_sfx154_tf_glove.mp3) | 19,375 B |
| [brave_guy_sfx157_tf_jacket.mp3](../source/sfx/brave_guy_sfx157_tf_jacket.mp3) | 19,375 B |
| [brave_guy_sfx158_tf_knee.mp3](../source/sfx/brave_guy_sfx158_tf_knee.mp3) | 19,375 B |
| [brave_guy_sfx159_tf_pose.mp3](../source/sfx/brave_guy_sfx159_tf_pose.mp3) | 33,481 B |
| [brave_guy_sfx160_tf_scarf.mp3](../source/sfx/brave_guy_sfx160_tf_scarf.mp3) | 19,375 B |
| [brave_guy_sfx163_tf_stars.mp3](../source/sfx/brave_guy_sfx163_tf_stars.mp3) | 33,481 B |
| [brave_guy_sfx164_transform_charge.mp3](../source/sfx/brave_guy_sfx164_transform_charge.mp3) | 53,334 B |
| [brave_guy_sfx165_transform_done.mp3](../source/sfx/brave_guy_sfx165_transform_done.mp3) | 29,302 B |
| [brave_guy_sfx175_victory_human_cheer_user.wav](../source/sfx/brave_guy_sfx175_victory_human_cheer_user.wav) | 3,600,044 B |
| [brave_guy_sfx176_wave.mp3](../source/sfx/brave_guy_sfx176_wave.mp3) | 21,465 B |
| [brave_guy_sfx177_whistle.mp3](../source/sfx/brave_guy_sfx177_whistle.mp3) | 13,106 B |

## 正式母檔／設計參考

| 檔案 | 大小 |
|---|---:|
| [brave_guy_bgm01_battle.mp3](../source/music/brave_guy_bgm01_battle.mp3) | 923,733 B |
| [brave_guy_bgm02_boss.mp3](../source/music/brave_guy_bgm02_boss.mp3) | 1,013,595 B |
| [brave_guy_bgm03_boss_duo.mp3](../source/music/brave_guy_bgm03_boss_duo.mp3) | 1,142,326 B |
| [brave_guy_bgm04_boss_folaidiKing.mp3](../source/music/brave_guy_bgm04_boss_folaidiKing.mp3) | 1,189,973 B |
| [brave_guy_bgm05_boss_ganqiaoFull.mp3](../source/music/brave_guy_bgm05_boss_ganqiaoFull.mp3) | 1,472,096 B |
| [brave_guy_bgm06_boss_guan.mp3](../source/music/brave_guy_bgm06_boss_guan.mp3) | 1,320,795 B |
| [brave_guy_bgm07_boss_jiamangKing.mp3](../source/music/brave_guy_bgm07_boss_jiamangKing.mp3) | 1,320,795 B |
| [brave_guy_bgm08_boss_kabanKing.mp3](../source/music/brave_guy_bgm08_boss_kabanKing.mp3) | 1,320,795 B |
| [brave_guy_bgm09_boss_lan.mp3](../source/music/brave_guy_bgm09_boss_lan.mp3) | 1,213,797 B |
| [brave_guy_bgm10_boss_lanMgr.mp3](../source/music/brave_guy_bgm10_boss_lanMgr.mp3) | 1,320,795 B |
| [brave_guy_bgm11_boss_midKing.mp3](../source/music/brave_guy_bgm11_boss_midKing.mp3) | 1,142,326 B |
| [brave_guy_bgm12_boss_qian.mp3](../source/music/brave_guy_bgm12_boss_qian.mp3) | 1,213,797 B |
| [brave_guy_bgm13_boss_qianBiz.mp3](../source/music/brave_guy_bgm13_boss_qianBiz.mp3) | 1,284,850 B |
| [brave_guy_bgm14_boss_rage.mp3](../source/music/brave_guy_bgm14_boss_rage.mp3) | 1,106,799 B |
| [brave_guy_bgm15_brave.mp3](../source/music/brave_guy_bgm15_brave.mp3) | 1,295,717 B |
| [brave_guy_bgm18_credits.mp3](../source/music/brave_guy_bgm18_credits.mp3) | 1,882,950 B |
| [brave_guy_bgm19_defeat.mp3](../source/music/brave_guy_bgm19_defeat.mp3) | 130,656 B |
| [brave_guy_bgm20_ending.mp3](../source/music/brave_guy_bgm20_ending.mp3) | 1,603,962 B |
| [brave_guy_bgm21_stage_1_0_dorm.mp3](../source/music/brave_guy_bgm21_stage_1_0_dorm.mp3) | 1,072,109 B |
| [brave_guy_bgm22_stage_1_1_school_corridor.mp3](../source/music/brave_guy_bgm22_stage_1_1_school_corridor.mp3) | 1,213,797 B |
| [brave_guy_bgm23_stage_1_2_basketball_court.mp3](../source/music/brave_guy_bgm23_stage_1_2_basketball_court.mp3) | 1,377,219 B |
| [brave_guy_bgm24_stage_1_3_instructor_office.mp3](../source/music/brave_guy_bgm24_stage_1_3_instructor_office.mp3) | 567,423 B |
| [brave_guy_bgm25_stage_1_4_nightmare_gate.mp3](../source/music/brave_guy_bgm25_stage_1_4_nightmare_gate.mp3) | 923,733 B |
| [brave_guy_bgm26_stage_2_1_dark_forest.mp3](../source/music/brave_guy_bgm26_stage_2_1_dark_forest.mp3) | 1,072,109 B |
| [brave_guy_bgm27_stage_2_2_hell_village.mp3](../source/music/brave_guy_bgm27_stage_2_2_hell_village.mp3) | 715,799 B |
| [brave_guy_bgm28_stage_3_0_overtime_desk.mp3](../source/music/brave_guy_bgm28_stage_3_0_overtime_desk.mp3) | 804,615 B |
| [brave_guy_bgm29_stage_3_1_clockin_lobby.mp3](../source/music/brave_guy_bgm29_stage_3_1_clockin_lobby.mp3) | 1,414,836 B |
| [brave_guy_bgm30_stage_3_2_office_pantry.mp3](../source/music/brave_guy_bgm30_stage_3_2_office_pantry.mp3) | 1,518,280 B |
| [brave_guy_bgm31_stage_3_3_meeting_room.mp3](../source/music/brave_guy_bgm31_stage_3_3_meeting_room.mp3) | 693,856 B |
| [brave_guy_bgm32_stage_3_4_customer_service.mp3](../source/music/brave_guy_bgm32_stage_3_4_customer_service.mp3) | 1,384,533 B |
| [brave_guy_bgm33_stage_3_5_rooftop_office_guan_entrance.mp3](../source/music/brave_guy_bgm33_stage_3_5_rooftop_office_guan_entrance.mp3) | 1,377,219 B |
| [brave_guy_bgm34_stage_3_6_finance.mp3](../source/music/brave_guy_bgm34_stage_3_6_finance.mp3) | 1,320,795 B |
| [brave_guy_bgm35_stage_3_7_blame_meeting.mp3](../source/music/brave_guy_bgm35_stage_3_7_blame_meeting.mp3) | 1,100,948 B |
| [brave_guy_bgm36_stage_4_1_chairman_incubus.mp3](../source/music/brave_guy_bgm36_stage_4_1_chairman_incubus.mp3) | 1,882,950 B |
| [brave_guy_bgm37_talk.mp3](../source/music/brave_guy_bgm37_talk.mp3) | 1,072,109 B |
| [brave_guy_bgm38_title.mp3](../source/music/brave_guy_bgm38_title.mp3) | 983,293 B |
| [brave_guy_bgm39_transform.mp3](../source/music/brave_guy_bgm39_transform.mp3) | 602,950 B |
| [brave_guy_bgm40_victory.mp3](../source/music/brave_guy_bgm40_victory.mp3) | 242,460 B |
| [brave_guy_branding01_banner_01.png](../source/pic/branding/brave_guy_branding01_banner_01.png) | 1,849,785 B |
| [brave_guy_branding02_braveguy_closeup.jpg](../source/pic/branding/brave_guy_branding02_braveguy_closeup.jpg) | 316,700 B |
| [brave_guy_branding04_icon_01.png](../source/pic/branding/brave_guy_branding04_icon_01.png) | 1,808,368 B |
| [brave_guy_branding06_keyart_landscape_recovered.jpg](../source/pic/branding/brave_guy_branding06_keyart_landscape_recovered.jpg) | 268,928 B |
| [brave_guy_branding07_keyart_portrait_recovered.jpg](../source/pic/branding/brave_guy_branding07_keyart_portrait_recovered.jpg) | 412,911 B |
| [brave_guy_branding09_logo_01_review_v1.png](../source/pic/branding/brave_guy_branding09_logo_01_review_v1.png) | 1,620,366 B |
| [brave_guy_branding10_logo_ja.png](../source/pic/branding/brave_guy_branding10_logo_ja.png) | 1,627,960 B |
| [brave_guy_branding11_menu_keyart_01.png](../source/pic/branding/brave_guy_branding11_menu_keyart_01.png) | 2,216,099 B |
| [brave_guy_branding12_menu_keyart_portrait_01.png](../source/pic/branding/brave_guy_branding12_menu_keyart_portrait_01.png) | 2,113,507 B |
| [brave_guy_cinematic01_awakening_armor_a.png](../source/pic/cinematics/brave_guy_cinematic01_awakening_armor_a.png) | 2,724,570 B |
| [brave_guy_cinematic02_awakening_armor_b.png](../source/pic/cinematics/brave_guy_cinematic02_awakening_armor_b.png) | 2,812,102 B |
| [brave_guy_cinematic03_boss_baguashe_storyboard.png](../source/pic/cinematics/brave_guy_cinematic03_boss_baguashe_storyboard.png) | 2,457,285 B |
| [brave_guy_cinematic04_boss_ganqiaoFull_storyboard.png](../source/pic/cinematics/brave_guy_cinematic04_boss_ganqiaoFull_storyboard.png) | 3,044,394 B |
| [brave_guy_cinematic05_boss_guan_storyboard.png](../source/pic/cinematics/brave_guy_cinematic05_boss_guan_storyboard.png) | 2,725,699 B |
| [brave_guy_cinematic06_boss_hell_storyboard.png](../source/pic/cinematics/brave_guy_cinematic06_boss_hell_storyboard.png) | 2,948,218 B |
| [brave_guy_cinematic07_boss_incubus_storyboard.png](../source/pic/cinematics/brave_guy_cinematic07_boss_incubus_storyboard.png) | 2,429,759 B |
| [brave_guy_cinematic08_boss_jiamangKing_storyboard.png](../source/pic/cinematics/brave_guy_cinematic08_boss_jiamangKing_storyboard.png) | 2,304,849 B |
| [brave_guy_cinematic09_boss_kabanKing_storyboard.png](../source/pic/cinematics/brave_guy_cinematic09_boss_kabanKing_storyboard.png) | 2,604,443 B |
| [brave_guy_cinematic10_boss_lanMgr_storyboard.png](../source/pic/cinematics/brave_guy_cinematic10_boss_lanMgr_storyboard.png) | 2,563,764 B |
| [brave_guy_cinematic11_boss_lan_storyboard.png](../source/pic/cinematics/brave_guy_cinematic11_boss_lan_storyboard.png) | 2,726,321 B |
| [brave_guy_cinematic12_boss_midKing_storyboard.png](../source/pic/cinematics/brave_guy_cinematic12_boss_midKing_storyboard.png) | 3,000,022 B |
| [brave_guy_cinematic13_boss_nightmare_storyboard.png](../source/pic/cinematics/brave_guy_cinematic13_boss_nightmare_storyboard.png) | 2,912,012 B |
| [brave_guy_cinematic14_boss_qianBiz_storyboard.png](../source/pic/cinematics/brave_guy_cinematic14_boss_qianBiz_storyboard.png) | 2,658,023 B |
| [brave_guy_cinematic15_boss_qian_storyboard.png](../source/pic/cinematics/brave_guy_cinematic15_boss_qian_storyboard.png) | 3,003,093 B |
| [brave_guy_cinematic16_boss_xinji_storyboard.png](../source/pic/cinematics/brave_guy_cinematic16_boss_xinji_storyboard.png) | 2,170,911 B |
| [brave_guy_cinematic17_defeat_retry.png](../source/pic/cinematics/brave_guy_cinematic17_defeat_retry.png) | 2,484,562 B |
| [brave_guy_cinematic18_defeat_storyboard.png](../source/pic/cinematics/brave_guy_cinematic18_defeat_storyboard.png) | 2,396,626 B |
| [brave_guy_cinematic19_ending_applause.png](../source/pic/cinematics/brave_guy_cinematic19_ending_applause.png) | 2,767,333 B |
| [brave_guy_cinematic20_ending_applause_final.png](../source/pic/cinematics/brave_guy_cinematic20_ending_applause_final.png) | 2,842,984 B |
| [brave_guy_cinematic21_folaidi_corridor.png](../source/pic/cinematics/brave_guy_cinematic21_folaidi_corridor.png) | 2,001,677 B |
| [brave_guy_cinematic22_folaidi_eyes.png](../source/pic/cinematics/brave_guy_cinematic22_folaidi_eyes.png) | 1,772,961 B |
| [brave_guy_cinematic23_folaidi_reveal.png](../source/pic/cinematics/brave_guy_cinematic23_folaidi_reveal.png) | 2,267,375 B |
| [brave_guy_cinematic24_incubus_firststrike.png](../source/pic/cinematics/brave_guy_cinematic24_incubus_firststrike.png) | 2,954,230 B |
| [brave_guy_cinematic38_victory_baguashe.png](../source/pic/cinematics/brave_guy_cinematic38_victory_baguashe.png) | 2,856,512 B |
| [brave_guy_cinematic39_victory_folaidiKing.png](../source/pic/cinematics/brave_guy_cinematic39_victory_folaidiKing.png) | 3,061,505 B |
| [brave_guy_cinematic40_victory_ganqiaoFull.png](../source/pic/cinematics/brave_guy_cinematic40_victory_ganqiaoFull.png) | 3,300,192 B |
| [brave_guy_cinematic41_victory_guan.png](../source/pic/cinematics/brave_guy_cinematic41_victory_guan.png) | 3,033,146 B |
| [brave_guy_cinematic42_victory_hell.png](../source/pic/cinematics/brave_guy_cinematic42_victory_hell.png) | 3,112,365 B |
| [brave_guy_cinematic43_victory_incubus.png](../source/pic/cinematics/brave_guy_cinematic43_victory_incubus.png) | 3,199,879 B |
| [brave_guy_cinematic44_victory_jiamangKing.png](../source/pic/cinematics/brave_guy_cinematic44_victory_jiamangKing.png) | 2,317,879 B |
| [brave_guy_cinematic45_victory_kabanKing.png](../source/pic/cinematics/brave_guy_cinematic45_victory_kabanKing.png) | 3,055,246 B |
| [brave_guy_cinematic46_victory_lan.png](../source/pic/cinematics/brave_guy_cinematic46_victory_lan.png) | 3,049,045 B |
| [brave_guy_cinematic47_victory_lanMgr.png](../source/pic/cinematics/brave_guy_cinematic47_victory_lanMgr.png) | 2,822,188 B |
| [brave_guy_cinematic48_victory_midKing.png](../source/pic/cinematics/brave_guy_cinematic48_victory_midKing.png) | 3,221,922 B |
| [brave_guy_cinematic49_victory_nightmare.png](../source/pic/cinematics/brave_guy_cinematic49_victory_nightmare.png) | 3,149,385 B |
| [brave_guy_cinematic50_victory_qian.png](../source/pic/cinematics/brave_guy_cinematic50_victory_qian.png) | 3,261,318 B |
| [brave_guy_cinematic51_victory_qianBiz.png](../source/pic/cinematics/brave_guy_cinematic51_victory_qianBiz.png) | 2,572,232 B |
| [brave_guy_cinematic52_victory_xinji.png](../source/pic/cinematics/brave_guy_cinematic52_victory_xinji.png) | 2,698,307 B |
| [brave_guy_charactor02_小天使_背面.png](../source/pic/concept/brave_guy_charactor02_小天使_背面.png) | 1,249,027 B |
| [brave_guy_charactor02_小天使_正面.png](../source/pic/concept/brave_guy_charactor02_小天使_正面.png) | 1,366,056 B |
| [brave_guy_charactor02_小天使_側面.png](../source/pic/concept/brave_guy_charactor02_小天使_側面.png) | 1,143,650 B |
| [brave_guy_charactor04_勇氣超人_背面.png](../source/pic/concept/brave_guy_charactor04_勇氣超人_背面.png) | 1,185,000 B |
| [brave_guy_charactor04_勇氣超人_正面.png](../source/pic/concept/brave_guy_charactor04_勇氣超人_正面.png) | 1,267,407 B |
| [brave_guy_charactor04_勇氣超人_側面.png](../source/pic/concept/brave_guy_charactor04_勇氣超人_側面.png) | 1,157,610 B |
| [brave_guy_charactor03_小幹譙_背面.png](../source/pic/concept/brave_guy_charactor03_小幹譙_背面.png) | 1,348,765 B |
| [brave_guy_charactor03_小幹譙_正面.png](../source/pic/concept/brave_guy_charactor03_小幹譙_正面.png) | 1,361,554 B |
| [brave_guy_charactor03_小幹譙_側面.png](../source/pic/concept/brave_guy_charactor03_小幹譙_側面.png) | 1,212,599 B |
| [brave_guy_charactor11_惡夢超人_背面.png](../source/pic/concept/brave_guy_charactor11_惡夢超人_背面.png) | 1,225,162 B |
| [brave_guy_charactor11_惡夢超人_正面.png](../source/pic/concept/brave_guy_charactor11_惡夢超人_正面.png) | 1,684,563 B |
| [brave_guy_charactor11_惡夢超人_側面.png](../source/pic/concept/brave_guy_charactor11_惡夢超人_側面.png) | 1,181,409 B |
| [brave_guy_charactor01_主角學生_背面.png](../source/pic/concept/brave_guy_charactor01_主角學生_背面.png) | 1,125,852 B |
| [brave_guy_charactor01_主角學生_正面.png](../source/pic/concept/brave_guy_charactor01_主角學生_正面.png) | 1,211,478 B |
| [brave_guy_charactor01_主角學生_側面.png](../source/pic/concept/brave_guy_charactor01_主角學生_側面.png) | 1,150,932 B |
| [brave_guy_charactor02_小天使_表情特輯.jpg](../source/pic/expressions/brave_guy_charactor02_小天使_表情特輯.jpg) | 347,678 B |
| [brave_guy_charactor04_勇氣超人_表情特輯.jpg](../source/pic/expressions/brave_guy_charactor04_勇氣超人_表情特輯.jpg) | 298,282 B |
| [brave_guy_charactor03_小幹譙_表情特輯.jpg](../source/pic/expressions/brave_guy_charactor03_小幹譙_表情特輯.jpg) | 205,277 B |
| [brave_guy_charactor01_主角學生_表情特輯.jpg](../source/pic/expressions/brave_guy_charactor01_主角學生_表情特輯.jpg) | 227,027 B |
| [brave_guy_ui24_小天使五點結界.png](../source/pic/icons/brave_guy_ui24_小天使五點結界.png) | 2,403,691 B |
| [brave_guy_ui29_普攻按鈕圖集.png](../source/pic/icons/brave_guy_ui29_普攻按鈕圖集.png) | 1,085,326 B |
| [brave_guy_ui36_閃避變身按鈕圖集.png](../source/pic/icons/brave_guy_ui36_閃避變身按鈕圖集.png) | 1,574,857 B |
| [brave_guy_ui19_勇氣寶石.png](../source/pic/icons/brave_guy_ui19_勇氣寶石.png) | 1,501,094 B |
| [brave_guy_ui18_功能按鈕圖集.png](../source/pic/icons/brave_guy_ui18_功能按鈕圖集.png) | 1,566,675 B |
| [brave_guy_ui32_語系地球.png](../source/pic/icons/brave_guy_ui32_語系地球.png) | 1,068,298 B |
| [brave_guy_ui35_鎖定治療圖集.png](../source/pic/icons/brave_guy_ui35_鎖定治療圖集.png) | 1,465,288 B |
| [brave_guy_ui20_勇氣超人技能圖集.png](../source/pic/icons/brave_guy_ui20_勇氣超人技能圖集.png) | 1,935,128 B |
| [brave_guy_reference01_braveguy_cover_back.jpg](../source/pic/reference/brave_guy_reference01_braveguy_cover_back.jpg) | 433,708 B |
| [brave_guy_reference02_braveguy_cover_front.jpg](../source/pic/reference/brave_guy_reference02_braveguy_cover_front.jpg) | 479,980 B |
| [brave_guy_reference03_braveguy_folaidi.png](../source/pic/reference/brave_guy_reference03_braveguy_folaidi.png) | 20,250 B |
| [brave_guy_reference04_braveguy_ganqiaolong_full.png](../source/pic/reference/brave_guy_reference04_braveguy_ganqiaolong_full.png) | 129,925 B |
| [brave_guy_reference05_braveguy_ganqiaolong_initial_mid.png](../source/pic/reference/brave_guy_reference05_braveguy_ganqiaolong_initial_mid.png) | 155,545 B |
| [brave_guy_reference06_braveguy_jiasen.png](../source/pic/reference/brave_guy_reference06_braveguy_jiasen.png) | 57,477 B |
| [brave_guy_reference07_sheet_layout_example.webp](../source/pic/reference/brave_guy_reference07_sheet_layout_example.webp) | 273,862 B |
| [brave_guy_charactor20_八卦蛇_設定集.jpg](../source/pic/sheet/brave_guy_charactor20_八卦蛇_設定集.jpg) | 363,008 B |
| [brave_guy_charactor05_佛賴弟_設定集.jpg](../source/pic/sheet/brave_guy_charactor05_佛賴弟_設定集.jpg) | 333,628 B |
| [brave_guy_charactor03_小幹譙_三型態設定集.jpg](../source/pic/sheet/brave_guy_charactor03_小幹譙_三型態設定集.jpg) | 416,699 B |
| [brave_guy_charactor12_悶幹譙_職場版設定集.jpg](../source/pic/sheet/brave_guy_charactor12_悶幹譙_職場版設定集.jpg) | 375,628 B |
| [brave_guy_charactor03_小幹譙_職場版設定集.jpg](../source/pic/sheet/brave_guy_charactor03_小幹譙_職場版設定集.jpg) | 401,961 B |
| [brave_guy_charactor25_冠老闆_設定集.jpg](../source/pic/sheet/brave_guy_charactor25_冠老闆_設定集.jpg) | 373,755 B |
| [brave_guy_charactor14_地獄超人_設定集.jpg](../source/pic/sheet/brave_guy_charactor14_地獄超人_設定集.jpg) | 414,070 B |
| [brave_guy_charactor27_夢魘超人最終覺醒_設定集.jpg](../source/pic/sheet/brave_guy_charactor27_夢魘超人最終覺醒_設定集.jpg) | 466,758 B |
| [brave_guy_charactor26_夢魘超人_設定集.jpg](../source/pic/sheet/brave_guy_charactor26_夢魘超人_設定集.jpg) | 317,877 B |
| [brave_guy_charactor17_假忙森_設定集.jpg](../source/pic/sheet/brave_guy_charactor17_假忙森_設定集.jpg) | 359,260 B |
| [brave_guy_charactor08_假森_設定集.jpg](../source/pic/sheet/brave_guy_charactor08_假森_設定集.jpg) | 380,298 B |
| [brave_guy_charactor06_俊熊_職場版設定集.jpg](../source/pic/sheet/brave_guy_charactor06_俊熊_職場版設定集.jpg) | 351,041 B |
| [brave_guy_charactor06_俊熊_設定集.jpg](../source/pic/sheet/brave_guy_charactor06_俊熊_設定集.jpg) | 333,198 B |
| [brave_guy_charactor16_加班鬼_設定集.jpg](../source/pic/sheet/brave_guy_charactor16_加班鬼_設定集.jpg) | 332,778 B |
| [brave_guy_charactor21_藍經理_設定集.jpg](../source/pic/sheet/brave_guy_charactor21_藍經理_設定集.jpg) | 351,898 B |
| [brave_guy_charactor23_錢經理_設定集.jpg](../source/pic/sheet/brave_guy_charactor23_錢經理_設定集.jpg) | 375,120 B |
| [brave_guy_charactor02_小天使.jpg](../source/pic/sheet/brave_guy_charactor02_小天使.jpg) | 387,210 B |
| [brave_guy_charactor04_勇氣超人.jpg](../source/pic/sheet/brave_guy_charactor04_勇氣超人.jpg) | 421,270 B |
| [brave_guy_charactor11_惡夢超人.jpg](../source/pic/sheet/brave_guy_charactor11_惡夢超人.jpg) | 380,804 B |
| [brave_guy_charactor01_主角學生.jpg](../source/pic/sheet/brave_guy_charactor01_主角學生.jpg) | 342,852 B |
| [brave_guy_charactor02_小天使_現役裁切圖集.png](../source/pic/sheet/unified/brave_guy_charactor02_小天使_現役裁切圖集.png) | 1,978,981 B |
| [brave_guy_charactor20_八卦蛇_現役裁切圖集.png](../source/pic/sheet/unified/brave_guy_charactor20_八卦蛇_現役裁切圖集.png) | 2,078,828 B |
| [brave_guy_charactor04_勇氣超人_現役裁切圖集.png](../source/pic/sheet/unified/brave_guy_charactor04_勇氣超人_現役裁切圖集.png) | 1,918,544 B |
| [brave_guy_charactor03_小幹譙_現役裁切圖集.png](../source/pic/sheet/unified/brave_guy_charactor03_小幹譙_現役裁切圖集.png) | 1,977,720 B |
| [brave_guy_charactor25_冠老闆_現役裁切圖集.png](../source/pic/sheet/unified/brave_guy_charactor25_冠老闆_現役裁切圖集.png) | 1,887,834 B |
| [brave_guy_charactor14_地獄超人_現役裁切圖集.png](../source/pic/sheet/unified/brave_guy_charactor14_地獄超人_現役裁切圖集.png) | 2,142,768 B |
| [brave_guy_charactor26_夢魘超人_現役裁切圖集.png](../source/pic/sheet/unified/brave_guy_charactor26_夢魘超人_現役裁切圖集.png) | 1,968,245 B |
| [brave_guy_charactor06_俊熊_現役裁切圖集.png](../source/pic/sheet/unified/brave_guy_charactor06_俊熊_現役裁切圖集.png) | 1,865,061 B |
| [brave_guy_charactor05_佛賴弟_現役裁切圖集.png](../source/pic/sheet/unified/brave_guy_charactor05_佛賴弟_現役裁切圖集.png) | 1,783,875 B |
| [brave_guy_charactor10_藍教頭_現役裁切圖集.png](../source/pic/sheet/unified/brave_guy_charactor10_藍教頭_現役裁切圖集.png) | 1,973,791 B |
| [brave_guy_charactor11_惡夢超人_現役裁切圖集.png](../source/pic/sheet/unified/brave_guy_charactor11_惡夢超人_現役裁切圖集.png) | 1,876,128 B |
| [brave_guy_charactor09_錢大姐_現役裁切圖集.png](../source/pic/sheet/unified/brave_guy_charactor09_錢大姐_現役裁切圖集.png) | 1,966,399 B |
| [brave_guy_charactor01_主角學生_現役裁切圖集.png](../source/pic/sheet/unified/brave_guy_charactor01_主角學生_現役裁切圖集.png) | 1,762,063 B |
| [brave_guy_charactor15_主角上班族_現役裁切圖集.png](../source/pic/sheet/unified/brave_guy_charactor15_主角上班族_現役裁切圖集.png) | 1,967,643 B |
| [brave_guy_charactor19_新雞_現役裁切圖集.png](../source/pic/sheet/unified/brave_guy_charactor19_新雞_現役裁切圖集.png) | 1,917,202 B |
| [brave_guy_charactor08_假森_現役裁切圖集.png](../source/pic/sheet/unified/brave_guy_charactor08_假森_現役裁切圖集.png) | 1,879,714 B |
| [brave_guy_charactor15_主角上班族_設定集.jpg](../source/pic/sheet/brave_guy_charactor15_主角上班族_設定集.jpg) | 351,540 B |
| [brave_guy_charactor19_新雞_設定集.jpg](../source/pic/sheet/brave_guy_charactor19_新雞_設定集.jpg) | 358,763 B |
| [brave_guy_ui01_system_combat_en.png](../source/pic/titles/brave_guy_ui01_system_combat_en.png) | 2,342,685 B |
| [brave_guy_ui02_system_combat_ja.png](../source/pic/titles/brave_guy_ui02_system_combat_ja.png) | 2,223,353 B |
| [brave_guy_ui03_system_combat_zh.png](../source/pic/titles/brave_guy_ui03_system_combat_zh.png) | 2,286,880 B |
| [brave_guy_ui04_system_labels_en.png](../source/pic/titles/brave_guy_ui04_system_labels_en.png) | 2,215,878 B |
| [brave_guy_ui05_system_labels_ja.png](../source/pic/titles/brave_guy_ui05_system_labels_ja.png) | 2,042,073 B |
| [brave_guy_ui06_system_labels_zh.png](../source/pic/titles/brave_guy_ui06_system_labels_zh.png) | 2,119,846 B |
| [brave_guy_ui07_system_outcomes_en.png](../source/pic/titles/brave_guy_ui07_system_outcomes_en.png) | 2,241,516 B |
| [brave_guy_ui08_system_outcomes_ja.png](../source/pic/titles/brave_guy_ui08_system_outcomes_ja.png) | 2,129,560 B |
| [brave_guy_ui09_system_outcomes_zh.png](../source/pic/titles/brave_guy_ui09_system_outcomes_zh.png) | 1,900,942 B |
| [brave_guy_ui10_ult_angel.svg](../_alternate/character-dialogue/brave_guy_ui10_ult_angel.svg) | 32,020 B |
| [brave_guy_ui11_ult_angel_en.svg](../_alternate/character-dialogue/brave_guy_ui11_ult_angel_en.svg) | 16,688 B |
| [brave_guy_ui12_ult_angel_ja.svg](../_alternate/character-dialogue/brave_guy_ui12_ult_angel_ja.svg) | 47,427 B |
| [brave_guy_ui13_ult_nightmare.svg](../_alternate/character-dialogue/brave_guy_ui13_ult_nightmare.svg) | 17,969 B |
| [brave_guy_ui14_ult_nightmare_en.svg](../_alternate/character-dialogue/brave_guy_ui14_ult_nightmare_en.svg) | 22,186 B |
| [brave_guy_ui15_ult_nightmare_ja.svg](../_alternate/character-dialogue/brave_guy_ui15_ult_nightmare_ja.svg) | 12,526 B |
| [brave_guy_cinematic25_tf_bg_stars.png](../source/pic/transform/brave_guy_cinematic25_tf_bg_stars.png) | 1,907,036 B |
| [brave_guy_cinematic26_tf_glove.png](../source/pic/transform/brave_guy_cinematic26_tf_glove.png) | 1,839,631 B |
| [brave_guy_cinematic27_tf_hair.png](../source/pic/transform/brave_guy_cinematic27_tf_hair.png) | 1,923,802 B |
| [brave_guy_cinematic28_tf_jacket.png](../source/pic/transform/brave_guy_cinematic28_tf_jacket.png) | 1,870,709 B |
| [brave_guy_cinematic29_tf_knee.png](../source/pic/transform/brave_guy_cinematic29_tf_knee.png) | 1,818,021 B |
| [brave_guy_cinematic30_tf_pose.png](../source/pic/transform/brave_guy_cinematic30_tf_pose.png) | 2,197,853 B |
| [brave_guy_cinematic31_tf_scarf.png](../source/pic/transform/brave_guy_cinematic31_tf_scarf.png) | 1,991,178 B |
| [brave_guy_cinematic32_tf_sign.png](../source/pic/transform/brave_guy_cinematic32_tf_sign.png) | 1,667,644 B |
| [brave_guy_cinematic33_tf_silhouette.png](../source/pic/transform/brave_guy_cinematic33_tf_silhouette.png) | 568,100 B |
| [brave_guy_cinematic34_tf_waiting_1.png](../source/pic/transform/brave_guy_cinematic34_tf_waiting_1.png) | 1,987,158 B |
| [brave_guy_cinematic35_tf_waiting_2.png](../source/pic/transform/brave_guy_cinematic35_tf_waiting_2.png) | 2,047,233 B |
| [brave_guy_cinematic36_tf_waiting_3.png](../source/pic/transform/brave_guy_cinematic36_tf_waiting_3.png) | 1,999,850 B |
| [brave_guy_cinematic37_tf_waiting_4.png](../source/pic/transform/brave_guy_cinematic37_tf_waiting_4.png) | 1,985,683 B |
| [brave_guy_ui34_輔助狀態圖集.png](../source/pic/ui/brave_guy_ui34_輔助狀態圖集.png) | 1,132,310 B |
| [brave_guy_ui33_賓果卡.png](../source/pic/ui/brave_guy_ui33_賓果卡.png) | 1,159,164 B |
| [brave_guy_ui27_文字按鈕圖集.png](../source/pic/ui/brave_guy_ui27_文字按鈕圖集.png) | 1,034,564 B |
| [brave_guy_ui22_對話框圖集.png](../source/pic/ui/brave_guy_ui22_對話框圖集.png) | 1,188,709 B |
| [brave_guy_ui28_方向控制圖集.png](../source/pic/ui/brave_guy_ui28_方向控制圖集.png) | 1,317,563 B |
| [brave_guy_ui37_難度選擇圖集.png](../source/pic/ui/brave_guy_ui37_難度選擇圖集.png) | 2,005,063 B |
| [brave_guy_ui30_罪惡感爆裂圖集.png](../source/pic/ui/brave_guy_ui30_罪惡感爆裂圖集.png) | 1,245,869 B |
| [brave_guy_ui31_血量與能量圖集.png](../source/pic/ui/brave_guy_ui31_血量與能量圖集.png) | 1,332,630 B |
| [brave_guy_ui23_小地圖圖集.png](../source/pic/ui/brave_guy_ui23_小地圖圖集.png) | 1,411,399 B |
| [brave_guy_ui26_彈出面板.png](../source/pic/ui/brave_guy_ui26_彈出面板.png) | 1,542,448 B |
| [brave_guy_ui17_介面面板圖集.png](../source/pic/ui/brave_guy_ui17_介面面板圖集.png) | 1,134,682 B |
| [brave_guy_ui38_面板標題底板.png](../source/pic/ui/brave_guy_ui38_面板標題底板.png) | 855,778 B |
| [brave_guy_ui21_勇氣超人頭像.png](../source/pic/ui/brave_guy_ui21_勇氣超人頭像.png) | 1,110,602 B |
| [brave_guy_ui16_主角頭像.png](../source/pic/ui/brave_guy_ui16_主角頭像.png) | 1,028,299 B |
| [brave_guy_archive01_import_brave_guy_sound.zip](../source/sfx/imports/brave_guy/brave_guy_archive01_import_brave_guy_sound.zip) | 1,513,992 B |

## 未使用備選

| 檔案 | 大小 |
|---|---:|
| [brave_guy_bgm16_campus.mp3](../_alternate/audio-unused/music/brave_guy_bgm16_campus.mp3) | 923,733 B |
| [brave_guy_bgm16_campus.ogg](../_alternate/audio-unused/music/brave_guy_bgm16_campus.ogg) | 578,069 B |
| [brave_guy_bgm17_clear.mp3](../_alternate/audio-unused/music/brave_guy_bgm17_clear.mp3) | 242,460 B |
| [brave_guy_bgm17_clear.ogg](../_alternate/audio-unused/music/brave_guy_bgm17_clear.ogg) | 142,492 B |
| [brave_guy_sfx04_beam_end_clean.wav](../_alternate/audio-unused/sfx/clean/brave_guy_sfx04_beam_end_clean.wav) | 105,884 B |
| [brave_guy_sfx09_beam_start_clean.wav](../_alternate/audio-unused/sfx/clean/brave_guy_sfx09_beam_start_clean.wav) | 105,884 B |
| [brave_guy_sfx25_combo_100_clean.wav](../_alternate/audio-unused/sfx/clean/brave_guy_sfx25_combo_100_clean.wav) | 88,244 B |
| [brave_guy_sfx28_courage_full_clean.wav](../_alternate/audio-unused/sfx/clean/brave_guy_sfx28_courage_full_clean.wav) | 88,244 B |
| [brave_guy_sfx32_dash_clean.wav](../_alternate/audio-unused/sfx/clean/brave_guy_sfx32_dash_clean.wav) | 70,604 B |
| [brave_guy_sfx40_enemy_down_1_clean.wav](../_alternate/audio-unused/sfx/clean/brave_guy_sfx40_enemy_down_1_clean.wav) | 44,144 B |
| [brave_guy_sfx42_enemy_down_2_clean.wav](../_alternate/audio-unused/sfx/clean/brave_guy_sfx42_enemy_down_2_clean.wav) | 44,144 B |
| [brave_guy_sfx44_enemy_down_3_clean.wav](../_alternate/audio-unused/sfx/clean/brave_guy_sfx44_enemy_down_3_clean.wav) | 44,144 B |
| [brave_guy_sfx62_hit_1_clean.wav](../_alternate/audio-unused/sfx/clean/brave_guy_sfx62_hit_1_clean.wav) | 44,144 B |
| [brave_guy_sfx64_hit_2_clean.wav](../_alternate/audio-unused/sfx/clean/brave_guy_sfx64_hit_2_clean.wav) | 44,144 B |
| [brave_guy_sfx66_hit_3_clean.wav](../_alternate/audio-unused/sfx/clean/brave_guy_sfx66_hit_3_clean.wav) | 44,144 B |
| [brave_guy_sfx68_hit_heavy_clean.wav](../_alternate/audio-unused/sfx/clean/brave_guy_sfx68_hit_heavy_clean.wav) | 70,604 B |
| [brave_guy_sfx85_ki_blast_clean.wav](../_alternate/audio-unused/sfx/clean/brave_guy_sfx85_ki_blast_clean.wav) | 70,604 B |
| [brave_guy_sfx88_kick_spin_clean.wav](../_alternate/audio-unused/sfx/clean/brave_guy_sfx88_kick_spin_clean.wav) | 70,604 B |
| [brave_guy_sfx90_lock_switch_clean.wav](../_alternate/audio-unused/sfx/clean/brave_guy_sfx90_lock_switch_clean.wav) | 35,324 B |
| [brave_guy_sfx92_lose_clean.wav](../_alternate/audio-unused/sfx/clean/brave_guy_sfx92_lose_clean.wav) | 105,884 B |
| [brave_guy_sfx95_notify_clean.wav](../_alternate/audio-unused/sfx/clean/brave_guy_sfx95_notify_clean.wav) | 52,964 B |
| [brave_guy_sfx101_punch_1_clean.wav](../_alternate/audio-unused/sfx/clean/brave_guy_sfx101_punch_1_clean.wav) | 44,144 B |
| [brave_guy_sfx103_punch_2_clean.wav](../_alternate/audio-unused/sfx/clean/brave_guy_sfx103_punch_2_clean.wav) | 44,144 B |
| [brave_guy_sfx105_punch_3_clean.wav](../_alternate/audio-unused/sfx/clean/brave_guy_sfx105_punch_3_clean.wav) | 44,144 B |
| [brave_guy_sfx109_qi_full_clean.wav](../_alternate/audio-unused/sfx/clean/brave_guy_sfx109_qi_full_clean.wav) | 70,604 B |
| [brave_guy_sfx167_ui_back_clean.wav](../_alternate/audio-unused/sfx/clean/brave_guy_sfx167_ui_back_clean.wav) | 35,324 B |
| [brave_guy_sfx170_ui_confirm_clean.wav](../_alternate/audio-unused/sfx/clean/brave_guy_sfx170_ui_confirm_clean.wav) | 44,144 B |
| [brave_guy_sfx173_ui_tap_clean.wav](../_alternate/audio-unused/sfx/clean/brave_guy_sfx173_ui_tap_clean.wav) | 35,324 B |
| [brave_guy_sfx73_import_s03.wav](../_alternate/audio-unused/sfx/imports/brave_guy/brave_guy_sfx73_import_s03.wav) | 90,044 B |
| [brave_guy_sfx74_import_s04.wav](../_alternate/audio-unused/sfx/imports/brave_guy/brave_guy_sfx74_import_s04.wav) | 130,044 B |
| [brave_guy_sfx75_import_s05.wav](../_alternate/audio-unused/sfx/imports/brave_guy/brave_guy_sfx75_import_s05.wav) | 30,044 B |
| [brave_guy_sfx76_import_s07.wav](../_alternate/audio-unused/sfx/imports/brave_guy/brave_guy_sfx76_import_s07.wav) | 110,044 B |
| [brave_guy_sfx77_import_s08.wav](../_alternate/audio-unused/sfx/imports/brave_guy/brave_guy_sfx77_import_s08.wav) | 92,238 B |
| [brave_guy_sfx78_import_s10.wav](../_alternate/audio-unused/sfx/imports/brave_guy/brave_guy_sfx78_import_s10.wav) | 59,848 B |
| [brave_guy_sfx79_import_s13.wav](../_alternate/audio-unused/sfx/imports/brave_guy/brave_guy_sfx79_import_s13.wav) | 10,044 B |
| [brave_guy_sfx70_import_14613.wav](../_alternate/audio-unused/sfx/imports/brave_guy/temp/brave_guy_sfx70_import_14613.wav) | 3,270,044 B |
| [brave_guy_sfx71_import_241.wav](../_alternate/audio-unused/sfx/imports/brave_guy/temp/brave_guy_sfx71_import_241.wav) | 1,830,044 B |
| [brave_guy_sfx72_import_hit.wav](../_alternate/audio-unused/sfx/imports/brave_guy/temp/brave_guy_sfx72_import_hit.wav) | 750,044 B |
| [brave_guy_sfx80_import_y2193.wav](../_alternate/audio-unused/sfx/imports/brave_guy/temp/brave_guy_sfx80_import_y2193.wav) | 50,044 B |
| [brave_guy_sfx81_import_y720.wav](../_alternate/audio-unused/sfx/imports/brave_guy/temp/brave_guy_sfx81_import_y720.wav) | 1,560,044 B |
| [brave_guy_sfx129_seal_hit_1.wav](../_alternate/audio-unused/sfx/seal/brave_guy_sfx129_seal_hit_1.wav) | 89,120 B |
| [brave_guy_sfx130_seal_hit_2.wav](../_alternate/audio-unused/sfx/seal/brave_guy_sfx130_seal_hit_2.wav) | 130,812 B |
| [brave_guy_sfx131_seal_hit_3.wav](../_alternate/audio-unused/sfx/seal/brave_guy_sfx131_seal_hit_3.wav) | 107,732 B |
| [brave_guy_sfx132_seal_hit_heavy.wav](../_alternate/audio-unused/sfx/seal/brave_guy_sfx132_seal_hit_heavy.wav) | 141,472 B |
| [brave_guy_sfx135_seal_kick_spin.wav](../_alternate/audio-unused/sfx/seal/brave_guy_sfx135_seal_kick_spin.wav) | 193,872 B |
| [brave_guy_sfx139_seal_punch_1.wav](../_alternate/audio-unused/sfx/seal/brave_guy_sfx139_seal_punch_1.wav) | 28,418 B |
| [brave_guy_sfx140_seal_punch_2.wav](../_alternate/audio-unused/sfx/seal/brave_guy_sfx140_seal_punch_2.wav) | 83,396 B |
| [brave_guy_sfx141_seal_punch_3.wav](../_alternate/audio-unused/sfx/seal/brave_guy_sfx141_seal_punch_3.wav) | 149,704 B |
| [brave_guy_sfx145_seal_student_punch.wav](../_alternate/audio-unused/sfx/seal/brave_guy_sfx145_seal_student_punch.wav) | 32,442 B |
| [brave_guy_sfx01_applause.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx01_applause.mp3) | 7,880 B |
| [brave_guy_sfx03_beam_end.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx03_beam_end.mp3) | 23,450 B |
| [brave_guy_sfx06_beam_loop.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx06_beam_loop.mp3) | 42,675 B |
| [brave_guy_sfx06_beam_loop.ogg](../_alternate/audio-unused/sfx/brave_guy_sfx06_beam_loop.ogg) | 10,722 B |
| [brave_guy_sfx08_beam_start.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx08_beam_start.mp3) | 23,450 B |
| [brave_guy_sfx11_boss_slam.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx11_boss_slam.mp3) | 25,122 B |
| [brave_guy_sfx12_boss_warn.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx12_boss_warn.mp3) | 21,465 B |
| [brave_guy_sfx18_bubble.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx18_bubble.mp3) | 5,895 B |
| [brave_guy_sfx20_chips.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx20_chips.mp3) | 12,113 B |
| [brave_guy_sfx22_combat_hit_user.wav](../_alternate/audio-unused/sfx/brave_guy_sfx22_combat_hit_user.wav) | 130,044 B |
| [brave_guy_sfx24_combo_100.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx24_combo_100.mp3) | 15,038 B |
| [brave_guy_sfx27_courage_full.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx27_courage_full.mp3) | 16,501 B |
| [brave_guy_sfx29_crowd_cheer.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx29_crowd_cheer.mp3) | 23,450 B |
| [brave_guy_sfx31_dash.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx31_dash.mp3) | 15,038 B |
| [brave_guy_sfx34_dialog_next_clean.wav](../_alternate/audio-unused/sfx/brave_guy_sfx34_dialog_next_clean.wav) | 22,094 B |
| [brave_guy_sfx35_dodge.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx35_dodge.mp3) | 7,358 B |
| [brave_guy_sfx37_dodge_perfect.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx37_dodge_perfect.mp3) | 13,575 B |
| [brave_guy_sfx39_enemy_down_1.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx39_enemy_down_1.mp3) | 8,090 B |
| [brave_guy_sfx41_enemy_down_2.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx41_enemy_down_2.mp3) | 8,090 B |
| [brave_guy_sfx43_enemy_down_3.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx43_enemy_down_3.mp3) | 8,090 B |
| [brave_guy_sfx49_folaidi_reveal.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx49_folaidi_reveal.mp3) | 15,038 B |
| [brave_guy_sfx52_folaidi_tick.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx52_folaidi_tick.mp3) | 9,187 B |
| [brave_guy_sfx54_guard.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx54_guard.mp3) | 9,449 B |
| [brave_guy_sfx55_guilt_burst.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx55_guilt_burst.mp3) | 20,524 B |
| [brave_guy_sfx57_guilt_crack.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx57_guilt_crack.mp3) | 12,113 B |
| [brave_guy_sfx59_guilt_tick.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx59_guilt_tick.mp3) | 6,627 B |
| [brave_guy_sfx61_hit_1.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx61_hit_1.mp3) | 8,090 B |
| [brave_guy_sfx63_hit_2.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx63_hit_2.mp3) | 8,090 B |
| [brave_guy_sfx65_hit_3.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx65_hit_3.mp3) | 8,090 B |
| [brave_guy_sfx67_hit_heavy.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx67_hit_heavy.mp3) | 12,113 B |
| [brave_guy_sfx82_junxiong_pop.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx82_junxiong_pop.mp3) | 17,598 B |
| [brave_guy_sfx84_ki_blast.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx84_ki_blast.mp3) | 15,038 B |
| [brave_guy_sfx86_ki_shot.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx86_ki_shot.mp3) | 17,285 B |
| [brave_guy_sfx87_kick_spin.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx87_kick_spin.mp3) | 12,113 B |
| [brave_guy_sfx89_lock_switch.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx89_lock_switch.mp3) | 5,164 B |
| [brave_guy_sfx91_lose.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx91_lose.mp3) | 17,598 B |
| [brave_guy_sfx94_notify.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx94_notify.mp3) | 9,187 B |
| [brave_guy_sfx96_pan_fly.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx96_pan_fly.mp3) | 8,090 B |
| [brave_guy_sfx100_punch_1.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx100_punch_1.mp3) | 8,090 B |
| [brave_guy_sfx102_punch_2.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx102_punch_2.mp3) | 8,090 B |
| [brave_guy_sfx104_punch_3.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx104_punch_3.mp3) | 8,090 B |
| [brave_guy_sfx106_punch_clock.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx106_punch_clock.mp3) | 6,627 B |
| [brave_guy_sfx108_qi_full.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx108_qi_full.mp3) | 13,575 B |
| [brave_guy_sfx112_revive.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx112_revive.mp3) | 19,375 B |
| [brave_guy_sfx113_score_result.wav](../_alternate/audio-unused/sfx/brave_guy_sfx113_score_result.wav) | 132,344 B |
| [brave_guy_sfx152_stage_select_clean.wav](../_alternate/audio-unused/sfx/brave_guy_sfx152_stage_select_clean.wav) | 44,144 B |
| [brave_guy_sfx153_student_punch.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx153_student_punch.mp3) | 11,538 B |
| [brave_guy_sfx155_tf_hair.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx155_tf_hair.mp3) | 13,575 B |
| [brave_guy_sfx161_tf_silhouette.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx161_tf_silhouette.mp3) | 23,450 B |
| [brave_guy_sfx166_ui_back.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx166_ui_back.mp3) | 1,715 B |
| [brave_guy_sfx168_ui_back_crisp_v3.wav](../_alternate/audio-unused/sfx/brave_guy_sfx168_ui_back_crisp_v3.wav) | 12,832 B |
| [brave_guy_sfx169_ui_confirm.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx169_ui_confirm.mp3) | 1,715 B |
| [brave_guy_sfx171_ui_confirm_crisp_v3.wav](../_alternate/audio-unused/sfx/brave_guy_sfx171_ui_confirm_crisp_v3.wav) | 18,124 B |
| [brave_guy_sfx172_ui_tap.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx172_ui_tap.mp3) | 1,715 B |
| [brave_guy_sfx174_ui_tap_crisp_v3.wav](../_alternate/audio-unused/sfx/brave_guy_sfx174_ui_tap_crisp_v3.wav) | 10,188 B |
| [brave_guy_sfx178_win.mp3](../_alternate/audio-unused/sfx/brave_guy_sfx178_win.mp3) | 21,987 B |
| [brave_guy_fx02_hit_arcade_source_unused.png](../_alternate/recovered-art/fx/brave_guy_fx02_hit_arcade_source_unused.png) | 1,876,010 B |


## 角色技能備案（多色／同色調未採用；藝術字另保留待確認）

[完整替換與製作規格](brave_guy_character-art-guide.md) · [格位與來源資料](brave_guy_character-art.json)

- [brave_guy_skill04_勇氣超人_技能圖集.png](../_alternate/character-skills/source/brave_guy_skill04_勇氣超人_技能圖集.png)（color）
- [brave_guy_skill04_勇氣超人_技能圖集.webp](../_alternate/character-skills/runtime/brave_guy_skill04_勇氣超人_技能圖集.webp)（color）
- [brave_guy_skill04_勇氣超人_同色調技能圖集.png](../_alternate/character-skills/source/brave_guy_skill04_勇氣超人_同色調技能圖集.png)（tonal）
- [brave_guy_skill04_勇氣超人_同色調技能圖集.webp](../_alternate/character-skills/runtime/brave_guy_skill04_勇氣超人_同色調技能圖集.webp)（tonal）
- [brave_guy_title04_勇氣超人_三語招式圖集.svg](../_alternate/character-dialogue/brave_guy_dialogue04_勇氣超人_對話招式圖集01.svg)（shared）
- [brave_guy_skill02_小天使_技能圖集.png](../_alternate/character-skills/source/brave_guy_skill02_小天使_技能圖集.png)（color）
- [brave_guy_skill02_小天使_技能圖集.webp](../_alternate/character-skills/runtime/brave_guy_skill02_小天使_技能圖集.webp)（color）
- [brave_guy_skill02_小天使_同色調技能圖集.png](../_alternate/character-skills/source/brave_guy_skill02_小天使_同色調技能圖集.png)（tonal）
- [brave_guy_skill02_小天使_同色調技能圖集.webp](../_alternate/character-skills/runtime/brave_guy_skill02_小天使_同色調技能圖集.webp)（tonal）
- [brave_guy_title02_小天使_三語招式圖集.svg](../_alternate/character-dialogue/brave_guy_dialogue02_小天使_對話招式圖集01.svg)（shared）
- [brave_guy_skill11_惡夢超人_技能圖集.png](../_alternate/character-skills/source/brave_guy_skill11_惡夢超人_技能圖集.png)（color）
- [brave_guy_skill11_惡夢超人_技能圖集.webp](../_alternate/character-skills/runtime/brave_guy_skill11_惡夢超人_技能圖集.webp)（color）
- [brave_guy_skill11_惡夢超人_同色調技能圖集.png](../_alternate/character-skills/source/brave_guy_skill11_惡夢超人_同色調技能圖集.png)（tonal）
- [brave_guy_skill11_惡夢超人_同色調技能圖集.webp](../_alternate/character-skills/runtime/brave_guy_skill11_惡夢超人_同色調技能圖集.webp)（tonal）
- [brave_guy_title11_惡夢超人_三語招式圖集.svg](../_alternate/character-dialogue/brave_guy_dialogue11_惡夢超人_對話招式圖集01.svg)（shared）

## 使用者認可：隱藏角色原版2D系列

- [brave_guy_skill02_小天使_原版2D技能圖集.png](../source/pic/icons/brave_guy_skill02_小天使_原版2D技能圖集.png)（source）
- [brave_guy_skill02_小天使_原版2D技能圖集.webp](../runtime/lossless/pic/icons/brave_guy_skill02_小天使_原版2D技能圖集.webp)（runtime）
- [brave_guy_skill11_惡夢超人_原版2D技能圖集.png](../source/pic/icons/brave_guy_skill11_惡夢超人_原版2D技能圖集.png)（source）
- [brave_guy_skill11_惡夢超人_原版2D技能圖集.webp](../runtime/lossless/pic/icons/brave_guy_skill11_惡夢超人_原版2D技能圖集.webp)（runtime）

## 勇氣超人九格整合與四招備案

- [brave_guy_skill04_勇氣超人_原版2D技能圖集.png](../source/pic/icons/brave_guy_skill04_勇氣超人_原版2D技能圖集.png)
- [brave_guy_skill04_勇氣超人_原版2D技能圖集.webp](../runtime/lossless/pic/icons/brave_guy_skill04_勇氣超人_原版2D技能圖集.webp)
- [brave_guy_skill02_小天使_四招三態備案.png](../_alternate/character-skills/source/brave_guy_skill02_小天使_四招三態備案.png)
- [brave_guy_skill11_惡夢超人_四招三態備案.png](../_alternate/character-skills/source/brave_guy_skill11_惡夢超人_四招三態備案.png)

## 漫畫三語新版提案（未正式接入）

- [brave_guy_dialogue04_勇氣超人_漫畫三語提案01.png](../source/pic/titles/brave_guy_dialogue04_勇氣超人_對話招式圖集01.png)
- [brave_guy_dialogue02_小天使_漫畫三語提案01.png](../source/pic/titles/brave_guy_dialogue02_小天使_對話招式圖集01.png)
- [brave_guy_dialogue11_惡夢超人_漫畫三語提案01.png](../source/pic/titles/brave_guy_dialogue11_惡夢超人_對話招式圖集01.png)

## 正式採用：新版漫畫三語對話招式01

使用者已通過驗收。三角色各一張PNG母檔＋同名無損WebP；舊SVG已移入備案。詳見brave_guy_character-art.json。

### AR-024 教學大樓試走底圖

[指定 PNG 母檔](../source/pic/scene/map_1-1/brave_guy_scene02_campus-route-detail.png) 和 [無損 WebP](../runtime/stage-art/brave_guy_scene02_campus-route-detail.webp) 均為 1122 × 1402，解碼為 RGBA 後 SHA-256 前 16 碼均為 `88482605dbb3969f`。使用於 1-1 的 campus 預覽。[同機位學生比例稿](../_alternate/campus-route/brave_guy_scene02_student-study-detail.png) 為 780 × 1688，保存在備選素材區。

### AR-025 教學大樓四區高清試走底圖與動態遮罩

- [來源資料夾](../source/pic/scene/map_1-1/) 中的 `brave_guy_scene02_campus-hd-{nw,ne,sw,se}.png` 為四張獨立重繪母檔，每張 1134 × 1387。AR-024 原畫供拼接定位與製作遮罩。
- [執行素材](../runtime/stage-art/) 使用同名的四張無損 WebP，每張 1049 × 1302。每邊含 16 像素相鄰取樣。全圖可見內容為 2034 × 2540。
- [動態遮罩](../runtime/stage-art/brave_guy_scene02_campus-motion.png) 為 561 × 701 無損 RGB PNG，紅色控制水面覆蓋，綠色控制植物，藍色記錄河道斜率。[原有花瓣圖集](../runtime/stage-art/painted_1-1_fx.webp) 提供左上格供落花使用。

### AR-026 全場景視覺稿

15 張新繪全圖原稿，包含場景尺寸、檔名、SHA-256 與備選位置。[全關素材紀錄](brave_guy_ar026_stage_visuals.md)
