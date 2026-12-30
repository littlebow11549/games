# 美術需求單（給 GPT）

[AR-SR17／18／20 天際行者｜四城七區、雙招、空中挑戰、衝刺與手機精修](2026-12-30_skybound-riders_world.md)

[AR-SR16、20.7／20.8 天際行者｜十招、五道具、金色流星與加速效果](2026-12-30_skybound-riders_speed.md)

[AR-SR15 天際行者｜四城全圖、市區詳圖、大世界及七區飛行圖](2026-12-30_skybound-riders_atlas.md)

[AR-SL02 巔峰極限｜無字圖示、直橫插畫與繁英日字標](2026-12-30_summit-limit.md)

[AR-SH16 巨鯊狂襲｜遊戲中心入口與三語字標](2026-12-30_shark-rush_hub.md)

[AR-028a 勇氣超人｜BG-08 序章重製，M64 已核准](2026-12-04_brave-guy_route-cinematics.md)

[AR-122 天際行者｜五人已綁骨，三檔遊戲模型與九動作](2026-12-29_skybound-riders_characters.md) · [收件](../handoffs/2026-12-30-skybound-tripo-raw-v1.md)

[AR-SR01 天際行者｜入口與飛行美術](2026-12-29_skybound-riders.md)

[AR-119 無盡之戰｜石破正式更新](2026-12-29_endless-war_revision3.md)

[AR-118 無盡之戰：三維場景材質](2026-12-29_endless-war_surfaces.md)

[AR-117 無盡之戰：過場成年石破與戰鬥美術複核](2026-12-29_endless-war_consistency.md)

[AR-076 無盡之戰：守護獸 3D 模型 5 隻](2026-12-25_war-guardian-beasts.md)

[AR-073 無盡之戰：六位角色的守護獸魔法陣](2026-12-25_war-magic-circles.md)

[AR-070 星之旅途改版方向圖：戰鬥、驛站、招募](2026-12-25_star-journey-direction.md)

[AR-069 抽獎遊戲補件：字標、音樂、慶祝動作、挖寶提示](2026-12-25_event-games-fixes.md)

[AR-068 無盡之戰 3-1 雷暴浮城環境音（模型已完成）](2026-12-25_endless-war_stormfloat.md)

[AR-067 衝啊小巴隊長：宇宙魔幻水晶篇 Logo 與藝術字（三批原稿已交付待驗收）](2026-12-24_pug-crystal-crew-lettering.md)

[AR-063 遊戲中心美術升級、分類標籤與五款抽獎遊戲](2026-12-23_game-center_refresh.md)

[星之旅途 25-6／ART-10 怪物角色設計](star-journey-monsters-art10.md)
[星之旅途 25-5 遠征十區場景](star-journey-expedition-25e.md)

[星之旅途 ART-09a 行軍與出招](star-journey-combat-r61.md)

[星之旅途・34d-1 三界星路](star-journey-world-map.md)

[星之旅途・13b 四職武器與防具](2026-12-21-star-journey-armory.md)

[星之旅途・17b 隊員庫與驛站圖示同批審稿](2026-12-21-star-journey-expansion.md)

[星之旅途・17a 全角色等尺寸重繪](2026-12-21-star-journey-redraw.md)

[星之旅途・十一種卡面與遊戲專用美術](2026-12-15-star-journey-r2-illustrations.md)

[星之旅途・驛站補給與副本選圖](2026-12-15-star-journey-expeditions.md)

[AR-062 第四款星之旅途・確認期方向稿、看板娘圖示、入口橫幅與字標](2026-12-14-idle-party-keyframes.md)

所有要請 GPT 製作的美術需求都放在這個資料夾。本頁只規範美術交件，中央統籌、程式與整合另依接手指南。

## GPT 的工作方式
接手製作（不只美術）時，先讀 [GPT 接手指南](../GPT_TAKEOVER.md)：模塊式製作、遊戲總監審核與製作流程。

