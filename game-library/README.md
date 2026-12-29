# 遊戲收件庫（原永久共用遊戲技能庫）

**所有專案的技能與學習筆記集中在[共用技能庫](https://github.com/littlebow11549/skill-library)。** 每個新任務先讀它的[守則](https://github.com/littlebow11549/skill-library/blob/main/README.md)與 [games 查表](https://github.com/littlebow11549/skill-library/blob/main/projects/games.md)。2026-12-24 起，新的做法、筆記與技能歸檔到那裡，E45 起由它發號。本目錄保留收件原件、逐作採用紀錄與部門檢查。

**[VIS02 跨遊戲 3D 場景製作與量化驗收](https://github.com/littlebow11549/skill-library/tree/7b644cb8e79f8b2c8600782ee6e25c9595fdca0c/skills/game-3d-scene-qa)**　場景、工程、角色、特效、介面、驗收與發布共用。含自由鏡頭 24 機位、20 項檢查、真機取樣與離線 HTML。[原封包](records/game-3d-scene-qa/asset.zip) · [收件紀錄](../docs/handoffs/2026-12-29-library-skybound.md)

每次接手依 game-library/GUIDE.md 的「工單執行入口」執行 task.py start。新增方法同輪主動逐作評估、收件、驗證、在授權內同步並回讀，不等另行提醒。缺執行環境時按該節的唯讀流程交接。

**[E41 開源工具鏈](../docs/handoffs/2026-12-23-library-oss-game-stack.md)／[E42 法線參考及 Cel Shading](../docs/handoffs/2026-12-23-library-cel-normal-reference.md)**　製作前優先查技能、參考筆記與既有方法；3D 角色材質先驗核准母圖、法線 UV、同鏡頭與實際動作，不為新工具重做已核准成果。

**[E32 音效自動搜尋](../docs/handoffs/2026-12-22-library-sound-sources.md)**　所有遊戲調整音效、聲音、配音或配樂時，開工查詢寫明音效用途，先自動查 iCloud Drive 的 sound、前三作原稿與 CMS 歷史活動。含中文及子資料夾，查舊紀錄與授權後按 E17 試聽，不用等使用者再指定。

**[E14 角色建模三視圖](../docs/handoffs/2026-12-22-t-pose.md)**　各遊戲製作模型用的角色三視圖一律採 T 字站姿。正面、90 度側面、背面須維持同姿同尺度，雙臂或前肢於肩高向兩側平舉，便於綁骨架。

**[LIB-02～10 技能採用鐵則](../game-library/ADOPTION.md)**　所有遊戲開工、接手或返工，先查[逐作紀錄](../game-library/USAGE.md)與核准範例。適用時主動採用，不等玩家提醒。工單記錄用途或未用原因，新收件逐作評估，交接更新缺口及證據。發版前複驗，未驗不得宣稱已套用。

本庫供《記憶水晶》《勇氣超人》《無盡之戰》《星之旅途》《天際行者》及後續新作共用。GitHub 預設分支是共用版本。每次收件保留原始來源、版本、可用內容和缺口。

**[瀏覽全部技能與範例](BROWSE.md)**　·　[查閱與歸檔鐵則](GUIDE.md)　·　[資料索引](catalog.json)　·　[遊戲參考圖庫](../docs/references/game-images/README.md)

## 從任務找到範例

| 想做的事 | 先看這裡 |
|---|---|
| 角色設計、綁骨及動作 | [Character Factory 七份原文](sources/character-factory/) · [八方向規格](records/travel-art09/record.json) · [骨架動畫](../.claude/skills/ozz-animation/SKILL.md) |
| 高速飛行、掠地、森林與遠景 | [SR-01 參考分析與 E54](../docs/handoffs/2026-12-29-library-skybound.md) · [追尾](records/skybound-trail-20261229/record.json) · [自然](records/skybound-wild-20261229/record.json) |
| 鏡頭、地形、材質及取景 | [場景複測](../tools/scene-review/SKILL.md) · [無縫關卡](../docs/references/2026-12-04-brave-guy-seamless-stage-maps.md) · [光影材質](../.claude/skills/threejs-materials-lighting/SKILL.md) |
| 攻擊節奏、特效與辨識度 | [玩家提供的戰鬥短片](records/battle-video-20261221/asset.mp4) · [命中特效實例](../docs/handoffs/2026-12-08-brave-guy-battle-fx.md) |
| 卡面、角色立繪、介面 | [星之旅途 26 張參考圖](../04_idle_party/assets/source/pic/reference/README.md) · [立繪修訂](records/travel-portraits/record.json) · [介面摘要](records/travel-ui/record.json) |
| 新作立項或換人接手 | [遊戲製作流程](../docs/GAME_DEV_PROCESS.md) · [部門對應](../docs/GAME_DEV_PROCESS.md#department-skills) · [最新交接](../docs/HANDOFF.md) |

在倉庫根目錄執行下列命令。只讀查詢不會啟動外部服務。

```sh
python3 game-library/library.py find "星之旅途 場景 光影"
node tools/gate/department-skills.mjs game-character "角色 綁骨"
node tools/gate/department-skills.mjs --check
```

本專案的 AGENTS.md、CLAUDE.md、game-workflow 及 game-library 要求開工先查。部門工具執行時會自動讀取索引。其他獨立對話須能存取本庫並收到查閱指示。原件或筆記不等於已安裝引擎、可執行外部服務或已驗收玩家端。

## 首次盤點與已知缺口

LIB-01 建立時有 58 份部門技能（含查庫及場景複測），另有 7 份 Character Factory 查閱本。172 筆參考索引含這 7 份、三款作品原參考目錄的 124 個圖片檔、圖庫索引、音效、製作筆記及相關資料。不同分類有重疊，不能加總成獨立素材數。沒有獨立參考圖的遊戲可共用其他作品的技巧，人物與美術仍依各作核准設定。

15 筆收件中有 2 筆可下載原件、10 筆筆記、3 筆待補原件。缺口包括橘衣拳手動作表、角色廣告與核准立繪的原始對話附件，以及 Blender 城堡和 HD-2D 教學的完整材料。社群連結、截圖摘要及外部教學採各筆狀態，不宣稱已保存全部歷史對話。原檔日後取回時新增紀錄連回舊 ID。
