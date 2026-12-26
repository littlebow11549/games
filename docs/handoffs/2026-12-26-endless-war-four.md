# 無盡之戰｜EW-FOUR　四隻專屬 3D 首領

20261226u9　中央總監 release/ew-four，整合至 littlebow11549/games 預設分支 claude/fervent-ride-4h0vjm。候選評測，保留正式預設。使用 quickpass=1 與 beasts=3d，迷宮直達另帶 terrain=atelier、show=skills、vista=boss。離開評測清除開關。

[原稿與 3D](../../03_endless_war/assets/review/ew-four/overview.jpg) ｜ [五處遊戲實景](../../03_endless_war/assets/review/ew-four/battle.jpg) ｜ [動作展示](../../game-library/records/scene-motion-four/asset.mp4) ｜ [獨立驗收](../../03_endless_war/assets/review/ew-four/verification.txt)

## 工單與進度

造型 █████████░ 95%　四隻已接入。製作方式為 Three.js 網格、程式貼圖、分節與變形動畫。動作影片以相同模型模擬招式，遊戲截圖分兩次進場，動作時點可能不同。

- EW-FOUR.1　[3-2 夔](https://littlebow11549.github.io/games/03_endless_war/?lang=zh-Hant&quickpass=1&terrain=atelier&beasts=3d&show=arena&chapter=3-2)　four_kui 依守護者三視圖與 sheet13 v2 製作獨足、雷槍、胸核、鬃毛和尾巴。塔頂祭壇接巨獸對決。
- EW-FOUR.2　[4-2 狍鴞迷宮](https://littlebow11549.github.io/games/03_endless_war/?lang=zh-Hant&quickpass=1&terrain=atelier&beasts=3d&show=skills&stage=4-2&vista=boss) ｜ [巨獸對決](https://littlebow11549.github.io/games/03_endless_war/?lang=zh-Hant&quickpass=1&terrain=atelier&beasts=3d&show=arena&chapter=4-2)　four_paoxiao 依 AR-052 與 sheet14 v2 製作四蹄、雙角、腋眼、鉤尾、裝甲與五招。保留嚴烈變身段落。
- EW-FOUR.3　[6-1 帝江真身](https://littlebow11549.github.io/games/03_endless_war/?lang=zh-Hant&quickpass=1&terrain=atelier&beasts=3d&show=arena&chapter=6-1)　four_dijiang 採 duel_dijiang 決戰稿，四翼六足、藍紫翼焰、鐘與破碎時輪。保留封鏡古鐘、鏡像人形及原過場。
- EW-FOUR.4　[1-1 小型巨獸](https://littlebow11549.github.io/games/03_endless_war/?lang=zh-Hant&quickpass=1&terrain=atelier&beasts=3d&show=skills&stage=1-1&vista=boss)　中央依 miniboss01_input_v1 製作岩甲、銅綠背甲、晶簇、戰旗、腕甲伸縮及四招，普通 enemy06 照舊。

## EW-FOUR.5　驗收與歸檔

動作與遊戲整合 █████████░ 95%　中央以 js/world/four.js 整合。迷宮進場預建，退場釋放。巨獸對決用原對手位置，首幀完成才換圖，鏡頭留邊 .57。最後一擊先啟動倒地，結果頁依舊暫停。戰鬥規則、數值、存檔、介面及遊戲畫面比例維持原設定。

terrain_qa 以實際可見三角網格檢查 10,194 組姿勢。已修正腕甲穿地、長戰鬥倒地時時輪回轉、夔與帝江邊緣裁切。誤差限 0.001，未發現超限穿地或模型超出對決鏡頭。另保留瀏覽器手機模擬實景，尚待實體手機幀率、溫度、發光特效遮擋及玩家核准。細髮、臉部雕刻、筆觸與火焰透明度仍有差距。六項新測試通過，完整套件 565 項通過，23 項既有失敗清單與前版一致。採用 S05、E14、E42、E46 和場景驗收。LIB-01 影片 scene-motion-four，共用技能庫 E46 已同步 c4591f7。

## 貼到新對話

請以總監接手 littlebow11549/games 的 03_endless_war，先讀預設分支 claude/fervent-ride-4h0vjm 的 game-library/README.md、AGENTS.md、共用 E46 與[EW-FOUR.1–5 交接](https://github.com/littlebow11549/games/blob/claude/fervent-ride-4h0vjm/docs/handoffs/2026-12-26-endless-war-four.md)，核對 release/ew-four 的 u9 四獸評測版、原稿與手機效能，保留正式預設、畫面尺寸、介面及判定。
