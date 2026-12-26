# AR-052　無盡之戰｜第二區起角色建模與動作分批單

- 狀態｜待製作，先核對認領與報價。2026-12-12 依共用分支 90e66161 開單。內部含劇透，禁止出現在遊戲選單或宣傳片。
- 對象｜角色美術、Tripo 製作、綁骨動作及遊戲接入負責人。[逐關計畫](../handoffs/2026-12-12-endless-war-next-stages.md) · [可填寫派工表](2026-12-12_endless-war_model-waves.csv)
- 範圍｜[AR-036](2026-12-10_endless-war_tripo-characters.md) 剩 7 項、[AR-039](2026-12-10_endless-war_tripo-beasts.md) 剩 10 項，按用途 ID 續做。另提 1 組 AR-052C 礦工。四項第一批包含在 17 項內。先核對 DOT、Claude 和其他美術對話，有 GLB 或任務編號就接續原件，只補缺件。填寫負責人、來源分支、工作狀態與預估點數後再排生成。此單沒有授權付費。
- 來源｜下表原畫均在 [人物／巨獸設定](../../03_endless_war/assets/source/pic/sheet/) 下，檔名前加 endless_war_、後加 .png。舊版面保留。只取無字造型，勿把頁面上的說明、精靈或特效烘進身體。
- 參考｜[戰鬥畫風](../../03_endless_war/assets/source/pic/style/endless_war_style02_combat_v4.png) · [相柳構圖](../../03_endless_war/assets/source/pic/style/endless_war_style03_boss-xiangliu_v2.png) · [手機 HUD](../../03_endless_war/assets/records/ar051_screen_refs_2026-12-11/06_combat_hud.jpg) · [首領尺度](../../03_endless_war/assets/records/ar051_screen_refs_2026-12-11/09_boss.jpg) · [橫式戰鬥](../../03_endless_war/assets/records/ar051_screen_refs_2026-12-11/12_combat_landscape.jpg) · [巨靈戰](../../03_endless_war/assets/records/ar051_screen_refs_2026-12-11/13_kaiju_clash.jpg)。只取機位、角色比例、腳底與遮擋邊界，舊介面及原型不沿用。

## A　沉沒港區與深海神殿先做四項

| 用途 ID | 最早用途與設定來源 | 交付與驗收重點 |
|---|---|---|
| model04 | 月璃／燭龍，1-2 後解鎖，2-1 上場。sheet04_yueli_v3_textless | 1.60 m。晝光弧、晝之盾、瞑之幕、晨光降臨、月影、聖女的奇蹟。盾展開與祈禱復活的手勢分開，衣襬不穿膝、跑動不拖地。燭龍是靈相，不能與首領合模 |
| model05 | 海瀾／文鰩魚，2-1 追逐與燈塔受護，2-2 同行及喚醒後入隊。sheet05_hailan_v3_textless | 1.66 m。追逐回頭、跳上貨櫃、護繩、受創倒地、起身，另驗水刃、潮汐突進、飛魚躍、浪湧登場、水遁、文鰩潮嘯。NPC 與操作角色共骨共模，雙手可接繩。水翼走特效 |
| enemy08 | 輕型機甲，2-1 看板廊道和燈塔，2-2 通訊塔。sheet18_minor-enemies_v3 | others 機械骨。預備、移動、瞄準、飛彈齊射、踩踏、受創、停機。雙足與瞄準部可獨立轉動。提案交付高 2.5 m，按資料縮放至 2.6 m，核對地面圈。瞄準線由遊戲繪製 |
| beast02 | 相柳，2-2 九首之井、第二場巨靈戰、獸魂。sheet12_xiangliu_v2 | 蛇身主骨與九條獨立頸鏈，head_01 至 head_09 各留頭部控制點。人面哀傷、青銅紋、獸核可獨立發光。首擊、毒澤吐息、尾掃、九首亂咬、人面哀鳴、虛弱、喚醒。驗 3／6／9 首輪攻、九井出入、巨靈橫式遠景及友軍召喚。只交一套本體 |

先看月璃與海瀾的正側背、機甲的關節拆解，以及相柳的九頸測試。相柳以相鄰兩頸交錯、全九首抬頭和單首指向三個片段先驗骨架，避免做到最後才發現九個頭綁在一起。舊單已認領時直接附測試結果，勿重生。

