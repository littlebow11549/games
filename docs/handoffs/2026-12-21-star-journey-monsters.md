# 星之旅途｜25-6 遠征怪物誌

[任務總表](2026-12-15-star-journey-tasks.md) · [前四項紀錄](2026-12-21-star-journey-fields.md) · [公開版 R6.2](https://littlebow11549.github.io/games/04_idle_party/?v=20261221-R6.2)

## 本機候選 5／10

以 1912c19 為基準，總監 director08_10 指定 game-character、game-art-intake、game-combat 及 game-artbook，由中央承辦，growth 獨立複核。25-6／ART-10 已製作、已套入本機遊戲、驗收通過，未發，待玩家審圖。沿用 R6 資料，未更動角色池、關卡配置、掉落或戰鬥數值。選用技能見 PLAN.md。依幻想角色提示詞工坊製作每種怪物的輪廓、色材、姿勢和生態，依遊戲美術及圖集工序建立五張母稿、驗證 54px 縮圖和地影。

## 正式戰鬥資料盤點

以完整敵名計算，十區各兩種巡獸與一位首領，合計 30 種。普通、困難、地獄、夢魘各 500 關，巡獸甲每區 25 場，乙 24 場，首領 1 場。驛站與素材副本合計九個房型都使用既有怪物。

| 區域 | 巡獸甲 | 巡獸乙 | 第 50 小關首領 | 首領機制 |
|---|---|---|---|---|
| 霧嶺古道 | 霧林巡獸 | 苔牙獾 | 銅角遺衛 | charge |
| 斷帆渡口 | 碎帆鷺 | 繫纜泥鰻 | 沉鐘潮鰩 | tide |
| 赤銅礦廊 | 銅鬚甲蟲 | 塵鉚礦偶 | 鉚甲礦蠍 | armor |
| 回聲星井 | 井底弦蛾 | 星膜幼繭 | 空鳴繭母 | mend |
| 天穹觀星臺 | 逆行星傀 | 晷面遊靈 | 蝕星天儀 | alternate |
| 鏡蘆淺灘 | 蘆影水蛇 | 銀背沼蛙 | 鏡沼鷺王 | undertow |
| 暮火陶窯 | 灰釉陶犬 | 火芯窯蟹 | 熔心窯偶 | kiln |
| 長風懸橋 | 纜風翼蜥 | 鉤索山羊 | 斷索風隼 | gust |
| 望月鐘塔 | 月階石梟 | 垂索鐘蝠 | 沉月鐘靈 | chime |
| 曙星天門 | 金紋門獅 | 日輪哨衛 | 朝暉門衛 | dawn |

三個驛站副本、三個素材副本的開戰和探索分支均使用正式命令逐關核對，普通／困難／地獄三種難度結果相同。用隔離測試血量的小隊通過各房，素材各關在開戰時讀取實際敵人。下表 `sideSceneStage` 決定怪物的來源，背景檔位於 `assets/runtime/pic/expedition-battle/`。

| 副本及房間 | 敵人血條名稱 | fight.stage | sideSceneStage | 場景背景 |
|---|---|---:|---:|---|
| 銅角試煉／銅角洞窟 | 銅角遺衛 | 3 | 3 | boss.webp |
| 赤銅運礦線／護送礦車一室 | 銅鬚甲蟲 | 1 | 7 | supply.webp |
| 赤銅運礦線／護送礦車二室 | 塵鉚礦偶 | 2 | 8 | supply.webp |
| 回聲雙徑／雙徑井口 | 井底弦蛾 | 1 | 10 | explore.webp |
| 回聲雙徑／回聲星泉 | 星膜幼繭 | 2 | 11 | spring.webp |
| 回聲雙徑／守護寶庫 | 空鳴繭母 | 3 | 12 | vault.webp |
| 霧嶺軍需庫 | 霧林巡獸 | 1 | 1 | vault.webp |
| 斷帆鍛爐 | 繫纜泥鰻 | 2 | 5 | supply.webp |
| 赤銅工坊 | 鉚甲礦蠍 | 3 | 9 | boss.webp |

**容易混淆處。** 「寶庫守衛」對應空鳴繭母；「守衛生命」是所有副本共用的血條標籤；「巡獸」與「精英」是 HUD 的通用狀態。背景 `boss.webp` 在銅角遺衛與鉚甲礦蠍兩場都會顯示，`vault.webp` 跨空鳴繭母、霧林巡獸，`supply.webp` 跨甲蟲、礦偶、泥鰻，不能用背景檔當怪物身分。三界其餘兩域目前為劇情介紹；霧翼是跟隨小隊示警的夥伴，薩樂克是星門敘事角色。掃蕩、離線、招募與試打首領均未新增敵種。

## 資產、實裝與重驗

- [美術工單](../art-requests/star-journey-monsters-art10.md)。從 04_idle_party 以 node tools/pack-monsters.mjs 依原稿實際裁框重製。五張母稿存於 assets/source/pic/monsters-art10，30 張無損透明 WebP 存於 assets/runtime/pic/monsters-art10。母稿雜湊、分件像素、透明度及完整對應均已核對。
- js/monster-art.js 用地區與原本怪物位置產生 ID。js/scene.js 依 mainNode.name 與 enemy.name 共用對照，修正霧嶺 36 至 48 偶數關預覽錯圖。最多保留三張敵圖。共用的首領蓄力圈與目標提示保留。缺圖時保留姓名和警告，背景缺失可看見隊伍和敵人。副本進入和換房重設捲動，交戰不強制捲動。
- node --test tools/*-test.mjs 共 35 項通過。tools/monster-roster-test.mjs 動態檢查 2,000 個主線遭遇、三種難度九房與對應圖檔。python tools/monster-scene-test.py 比對 390×494 與 320×255 畫布各 30 組行軍／接敵，包含減少動態。另跑過 expedition-landscape、field-roster、frostbear-scene 測試。
- 總監核對五張原稿與 30 張完整像素、首領缺圖及背景缺圖。獨立 QA 在 320×568 和 390×844 瀏覽器測試，九房正常戰鬥與結算，5 秒慢載及 404 可繼續。320 寬護送、探索進房捲位為 0，交戰更新後保留玩家捲動 182px。證據位於 /workspace/scratch/sj25/monster-qa/hud 與 /workspace/scratch/sj26/qa。未在實體手機或正式服操作。
- 在遊戲目錄以 python tools/monster-book.py 輸出目錄 產生 32 頁 PDF 與十區索引。每種使用一幅全身圖，未另製逐幀動作。已查 PDF 30 組連結及逐頁圖文。交付檔位於 /workspace/shared/downloads/星之旅途-怪物誌，另附 CSV、透明 PNG 和 WebP 壓縮包。

**貼到新對話**

> 接手 littlebow11549/games 的 04_idle_party《星之旅途》。先讀 AGENTS.md、docs/HANDOFF.md、docs/handoffs/2026-12-21-star-journey-monsters.md 與任務總表。核對 codex/star-journey-17c-starter-roster 本機分支的候選與公開 R6.2（eb4b125）。保留 17d-5 角色滑動、13b-2 武器保底、13b-3 六槽混池、25-5 遠征十景、25-6 怪物設計及戰場接圖，已驗未發 5／10。除非指定插隊，累積十項再發。沿用 R6 帳號及存檔，不重置或重派。交接附可直接複製的提示詞。