1. 先依[部門技能檢查](../GAME_DEV_PROCESS.md#department-skills)核對美術收檔部與需求來源部門，再讀下方「需求清單」，找狀態為 **待製作** 的需求單，打開閱讀全文與附件。
2. 照需求單製作，檔名、尺寸、存放資料夾都照需求單寫的。
3. 交付：
   - 把圖片 commit 到需求單寫的資料夾，推到 `claude/fervent-ride-4h0vjm` 分支。不要另開分支，也不要改放 `_alternate/`；試稿也直接放在交付資料夾，狀態由下表標示。
   - 在該需求單最下方加一段「交付紀錄」，寫明：日期、檔名、尺寸、自我檢查結果、和需求不同或做不到的地方。
   - 把下表的狀態改成 **已交付待檢查**。
4. 交付後由中央安排規格檢查和遊戲總監審核，通過後再送使用者驗收。

## 規則
- 不要覆蓋或刪除既有圖片。要重做就用新檔名加 `_v2`、`_v3`。
- 執行美術單時不改程式碼或其他需求單。程式接入另走對應部門。
- 需求單寫的「禁止」項目（文字、角色、浮水印等）一律遵守。
- 看不懂或做不到的，寫在交付紀錄裡，不要自己猜一個替代方案交差。

## 需求清單

《無盡之戰》從設定冊核對五張需求單。AR-030 另附第 33 頁的繁中、英文與日文暫譯主標誌。AR-031 收錄 24 份人物檔案的獨立設定冊與可編輯文字。各單的「V2 修訂稿」列有當版圖檔，V1 交付紀錄留於其後。[完整視覺設定冊](../../03_endless_war/artbook/endless_war_visual_setting_book_v2.pdf) · [全角色人物設定冊 PDF](../../03_endless_war/artbook/endless_war_character_dossiers_v2.pdf) · [可編輯人物設定 Markdown](../../03_endless_war/artbook/endless_war_character_dossiers_v2.md) · [V2 檔案與校驗清單](../../03_endless_war/assets/records/endless_war_art_delivery_v2_2026-12-10.csv)

手繪地圖需求（AR-003～AR-018）共用 [painted-map-common.md](painted-map-common.md)，先讀它。各需求單彼此獨立，可以平行製作、任意順序交付。

| 編號 | 遊戲 | 內容 | 狀態 | 需求單 | 交付資料夾 |
|---|---|---|---|---|---|
| AR-001 | 勇氣超人 | 全 15 關場景概念圖 | 已交付，使用者已驗收 | [record57](../../02_brave_guy/assets/records/brave_guy_record57_scene_upgrade_brief.md) | `02_brave_guy/assets/source/pic/scene/` |
| AR-002 | 勇氣超人 | 1-1 手繪地圖：側廊 2 張＋全部遮罩（底圖用第一版試稿） | **檢查完成，已接進遊戲預覽，待使用者驗收** | [2026-12-03_brave-guy_1-1-painted-map.md](2026-12-03_brave-guy_1-1-painted-map.md) | `02_brave_guy/assets/source/pic/scene/map_1-1/` |
| AR-003 | 勇氣超人 | 1-0 宿舍房間 手繪地圖：2 間房＋遮罩 | **檢查完成，已接進遊戲預覽，待使用者驗收** | [2026-12-03_brave-guy_1-0-painted-map.md](2026-12-03_brave-guy_1-0-painted-map.md) | `02_brave_guy/assets/source/pic/scene/map_1-0/` |
| AR-004 | 勇氣超人 | 1-2 籃球場 手繪地圖：3 間房＋遮罩 | **已接進遊戲預覽，待使用者驗收** | [2026-12-03_brave-guy_1-2-painted-map.md](2026-12-03_brave-guy_1-2-painted-map.md) | `02_brave_guy/assets/source/pic/scene/map_1-2/` |
| AR-005 | 勇氣超人 | 1-3 教官室與司令台 手繪地圖：3 間房＋遮罩 | **已接進遊戲預覽，待使用者驗收** | [2026-12-03_brave-guy_1-3-painted-map.md](2026-12-03_brave-guy_1-3-painted-map.md) | `02_brave_guy/assets/source/pic/scene/map_1-3/` |
| AR-006 | 勇氣超人 | 1-4 校門口 手繪地圖：1 間房＋遮罩 | **已接進遊戲預覽，待使用者驗收** | [2026-12-03_brave-guy_1-4-painted-map.md](2026-12-03_brave-guy_1-4-painted-map.md) | `02_brave_guy/assets/source/pic/scene/map_1-4/` |
| AR-007 | 勇氣超人 | 2-1 黑森林 手繪地圖：3 間房＋遮罩 | **已接進遊戲預覽，待使用者驗收** | [2026-12-03_brave-guy_2-1-painted-map.md](2026-12-03_brave-guy_2-1-painted-map.md) | `02_brave_guy/assets/source/pic/scene/map_2-1/` |
| AR-008 | 勇氣超人 | 2-2 夜晚的村落 手繪地圖：2 間房＋遮罩 | **已接進遊戲預覽，待使用者驗收** | [2026-12-03_brave-guy_2-2-painted-map.md](2026-12-03_brave-guy_2-2-painted-map.md) | `02_brave_guy/assets/source/pic/scene/map_2-2/` |
| AR-009 | 勇氣超人 | 3-0 加班的辦公桌 手繪地圖：1 間房＋遮罩 | **已接進遊戲預覽，待使用者驗收** | [2026-12-03_brave-guy_3-0-painted-map.md](2026-12-03_brave-guy_3-0-painted-map.md) | `02_brave_guy/assets/source/pic/scene/map_3-0/` |
| AR-010 | 勇氣超人 | 3-1 一樓大廳與打卡機 手繪地圖：3 間房＋遮罩 | **已接進遊戲預覽，待使用者驗收** | [2026-12-03_brave-guy_3-1-painted-map.md](2026-12-03_brave-guy_3-1-painted-map.md) | `02_brave_guy/assets/source/pic/scene/map_3-1/` |
| AR-011 | 勇氣超人 | 3-2 開放式辦公室與茶水間 手繪地圖：3 間房＋遮罩 | **已接進遊戲預覽，待使用者驗收** | [2026-12-03_brave-guy_3-2-painted-map.md](2026-12-03_brave-guy_3-2-painted-map.md) | `02_brave_guy/assets/source/pic/scene/map_3-2/` |
| AR-012 | 勇氣超人 | 3-3 會議室 手繪地圖：2 間房＋遮罩 | **已接進遊戲預覽，待使用者驗收** | [2026-12-03_brave-guy_3-3-painted-map.md](2026-12-03_brave-guy_3-3-painted-map.md) | `02_brave_guy/assets/source/pic/scene/map_3-3/` |
| AR-013 | 勇氣超人 | 3-4 客服部與匿名留言板 手繪地圖：2 間房＋遮罩 | **已接進遊戲預覽，待使用者驗收** | [2026-12-03_brave-guy_3-4-painted-map.md](2026-12-03_brave-guy_3-4-painted-map.md) | `02_brave_guy/assets/source/pic/scene/map_3-4/` |
| AR-014 | 勇氣超人 | 3-5 頂樓老闆辦公室 手繪地圖：2 間房＋遮罩 | **已接進遊戲預覽，待使用者驗收** | [2026-12-03_brave-guy_3-5-painted-map.md](2026-12-03_brave-guy_3-5-painted-map.md) | `02_brave_guy/assets/source/pic/scene/map_3-5/` |
| AR-015 | 勇氣超人 | 3-6 財務部與年終帳 手繪地圖：3 間房＋遮罩 | **已接進遊戲預覽，待使用者驗收** | [2026-12-03_brave-guy_3-6-painted-map.md](2026-12-03_brave-guy_3-6-painted-map.md) | `02_brave_guy/assets/source/pic/scene/map_3-6/` |
| AR-016 | 勇氣超人 | 3-7 跨部門與甩鍋會議 手繪地圖：3 間房＋遮罩 | **已接進遊戲預覽，待使用者驗收** | [2026-12-03_brave-guy_3-7-painted-map.md](2026-12-03_brave-guy_3-7-painted-map.md) | `02_brave_guy/assets/source/pic/scene/map_3-7/` |
| AR-017 | 勇氣超人 | 4-1 董事長室 手繪地圖：1 間房＋遮罩 | **已接進遊戲預覽，待使用者驗收** | [2026-12-03_brave-guy_4-1-painted-map.md](2026-12-03_brave-guy_4-1-painted-map.md) | `02_brave_guy/assets/source/pic/scene/map_4-1/` |
| AR-018 | 勇氣超人 | 各主題飄落物圖集 6 張 | **已接入（6 張全部使用），待使用者驗收** | [2026-12-03_brave-guy_fx-atlases.md](2026-12-03_brave-guy_fx-atlases.md) | `02_brave_guy/assets/source/pic/scene/fx/` |
| AR-019 | 勇氣超人 | 手繪地圖第一批修改：接縫統一、2-1 封閉區、3-1 補死路、3-0 方向重畫 | **檢查完成，已接進遊戲預覽，待使用者驗收** | [2026-12-03_brave-guy_painted-map-seam-fix.md](2026-12-03_brave-guy_painted-map-seam-fix.md) | 各關原資料夾（覆蓋原檔） |
| AR-020 | 勇氣超人 | 3-0 主管桌轉 180°（背靠北牆、面向辦公室） | **檢查完成，已接進遊戲預覽，待使用者驗收** | [2026-12-03_brave-guy_3-0-desk-facing.md](2026-12-03_brave-guy_3-0-desk-facing.md) | `02_brave_guy/assets/source/pic/scene/map_3-0/` |
| AR-021 | 勇氣超人 | 3D 辦公室角落手繪貼圖 13 張（試做） | **待製作** | [2026-12-04_brave-guy_3d-office-textures.md](2026-12-04_brave-guy_3d-office-textures.md) | `02_brave_guy/assets/source/pic/scene/tex_office/` |
| AR-022 | 勇氣超人 | 1-1 水渠旁溫室實機疊畫 | 已交付，待確認方向 | [需求與底圖](2026-12-04_brave-guy_1-1-greenhouse-paintover.md) | `02_brave_guy/assets/_alternate/` |
| AR-023 | 勇氣超人 | 1-1 全關地圖、角色比例及模組拼裝 | 全圖、比例圖及構建規劃已交付，待搭樣段 | [完整關卡規劃](2026-12-04_brave-guy_1-1-campus-map.md) | `02_brave_guy/assets/_alternate/` |
| AR-024 | 勇氣超人 | 1-1 全圖近景細節重繪 | 已交付，接入 1-1 預覽 | [需求](2026-12-04_brave-guy_1-1-campus-detail.md) | `02_brave_guy/assets/source/pic/scene/map_1-1/` |
| AR-025 | 勇氣超人 | 1-1 四區高清無縫底圖 | 已接入 1-1 預覽，四邊無縫驗證通過 | [需求](2026-12-04_brave-guy_1-1-hd-tiles.md) | `02_brave_guy/assets/source/pic/scene/map_1-1/` |
| AR-026 | 勇氣超人 | 全 16 關完整視覺、分區規劃 | 全圖已交付，待使用者審稿 | [需求與各關構圖](2026-12-04_brave-guy_all-stage-visuals.md) | `02_brave_guy/assets/_alternate/stage-map-review/` |
| AR-027 | 勇氣超人 | 全 16 關高清拼貼與可玩場景 | 已接入一般入口 | [製作規格](2026-12-04_brave-guy_stage-hd-production.md) | [成品與驗證](../handoffs/2026-12-04-brave-guy-illustrated-production.md) |
| AR-028 | 勇氣超人 | 依正式地圖與實際 Boss 落點重製過場 | 已完成 | [場景與鏡頭規格](2026-12-04_brave-guy_route-cinematics.md) | `02_brave_guy/assets/source/pic/cinematics/` |
| AR-029 | 勇氣超人 | 16 關前景遮擋與門洞 | 已接入一般入口 | [製作規格](2026-12-08_brave-guy_foreground.md) | [逐關對照](../handoffs/2026-12-08-brave-guy-foreground.md) |
| AR-030 | 無盡之戰 | 3 張風格示意：主選單、戰鬥畫面、相柳首領戰（確認期，只鎖畫風） | **V2 待使用者驗收** | [需求](2026-12-10_endless-war_style-samples.md) | `03_endless_war/assets/source/pic/style/` |
| AR-031 | 無盡之戰 | 人物視覺設定集 10 張（6 位可操作角色、終極變身、白崇、嚴烈、院長司鏡） | **V2 待使用者驗收** | [需求](2026-12-10_endless-war_character-sheets.md) | `03_endless_war/assets/source/pic/sheet/` |
| AR-032 | 無盡之戰 | 巨獸與神祇設定集 8 張（五區首領、藏鏡者、混沌古神群、小型敵人） | **V2 待使用者驗收** | [需求](2026-12-10_endless-war_beast-sheets.md) | `03_endless_war/assets/source/pic/sheet/` |
| AR-033 | 無盡之戰 | 場景視覺設定集 13 張（六區主視覺與素材表、訓練所） | **V2 待使用者驗收** | [需求](2026-12-10_endless-war_scene-concepts.md) | `03_endless_war/assets/source/pic/concept/` |
| AR-034 | 無盡之戰 | 專輯新曲封面 3 張（青铜之钟、實惟帝江也、逆神之意） | **V2 待使用者驗收** | [需求](2026-12-10_endless-war_new-covers.md) | `03_endless_war/assets/source/pic/reference/` |
| AR-035 | 無盡之戰 | 聯邦菁英與未來角色精靈各八種 | 檢查完成待驗收 | [需求](2026-12-10_endless-war_spirit-expansion.md) | 角色設定原圖與圖鑑 |
| AR-037 | 無盡之戰 | 遊戲介面 | 初稿待驗收 | [需求](2026-12-10_endless-war_interface.md) | 原型與視覺設定冊 |
| AR-038 | 無盡之戰 | 載入畫面 | 初稿待驗收 | [需求](2026-12-10_endless-war_loading.md) | 原型與視覺設定冊 |
| AR-036 | 無盡之戰 | Tripo 角色模型、綁骨與動作（6 位可操作角色、神焰・畢方、巨靈畢方、3 位劇情 NPC） | 恢復製作（未定案項目照單內註記等待） | [需求](2026-12-10_endless-war_tripo-characters.md) | `03_endless_war/assets/runtime/models/characters/` |
| AR-039 | 無盡之戰 | Tripo 巨獸、古神與敵人模型（6 首領、古神、小怪、獵獸部隊） | [四獸遊戲模型與六動作已設為正式預設](../handoffs/2026-12-26-endless-war-tripo4-runtime.md)，其餘見單內 | [需求](2026-12-10_endless-war_tripo-beasts.md) | `03_endless_war/assets/runtime/models/` |
| AR-040 | 無盡之戰 | 介面量產（技能圖示、精靈祝福卡、世界地圖、HUD 零件、巨獸決戰 HUD 等） | 🔴 最優先：2026-12-11 追加全套介面美術 28 項（標題、設定、暫停、HUD、結算、巨獸決戰），附實機截圖；精靈祝福 8 張卡面與 8 款圖示已交付待檢查；世界地圖兩態與六區節點已交付待檢查；設定、暫停與戰鬥介面 12 張切件已交待驗收 | [需求](2026-12-10_endless-war_ui-production.md) | `03_endless_war/assets/source/pic/ui/`、`icons/` |
| AR-041 | 無盡之戰 | 靈相與特效貼圖 | 恢復製作（未定案項目照單內註記等待） | [需求](2026-12-10_endless-war_vfx-textures.md) | `03_endless_war/assets/source/pic/fx/` |
| AR-042 | 無盡之戰 | 劇情立繪與過場插畫 24 張 | 追加插敘 13 張已交付待檢查，追加片尾與崑崙空景 2 張、真結局動態分鏡已接入，待 DOT 成片 | [需求](2026-12-10_endless-war_story-art.md) | `03_endless_war/assets/source/pic/cinematics/` |
| AR-043 | 無盡之戰 | 巨獸決戰概念與場地 6 場 | 恢復製作（2026-12-11 玩法定案：橫式側視對峙，先交第 1 場）| [需求](2026-12-10_endless-war_kaiju-battle.md) | `03_endless_war/assets/source/pic/concept/` |
| AR-044 | 無盡之戰 | 設定冊 V2 修訂（7 件退回、17 件小修）與巨靈畢方、神焰・畢方、尺度表設定（遊戲總監審核結果） | 六張人物舊版面與四件小修已入冊待複審；衛焰喊招按使用者原圖定案，獨立字效待原線交件 | [需求](2026-12-10_endless-war_art-revisions.md) | 原資料夾，版本號加一 |
| AR-045 | 無盡之戰 | 遊戲配樂（Suno，純演奏可循環；OP、ED 有人聲）| **已查原檔 39 個、現行音訊目錄38首均標已交付；不重生，待音訊部驗收／更新紀錄** | [需求](2026-12-11_endless-war_suno-music.md) | `03_endless_war/assets/source/music/` |
| AR-046 | 無盡之戰 | 切片關卡 1-1、1-2 視覺母圖（總覽、遊戲鏡頭圖、拆件表）與 Tripo 場景 | 待製作 | [需求](2026-12-10_endless-war_level-masters-slice.md) | `03_endless_war/assets/source/pic/level/`、`assets/source/model/scenes/` |
| AR-047 | 無盡之戰 | 遊戲配樂封面 32 張（3 首新作沿用原封面）（Suno 上傳用，對應 AR-045） | **32／32 PNG 已在原稿目錄，總監修改與最終驗收待核對，不重生** | [需求](2026-12-11_endless-war_music-covers.md) | `03_endless_war/assets/source/pic/reference/music-covers/` |
| AR-048 | 無盡之戰 | 切片 1-1、1-2 與開始遊戲音效 55 條 | **55項目錄38已交、17個原WAV齊而runtime未接；依AR-092/094新Suno規則排後，待使用者調整。暫不生成** | [需求](2026-12-11_endless-war_sfx-slice.md) | `03_endless_war/assets/source/sfx/` |
| AR-049 | 無盡之戰 | 巨獸決戰過場動畫（即夢；先做第 1 場 14 支） | **首戰依12/12改定4支大小招，4支 runtime 皆存在；後續場次及影片原稿另核對，不重做14支舊規格** | [需求](2026-12-11_endless-war_kaiju-cutscenes.md) | `03_endless_war/assets/source/video/kaiju/` |
| AR-050 | 無盡之戰 | 各關主視覺（標題左右滑動選關的背景，1-2～5-2 共 9 張；1-1 沿用已定案圖） | **十關已交付待檢查**（1-1 沿用、1-2 既有，2-1 至 5-2 本批補齊） | [需求](2026-12-11_endless-war_stage-keyart.md) | `03_endless_war/assets/source/pic/keyart/` |
| AR-051 | 無盡之戰 | 缺失美術補單（總監盤點）：副本互動物件 12 件、1-1 首領小型巨獸模型、敵方攻擊特效、敵人血條與狀態小標、我方範圍貼花、傷害數字 | **D 段血條 V2、狀態 V3 已接入戰鬥審稿，待驗收**；B 段三視圖已交待審，模型待審圖後製作；C 段四組敵方攻擊動畫、E 段四組地面貼花均已交付待檢查；F 段戰鬥數字與巨獸轉向圖已交待檢查，A 段依原單 | [需求](2026-12-11_endless-war_missing-art.md) | `03_endless_war/assets/source/`（各段另寫） |
| AR-052 | 無盡之戰 | 第二區起角色建模與動作分批，含礦工群組提案 | **嚴烈／礦工四視圖已通過，3D 已核准點數並發 AR-112（2026-12-28）；夔、狍鴞、石破已正式上線**。燭龍／核心守衛四視圖隨AR-103已通過；其他沿用 AR-036／039，不重複計件 | [分批單](2026-12-12_endless-war_model-waves.md) · [派工表](2026-12-12_endless-war_model-waves.csv) | `03_endless_war/assets/runtime/models/` |
| AR-053 | 無盡之戰 | 深海神殿石坪、遠廊、相柳過渡立繪 | g5 接入 | [第 48 頁比對](2026-12-13_endless-war_tidal-floor.md) | `03_endless_war/assets/runtime/bg/` |
| AR-054 | 無盡之戰 | 第一章中央車站與反應爐街區材質 | g8 已接入，待使用者驗收 | [第 47 頁比對](2026-12-13_endless-war_city-materials.md) | `03_endless_war/assets/runtime/bg/` |
| AR-055 | 無盡之戰 | 六場巨靈決戰 2D 分層與隱藏關雙形態 | g8 已接入，待使用者驗收 | [場景與角色](2026-12-13_endless-war_kaiju-layers.md) | `03_endless_war/assets/source/pic/concept/` |
| AR-056 | 無盡之戰 | 迷宮場外景物 | h0 已接入，待使用者驗收 | [四區景物](2026-12-13_endless-war_districts.md) | `03_endless_war/assets/runtime/bg/` |
| AR-057 | 無盡之戰 | 鏡淵雙變身 | 已接入待使用者驗收 | [破鏡與護翼](2026-12-13_endless-war_mirror-crossing.md) | `03_endless_war/assets/review/chapters/` |
| AR-058 | 無盡之戰 | 六人技能與合力圖示 | a3 預覽已接入，待玩家驗收 | [圖示規格](2026-12-14_endless-war_skills.md) | `03_endless_war/assets/source/pic/icons/` |
| AR-063 | 遊戲中心 | 整體美術、分類標籤、五款抽獎遊戲 icon／橫幅／字標，共 58 張 | **第三批停做，由 AR-064 取代；生存轉盤繁中 V2 已套用** | [需求單](2026-12-23_game-center_refresh.md) | `assets/source/pic/hub-refresh/` |
| AR-064 | 遊戲中心 | 六款首屏主視覺重做、星之旅途英日字標，共 14 張 | **14 張已收圖並套用** | [需求單](2026-12-23_game-center_stage-art.md) | `assets/source/pic/hub-stage/` |
| AR-065 | 遊戲中心 | 喵來神掌上架：手機／電腦主視覺、icon 底圖、日文字標，共 4 張 | **4／4 已收圖，已套用** | [需求單](2026-12-23_game-center_meow-palm.md) | `assets/source/pic/hub-stage/`、`assets/source/pic/hub-refresh/` |
| AR-066 | 記憶水晶、抽獎活動 | 3D 角色：太空巴哥、兔比、聖誕女孩（設定圖、模型、骨架、動作） | **小巴三段重製、兔比和聖誕女孩代表動作已交影片待認可；使用者指定 Tripo 綁骨與嘴部驗證，點數待核准** | [需求單](2026-12-24_3d-characters.md) | 見單內第 6 節 |
| AR-067 | 衝啊小巴隊長 | 三語系列字標、篇名牌、遊戲藝術字 | **標準字與藝術字已換正式版（2026-12-26 使用者核准）；日文名稱待校對** | [需求單](2026-12-24_pug-crystal-crew-lettering.md) | 見單內 |
| AR-068 | 無盡之戰 | 雷暴浮城5個環境音 | **五音效舊候選已歸檔，新音訊規則前原創非Suno；排後待調整，未正式接入** | [需求單](2026-12-25_endless-war_stormfloat.md) | `03_endless_war/assets/source/sfx/` |
| AR-069 | 抽獎活動 | 兩款中文字標、挖寶光、生存轉盤配樂、守衛兩種動作 | **第1、2項字標與挖寶光已交，守衛改做 3D（AR-100），關鍵姿勢當動作參考，不補連續圖；配樂排後待音訊規則調整** | [需求單](2026-12-25_event-games-fixes.md) | `assets/source/event-fixes/` |
| AR-070 | 星之旅途 | 改版方向圖：戰鬥、驛站、招募，各兩種方向 | **戰鬥 B V2 已獲認可，AR-077 04/10 V2＋02 V6先保留** | [需求單](2026-12-25_star-journey-direction.md) | `04_idle_party/assets/source/pic/reference/direction-02/` |
| AR-071 | 勇氣超人 | 新視角精細 3D 主體 21 組（金庫門、村屋、看台等） | **第1批設定圖已通過；金庫門已上正式版，村屋、看台 2026-12-28 換正式版（`?props=old` 退回）；P04–P21 18/18組設定圖已交齊，P04–P09 使用者 2026-12-28 通過，依設定圖建模中（P04、P08、P09 2026-12-28 換正式版，`?props=old` 退回；P05～P07、P10～P21 同日換正式版，21 組全部完成）；P10–P21 使用者 2026-12-28 也通過，排在後面建模** | [需求單](2026-12-25_brave-guy-eye-view-props.md) | `02_brave_guy/assets/source/3d/eye-view/` |
| AR-072 | 勇氣超人 | 新視角細緻貼圖 82 張（牆、地、窗景、天花板、飾條、植物、天空、道具材質） | **82/82 專用貼圖原稿及 3 補充圖完成；16 關正式接入 V2（20261228sceneart2），Chrome 16/16通過，可 `?sceneArt=old` 回退** | [需求單](2026-12-25_brave-guy-eye-textures.md) | `02_brave_guy/assets/source/pic/eye-view/` |
| AR-076 | 無盡之戰 | 守護獸 3D 模型 5 隻（夔、九尾狐、燭龍、文鰩、旋龜），共鳴技變身用 | **五款全部正式變身（2026-12-28）** | [2026-12-25_war-guardian-beasts.md](2026-12-25_war-guardian-beasts.md) | `03_endless_war/assets/source/3d/guardian/` |
| AR-091 | 全部 | GUI 升級總表與共通規則，一款一份需求單（AR-077 到 AR-090） | **AR-077 星之旅途 V7 正式接入並已驗證上線（R6.6.2-gui7p1）；AR-078～090 共13款首輪總覽已交；AR-085 V5簡潔七圖示、AR-090 V2修正均已接入並驗證獨立公網預覽，待使用者認可；其餘逐款認可後才拆件** | [總表](gui-2026/README.md) | 各款自訂 |
| AR-077 | 星之旅途 | GUI 全局升級，12 頁 | **V7 已認可並接入正式遊戲（R6.6.2-gui7p1）；五導覽＋17控制素材正式使用，Chrome 已驗收主要流程；其餘獨立元件／模型延後** | [需求單](gui-2026/AR-077_star-journey.md) | `games：04_idle_party/assets/source/pic/gui_v2/` |
| AR-078 | 勇氣超人 | GUI 全局升級，8 頁 | **已接入正式版（2026-12-26；`?ui=old` 看回舊版）** | [需求單](gui-2026/AR-078_brave-guy.md) | `games：02_brave_guy/assets/source/pic/gui_v2/` |
| AR-079 | 無盡之戰 | GUI 全局升級，13 頁 | **廢案（使用者 2026-12-28 指示）：不接入、不再修改，原稿只留存檔** | [需求單](gui-2026/AR-079_endless-war.md) | `games：03_endless_war/assets/source/pic/gui_v2/` |
| AR-080 | 衝啊小巴隊長 | GUI 全局升級，6 頁 | **五章 60 關地圖美術全部上線（2026-12-26），另含七道具、共用數字、「單獨挑戰」三顆按鈕；點擊連鎖與平衡後步數已正式上線；獨立 GUI 元件 v1（58 張）已正式上線** | [需求單](gui-2026/AR-080_pug-crew.md) | `games：01_memory_crash/crew/assets/source/pic/gui_v2/` |
| AR-081 | 記憶水晶 | GUI 全局升級，6 頁 | **先不做：遊戲已由衝啊小巴隊長取代，總覽保留、不拆元件（2026-12-27）** | [需求單](gui-2026/AR-081_memory-crash.md) | `games：01_memory_crash/assets/source/pic/gui_v2/` |
| AR-082 | 遊戲中心 | GUI 全局升級，3 頁 | **不換：使用者 2026-12-28 決定維持現行正式版；元件與 `?gui=ar082` 預覽保留，不再推進** | [需求單](gui-2026/AR-082_game-center.md) | `games：assets/source/pic/gui_v2/` |
| AR-083 | 聖誕星願 | GUI 全局升級，3 頁 | **已接入正式版（2026-12-26）** | [需求單](gui-2026/AR-083_christmas-star.md) | `cms_system：event/20261204_christmas_star/assets/source/gui_v2/` |
| AR-084 | 魔幻卡包 | GUI 全局升級，3 頁 | **已接入正式版（2026-12-26）** | [需求單](gui-2026/AR-084_card-pack.md) | `cms_system：event/20261118_card_pack/assets/source/gui_v2/` |
| AR-085 | 幸運轉盤 | GUI 全局升級，3 頁 | **已接入正式版，含 V5 圖示與按下狀態（2026-12-26）** | [需求單](gui-2026/AR-085_lucky-wheel.md) | `cms_system：event/20261111_lucky_wheel/assets/source/gui_v2/` |
| AR-086 | 生存轉盤 | GUI 全局升級，3 頁 | **已接入正式版，含 3D 守衛（2026-12-26）** | [需求單](gui-2026/AR-086_survival-spin.md) | `cms_system：event/20261111_survival_spin/assets/source/gui_v2/` |
| AR-087 | 狗狗波特的驚喜 | GUI 全局升級，4 頁 | **已接入正式版，含新隱藏寶箱（2026-12-26）** | [需求單](gui-2026/AR-087_porters-surprise.md) | `cms_system：event/20261222_porters_surprise/assets/source/gui_v2/` |
| AR-088 | 喵來神掌 | GUI 全局升級，5 頁 | **已接入正式版（2026-12-26）** | [需求單](gui-2026/AR-088_meow-palm.md) | `cms_system：event/20261223_meow_palm/source/images/meow_palm_SRC069_gui_v2/` |
| AR-089 | 沙漠寶箱 | GUI 全局升級，3 頁 | **已接入正式版（2026-12-26）** | [需求單](gui-2026/AR-089_desert-genie.md) | `cms_system：event/20261118_blind_box/assets/source/gui_v2/` |
| AR-090 | 甜點王國 | GUI 全局升級，3 頁 | **已接入正式版，含 600×900 獎卡框（2026-12-26）** | [需求單](gui-2026/AR-090_sweet-kingdom.md) | `cms_system：event/20261202_sweet_kingdom/assets/source/gui_v2/` |
| AR-075 | 勇氣超人 | 16 關場景貼圖增強與氛圍升級：32 張目標畫面、36 張氛圍素材，參考波特與喵來神掌 | **全16關：32/32目標圖、36/36氛圍素材及3裂光圖齊，正式接入 V2；Chrome 16進場+14實際Boss通過，0點，保留舊版**；3-6 財務部另照目標圖重做，[對照與差距](../handoffs/2026-12-28-brave-3-6-treasury.md)；1-2 籃球場另調夕陽與地面，[對照與差距](../handoffs/2026-12-28-brave-1-2-court.md) | [需求單](2026-12-25_brave-guy-atmosphere.md) | `02_brave_guy/assets/source/pic/atmosphere/` |
| AR-073 | 無盡之戰 | 六位角色的守護獸魔法陣，每組外環與獸紋各 1 張，共 12 張，黑底灰階 | **C1 第3版（特效組程式繪製）已上線；C2～C6 同樣由特效組繪製，已設為正式預設。不需再製圖** | [2026-12-25_war-magic-circles.md](2026-12-25_war-magic-circles.md) | `03_endless_war/assets/source/pic/magic-circles/` |
| AR-074 | 全部遊戲 | 全角色動作與技能特效重製：先做小巴隊長、勇氣超人、衛焰、霓嵐四個代表樣 | **小巴三段代表動作檢查完成待使用者驗收，待機幅度建議加大，眼皮待精修；不做其餘直到代表樣通過** | [總單](2026-12-25_motion-and-skill-fx.md) | 見單內第 7 節 |
| AR-092 | 全部 | 音訊統合總表（第二版）：Suno 與使用者提供的保留，其餘重做 | **第二版；AR-093 全款候選已生成，其餘各款依序另報點數** | [總表](audio-2026/README.md) | 各單自訂 |
| AR-093 | 勇氣超人 | 音樂 37 首重做，熱血搖滾加 trance；合成音效重做，使用者提供的保留 | **37配樂/41音效已選；首批11首FLAC歸檔，全部接成預覽待試聽；第二批待下月額度** | [需求單](audio-2026/AR-093_brave-guy.md) | 見需求單 |
| AR-094 | 無盡之戰 | 舊音重混的音效重做，配樂與使用者提供的保留 | **排後，等使用者說開始** | [需求單](audio-2026/AR-094_endless-war.md) | 見需求單 |
| AR-095 | 星之旅途 | 配樂 5 首與揭曉音重做 | **排後，等使用者說開始** | [需求單](audio-2026/AR-095_star-journey.md) | 見需求單 |
| AR-096 | 記憶水晶、小巴隊長 | 音樂與音效重做，先確認配樂來源 | **小巴五首專屬配樂及統一封面定案、已收錄合輯，下載待額度；記憶水晶與音效原順序排後** | [需求單](audio-2026/AR-096_memory-crash.md) | 見需求單 |
| AR-097 | 轉盤、聖誕等六款活動 | 兩款轉盤與聖誕星願的音效重做，其餘三款整套保留 | **排後，等使用者說開始** | [需求單](audio-2026/AR-097_events.md) | 見需求單 |
| AR-098 | 狗狗波特 | 開獎音效 11 個重做，其餘保留 | **排後，等使用者說開始** | [需求單](audio-2026/AR-098_porter.md) | 見需求單 |
| AR-099 | 喵來神掌 | 音效 19 個重做，配樂與使用者提供的保留 | **排後，等使用者說開始** | [需求單](audio-2026/AR-099_meow-palm.md) | 見需求單 |
| AR-100 | 生存轉盤 | 守衛 3D 角色：模型、骨架、10 段動作 | **已接入正式版（2026-12-26）** | [需求單](2026-12-25_survival-guard-3d.md) | 見單內第 6 節 |
| AR-101 | 星之旅途 | 首發四人 Q 版 3D 角色：陶阿圓、貝恩霍夫、岑向野、溫小扣 | **陶阿圓 2/2 設定圖已交候選（AR-110 第 4 項，待認可；Tripo 扣點未核准）** | [需求單](2026-12-25_star-journey-heroes-3d.md) | 見單內第 6 節 |
| AR-103 | 無盡之戰 | 5-1、5-2 場景目標畫面、材質、景物設定，燭龍與核心守衛四視圖，專屬音效清單 | **第 1 批 5 張使用者已通過（2026-12-28）；其餘 6 場景＋6 景物已發 AR-111；燭龍與核心守衛 3D 已發 AR-112；貼圖用 EW-TEX-01；音效排後** | [需求單](2026-12-26_endless-war_5-1-5-2.md) | `03_endless_war/assets/source/pic/level5/` |
| AR-104 | 無盡之戰 | 3-2 雷鼓高塔及 3-1 木橋、玻璃、鋼板 | **已換正式版（2026-12-28），見[交接](../handoffs/2026-12-28-endless-war-terrain-release.md)** | [需求單](2026-12-26_endless-war_terrain.md) | `03_endless_war/assets/source/pic/terrain-v1/` |
| AR-105 | 無盡之戰 | 4-1 礦區岩層及工業地坪 | **已換正式版（2026-12-28），見[交接](../handoffs/2026-12-28-endless-war-terrain-release.md)** | [需求單](2026-12-26_endless-war_terrain.md) | `03_endless_war/assets/source/pic/terrain-v1/` |
| AR-106 | 無盡之戰 | 4-2 熔爐鉚接鋼板 | **已換正式版（2026-12-28），見[交接](../handoffs/2026-12-28-endless-war-terrain-release.md)** | [需求單](2026-12-26_endless-war_terrain.md) | `03_endless_war/assets/source/pic/terrain-v1/` |
| AR-107 | 無盡之戰 | 3-2、4-1、4-2 場景目標畫面、景物設定、專屬音效 | **第 1 批 V2 正式；第 2 批 15/15 原稿認可、六房 3D 正式預設 20261227ar107b2，公開 8/8 複驗通過；音效暫停、0 點** | [需求單](2026-12-26_endless-war_3-2_4-1_4-2.md) ／ [V2 QA](../handoffs/2026-12-27-ar107-scene-preview-v2.md) | 03_endless_war/assets/source/pic/level3-4/ | <!-- V2 formal release authorized: 20261227ar107v2 -->
| AR-108 | 遊戲中心 | 衝啊小巴隊長封面，橫直各一張 | **已結案：使用者選回記憶水晶時期的巴哥封面，新圖不採用、原稿保留（2026-12-26）** | [需求單](2026-12-26_game-center_pug-captain.md) | `assets/source/pic/hub-stage/` |
| AR-109 | 衝啊小巴隊長 | 關卡地圖主視覺，取代上方的 3D 小巴 | **A 已由使用者通過並上線；B、C 分層不需要，結案** | [需求單](2026-12-26_pug-crew_map-visual.md) | `01_memory_crash/crew/assets/source/pic/gui_v2/map-visual/` |
| AR-110 | 全部 | **還沒做的美術總單**：現在就做的順序、等認可後接著做的、不要做的 | **第 1 項 AR-079 59/59；第 2 項 AR-082 11/11＋第 3 頁 V2；第 3 項 AR-107 3/3；第 4 項 AR-101 2/2；第 5 項 [點數估價](2026-12-27_points-quote.md) 910 點條件估價、實扣 0；第一批五項已交，待代表樣認可／Claude 接入。2026-12-27** | [總單](2026-12-27_all-open-work.md) | 各單內 |
| AR-111 | 無盡之戰 | 5-1、5-2 其餘場景 6 張、景物 6 件，守護獸三隻四視圖 | **15/15 原稿已交；A、B 組使用者已認可並換上正式版（2026-12-28）；C 組 3D 已發 AR-114** | [需求單](2026-12-28_endless-war_next-batch.md) | `03_endless_war/assets/source/pic/level5/`、`docs/art-requests/refs/guardian/` |
| AR-112 | 無盡之戰 | 燭龍、嚴烈、礦工、核心守衛 3D 模型 | **四款已換正式版（2026-12-28）；`?ar112=old` 可退回舊替身** | [需求單](2026-12-28_endless-war_four-models.md) | `03_endless_war/assets/source/model/ar112/` |
| AR-113 | 無盡之戰 | 礦工與核心守衛跑步動作（AR-112 補件，0 點） | **已由 Claude 完成並上線（2026-12-28）** | [需求單](2026-12-28_endless-war_run-cycles.md) | `03_endless_war/assets/source/model/ar112/` |
| AR-114 | 無盡之戰 | 守護獸 3D 模型三隻：九尾狐、旋龜、文鰩 | **三款 2026-12-28 換正式版（`?guardian=old` 退回原畫）** | [需求單](2026-12-28_endless-war_guardian-models.md) | `03_endless_war/assets/source/3d/guardian/` |
| AR-115 | 勇氣超人 | 默契量表：外框、填色、全滿填色、遮罩共 4 張，對齊血量、勇氣、罪惡感 | **已交並上線（2026-12-28；`?bond=old` 退回）** | [需求單](2026-12-28_brave-guy-bond-meter.md) | `02_brave_guy/assets/source/pic/gui_v2/components/ar115-bond/` |
| AR-116 | 勇氣超人 | 道具介面：道具鍵三態、空袋圖示、說明卡框、掉落名牌共 6 張 | **6/6 正式接入；I04 V3 立體漫畫道具袋，保留 V1/V2，配合危機襲來V3** | [需求單](2026-12-28_brave-guy-item-ui.md) | `02_brave_guy/assets/source/pic/gui_v2/components/ar116-item/` |
| AR-120 | 勇氣超人 | 小天使、惡夢超人專屬道具與共用補血道具：主圖 15 張、模型貼圖 9 張 | **已接入正式版（0 點）** | [需求單](2026-12-29_brave-guy-own-items.md) | `02_brave_guy/assets/source/pic/items/own-items/` |
| AR-121 | 勇氣超人 | 校園、夜景、辦公室三組道具，對齊 AR-120 風格：主圖 15 張、模型貼圖 10 張 | **25/25 已接入正式版（0 點）** | [需求單](2026-12-29_brave-guy-stage-items.md) | `02_brave_guy/assets/source/pic/items/stage-items/` |
| AR-122 | 天際行者 | 01～05 五位飛行者、隨身裝備、骨架、動作與三視角預覽 | [R5.2 五人綁骨、裝備與動作已接入](../handoffs/2026-12-30-skybound-tripo-live.md)，原件 350 點，後製 0 點 | [需求單](2026-12-29_skybound-riders_characters.md) · [原稿](refs/skybound-riders/) · [交接](../handoffs/2026-12-29-skybound-kevin.md) | `docs/art-requests/deliveries/AR-122/` |

## 給 Claude／Codex：怎麼開新需求
- 用 [需求單範本](../../.claude/skills/game-workflow/templates/art-request.md)。新遊戲進入製作期時一次開完全部需求單，每張附參考遊戲畫面與實機／灰模截圖（[生產線 §3](../GAME_DEV_PROCESS.md#3-b-製作期一口氣完成)）。
- 檔名：`YYYY-MM-DD_遊戲_內容.md`，開頭寫編號 `AR-xxx`、狀態、附件、交付資料夾。
- 內容要能獨立閱讀：目的、共同規格、逐張清單（檔名／尺寸／內容）、禁止事項、檢查方式。
- 製作期由各部門代理撰寫需求單（編號由中央分配），中央整合時登錄到上表；付費項目須先經使用者同意（[生產線 §3.7](../GAME_DEV_PROCESS.md#37-對外需求收件與歸檔各部門)）。
- 新增後登錄到上表。收到交付後更新狀態（已交付待檢查 → 檢查完成待驗收 → 已驗收／退回重做）。



AR-107 V2 [formal release handoff](../handoffs/2026-12-27-ar107-v2-release.md).

AR-107 第 2 批 [15 件收件、QA、提示詞及總覽](../handoffs/2026-12-27-ar107-batch2.md)。