## B 至 E　後續既有需求

| 批次 | 用途 ID | 角色與來源 | 動作及限制 |
|---|---|---|---|
| B 浮城 | beast03 | 夔／sheet13_kui_v2 | 單足，懸停、落地震波、咆哮、雷槍、落雷、護住白芷、倒下。沿用沈霆模型做人身段，不多生一位 |
| B 浮城至熔爐 | model10 | 嚴烈／sheet09_yanlie_v3_textless | 1.85 m。追兵指揮、制止、取核、變身前跪地。與狍鴞共用轉場對位點 |
| C 礦場 | model06 | 石破／旋龜，成年過場 V4（sheet06_shipo_v4_adult） | 1.95 m。成年造型已定案，本體及獨立盾原模已歸檔，勿再送生成；接續減面、骨架與動作。岩拳、玄甲盾、旋龜震地、龜甲落地、滾甲、旋龜鎮岳。破岩事件先於正式上場，表演沿用本體 |
| C 熔爐 | beast04 | 狍鴞／sheet14_paoxiao_v2 | 四足，羊身、人面、腋下目。撲擊、撕咬、吞吸、蓄力、受創與吐核。保留嚴烈線索 |
| D 崑崙 | model09 | 白崇／sheet08_baichong_v3_textless | 1.78 m。背影、轉身、伸手、融合與脫離。保留成人定案，與燭龍分開呈現 |
| D 崑崙 | enemy10 | 核心守衛／cast05_core-guard | 2 m。巡行、舉盾、盾擊、守衛脈衝、硬直、倒下。盾不遮地面提示 |
| D 天地之間 | beast05 | 燭龍／sheet15_zhulong_v2 | 蛇身，睜閉眼、盤繞、炎息、夜襲、回復。晝夜兩組發光材質，眼睛視線與頭向一致 |
| E 隱藏 | model11 | 院長司鏡／sheet10_sijing_v2 | 1.82 m。照使用者定案，造型完全不改。送行、翻書、回頭、自白。不得把隱藏身分烘進人形或公開預覽 |
| E 隱藏 | beast06 | 帝江／sheet16_cangjingzhe_v3_textless | 六足四翼、無面冷鏡。編鐘、踐踏、逆熵、展翼與二階爆發。兩階共骨材質切換，先驗強制演出前後姿勢，再核是否確有第二網格需求 |
| E 隱藏 | god01 | 儵與忽／sheet17_ancient-gods_v2、cast09_shu、cast10_hu | 一檔兩個獨立根節點，可分別顯現和朝向，保留兩個角色識別 |
| E 隱藏 | god02 | 西王母／同頁及 cast11_queen-mother | 天光降臨、授力。光源、輪廓分層，留面部辨識空間 |
| E 隱藏 | god03 | 刑天／同頁及 cast12_xingtian | 站姿輪廓、授力。古神組僅在絕對壓制後出現，不提前露出 |
| E 通關 | model07 | 神焰・畢方／sheet20_divine-bifang_textless，臉與身形參照 sheet07_weiyan-final_v3_textless | 人形 1.72 m 不含翼。翼骨收展、變身、衝刺、落地與收勢。不可拿巨靈 model08 放大代替 |

## C 增補　護送礦工（新提案，待造型與預算確認）

[4-1 房間資料](../../03_endless_war/levels/4-1.dungeon.json) 的 shaft 要救出 12 人，lift 守籠 60 秒。用途暫名 npc_miner01，先查其他工作線是否有共用工人模組。[荒原礦場](../../03_endless_war/assets/source/pic/concept/endless_war_concept07_earth_v2.png) 只參考環境。先交帶頭燈、工裝、護目鏡的成年礦工三視圖，核可後才送模。提案一套骨架、三組外觀差異，12 人共用貼圖、錯開步態。每人上限 3,000 三角面、1024 貼圖，身高 1.65～1.85 m。驗蹲避、頭燈轉向、起身、跟跑、受創、入籠。頭燈用自發光，避免 12 盞即時陰影。驗證整隊不堵門、重讀人數與頭燈狀態一致。

## 共同交付契約

1. 先交同地平線的正、正側、背三視與 52° 俯視檢查圖，長邊至少 1536 px。沿用現有定案圖與已通過的輸入。人物 A 姿、手指清楚、四肢分離。少年漫畫硬陰影，保留青銅材質。禁字、UI、水印、背景和固定在身上的魔法光效。先由總監核造型再送使用者驗收。
2. 沿用原單 Tripo 設定。先估生成、減面、綁骨和動作點數，確認已有任務可續用，付費另核。人形使用 tripo 規格，生物先做 rig-check，通過 validate-rig 再套動作。Y 向上、+Z 正面、1 單位 1 m、原點在足底中心。保留來源根骨位移，遊戲端消除重複水平位移。缺動畫先補原骨架。
3. 玩家角色 12,000 三角面、2048 貼圖，人形劇情角色 8,000／1024，機甲及守衛 3,000／1024，巨獸 20,000／2048，神祇每檔 12,000／2048。巨獸交付基準約 8 m，副本與決戰按比例驗 6～10 m 和 50～80 m。三組古神依原單約 6 m，免綁骨，節點及材質供程式控制。其餘角色須交可動版本。玩家基礎動作 idle、run、dive、slash、shoot、hurt、fall，附招式與片段對照及觸發幀，可複用片段，特效另計。
4. 路徑相對 03_endless_war。來源放 assets/source/model/characters/ 或 beasts/，前綴 endless_war_，原單有長檔名沿用原名。新檔含用途 ID 和版本，不覆蓋。整合候選依現行載入器放 assets/runtime/models/＜用途 ID＞.glb，實際檔名見 CSV。舊分目錄交件只做一次映射，不存兩套相同 GLB。每筆在 assets/records/endless_war_tripo-log.csv 記來源、雜湊、任務、參數、點數、輸出與驗證。
5. 交付時附 GLB 結構、頂點權重、三角面、貼圖、動作時長與根骨檢查。實際播放逐項檢查手指、腳滑、穿模和落點。實機鏡頭 390×844、844×390，巨靈戰保留雙方與計量列。審稿、使用者驗收、程式接入、真機驗證分欄。失敗不得換回幾何替身。

## 不重開與交付紀錄

90e66161 有 model01～03、model08、beast01、enemy01～07、enemy09，13 個帶骨架的角色檔。八類菁英共用 enemy09，蠱雕及鳴蛇走 AR-041。海瀾 NPC、五大獸魂、失控色、燭龍晝夜、月璃靈相都不多計本體。回憶中的村民沿用 cg08。第一區小型巨獸仍依 AR-051B 追蹤，三視圖不算 GLB。

2026-12-12 只建立排程，17 項沿用原單、1 組增補候選。尚未收到本批製作回報。認領人在 CSV 同行更新，避免平行對話互相覆蓋。

2026-12-26：石破成年 V4 原模已直接同步 Claude 現用主分支 `b9acb0d`（8分片／6原圖／3份文件），[交接與還原](../handoffs/2026-12-23-endless-war-shipo-v4.md)，[manifest](../../03_endless_war/assets/records/shipo-v4/manifest.json)。現由 Claude 接續減面、骨架與動作；原模無骨架，不重做點數，未實裝。


## 2026-12-26｜第二批模型前置圖（不扣點）

嚴烈 model10、狍鴞 beast04、礦工 npc_miner01 已完成三張 1536×1024 原生四視造型檢查圖，前三視正側背＋斜俯視。檔位見 [製作與驗收紀錄](../../03_endless_war/assets/source/model/characters/ar052-turnarounds/README.md)。夔既有代表樣仍待認可，石破已由 Claude 完成候選減面及14段動作、待使用者確認，均不重生。三張新圖供造型驗收，未送 Tripo、未生成 GLB、未修改程式或正式檔。


## AR-103 D 批同源角色代表樣｜2026-12-26
beast05 燭龍、enemy10 核心守衛四視圖參考已交（[1047bfa](https://github.com/littlebow11549/games/commit/1047bfa5493fc4ef2f175d02d70d66ed45f959e5)；`03_endless_war/assets/source/pic/level5/ew5_turn_beast05_zhulong.png`、`ew5_turn_enemy10_core-guard.png`）。僅設定候選未建3D；等使用者認可及點數核准，不另重製同角色參考或重複計費。
