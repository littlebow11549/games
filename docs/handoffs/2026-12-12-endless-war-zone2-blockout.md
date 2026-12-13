# 《無盡之戰》第 2 章 3D 配置 V0

資產包 `無盡之戰・第2章3D場景配置V0.zip` 已交到遊戲主對話，內含 2 份可編輯 Blender、2 份 JPG、對應 JSON 與組裝腳本。這是配置起點，不是正式資產或執行時更新。

| 地圖 | 區塊 | 連線 | 門位 | 驗證 |
|---|---:|---:|---:|---|
| 2-1 沉沒港區 | 12 | 13 | 26 | 運河水門、屋頂看板各自到漁市；倒塌漁會可兩邊接入；橋鎖存在 |
| 2-2 深海神殿 | 11 | 13 | 26 | 潮汐第一段解鎖沉村、第二段解鎖祭壇；保留單向下潛；九首之井位置完成 |

取自原 `levels/*.dungeon.json`，直接沿用 `js/world/dungeon.js` 的 `buildMap` 結果。相機為配置 52°，西北原點保留，Blender Y 反轉。已檢查資料路網；未測碰撞、讀檔、動水或全程可玩。裝飾是分圖層佔位，不能用作遊戲碰撞。應按既有 AR-033、AR-050 海域美術與燈塔地標，先鎖定港區首段五個狀態（正常、淺水、深水回岸、水門、吊橋），畫面和玩家路線對齊後才擴下個房間。不與後續角色／相柳骨架建模清單重疊；本輪未扣點。

## 2026-12-13｜第 2 章接入盤點

範圍為相柳所在的 2-1 沉沒港區、2-2 深海神殿。基準為 GitHub `claude/fervent-ride-4h0vjm` 的 `3ee8a2da`。已核對公開站的版本、關卡清單和大招影片表，版本為 `20261213g1`。下列路徑相對於 `03_endless_war/`。「待接」包括已製作但尚未出現在本版的項目，避免重複開工。1-2 反應爐街區屬第 1 章，另案處理。

### 已有與待驗收

| 項目 | 已核對 | 缺口 |
|---|---|---|
| 迷宮資料 | `levels/2-1.dungeon.json` 有 12 房、13 連線、7 間戰鬥房、11 波。2-2 有 11 房、13 連線、7 間戰鬥房、13 波含首領。兩圖合計 23 房、26 連線、24 波。 | 兩座迷宮均未開放實玩。既有 6 項路網測試全過，未驗收實景碰撞、鎖門順序或通關。 |
| 場景 | V0 配置交接、海域概念圖與 `assets/runtime/bg/keyart_2-1.webp`、`keyart_2-2.webp` 已有。 | `js/world/stage11-art.js` 的關卡場景表只含 stage11、stage12。港區、神殿兩套場景及巨靈戰專屬場地待整合。 |
| 隊伍 | `js/main.js` 選單編成有 2-1 衛焰、白芷、月璃，2-2 衛焰、月璃、海瀾。 | `js/core/config.js` 與 `js/combat/party.js` 實戰仍固定初始三人。Dot 補角色 3D，關卡端負責出場、動作對應、技能與換人。 |
| 角色及敵人模型 | 兩關共用 4 名隊員、8 種小怪、2 名菁英及相柳。蠱雕、鳴蛇共用 enemy09。 | 對照現行模型 ID，`assets/runtime/models/` 未見 model04（月璃）、model05（海瀾）、enemy08（輕型機甲）、beast02（相柳）四個 GLB。待核對 Dot 交付與動畫，這是本版檔案缺口。 |
| 過場與音樂 | `js/ui/story.js`、`js/ui/review.js` 可查 CG07、net、相柳戰、CG08、harbour。探索、戰鬥、相柳三首音樂均在包內。 | 使用者已告知新過場與巨獸大招完成。核對交付後按迷宮事件接回，避免連播重播或略過整段。 |
| 相柳 | `data/combat/bosses.json` 已有三階段、五招、喚醒和獸魂資料。巨靈戰有評測入口與相柳參數。 | `js/kaiju/model.js` 尚無相柳模型，`js/kaiju/move-film.js` 只有畢方、朱厭。現有 `tools/tests/kaiju-move-film.test.mjs` 還預期相柳回傳 null。毒霧需驗證實際移動與遮擋。 |

### 待完成的六組工作與通過條件

1. **關卡入口與實景。** 接 `js/core/data.js`、`js/main.js`、`js/core/game.js`、`js/combat/stage.js`。評測可從地圖進兩關並切回連播，載入失敗可重試。地面、牆、門與可走區對齊。
2. **港區。** 驗證淺水減速、落水回岸、水門和屋頂兩路、漁市吊橋與燈塔保護海瀾。護送失敗可重來，過關能接神殿。
3. **神殿。** 潮汐鐘敲三次、第一段降水、單向下潛、排水守 40 秒與漩渦、第二段降水，最後到九首之井。重試不會困在鎖門後。
4. **隊伍與敵人。** 按劇情換隊，核對上述四個模型 ID、技能動作和受擊範圍。驗證兩菁英的專屬招式和 24 波生成。保留角色 3D 的既有分工。
5. **相柳迷宮戰與巨靈戰。** 九井出頭、毒沼、淨化三次的人性破綻、倒地長按喚醒，接巨靈決戰。核對新影片實際構圖，畢方在左向右、相柳在右向左。測寬螢幕、首幀、跳過、暫停、命中時點、回場及勝敗分流。影片左右呈現與招式圖分開驗收。
6. **全程驗收。** 關卡事件接過場與 BGM，檢查碎片、祝福、存檔、全滅重試、章末解鎖。桌機與手機測完兩關，驗證評測不寫正式進度。

優先走通「港區碼頭 → 分路 → 漁市吊橋 → 燈塔 → 神殿潮汐鐘 → 排水井 → 相柳 → 戰後過場」。其餘支線逐房補驗。盤點未修改正式站，未重新製作素材。

## 2026-12-13｜第二章評測關卡設計 g2

- 範圍是 `03_endless_war`。經 `?quickpass=1` 地圖的「開始行動」或 `?dev=all&stage=2-1`、`?dev=all&stage=2-2` 進入。原有劇情連播與巨獸戰入口仍可單獨使用，正式章節清單不變。版本在 `js/version.js`。
- `levels/2-1.dungeon.json`、`levels/2-2.dungeon.json` 的 tides 段集中記錄隊伍、涉水區、控制座標、時長和場地危險。`js/world/tides.js`、`js/combat/stage.js` 驅動機關、守點、波次、重試與喚醒。靠近機關長按畫面按鈕或 E，離開重置當段。戰鬥清場和機關均需完成。
- 港區可選運河水門或屋頂看板，淺水減速、深水回岸。漁市啟動吊橋，抵達燈塔後進入海瀾光圈擋擊。保護值歸零適用房間重試，整關重來難度仍遵守原規則。神殿每敲一次鐘放一波敵人，三響開下潛通路。排水井守 40 秒，中段增援，漩渦預警後拉向井心。九井輪流標記毒澤，月璃近身登場或大招命中三次觸發人性破綻。相柳倒地停噴，長按喚醒後進入第 2 場巨靈戰，評測勝利或略過接 CG08、harbour、結算。離開不算勝利。
- `js/main.js`、`js/core/{dev,game}.js`、`js/ui/{hud,story,presentation}.js`、`js/combat/party.js`、`data/combat/heroes.json`、`i18n/*.json`、`css/game.css` 負責入口、按劇情編隊、月璃與海瀾技能、互動提示及切場。沿用既有招式色彩。切場清掉大招播放佇列，避免未結束的招式擋住巨靈戰。
- `js/world/{tide-art,city-layer,stage11-art}.js` 為可玩配置預覽。走道與模型測試場地由同一份路網生成，沿用門鎖、正式隊員與已備妥的敵人模型。無新增外部素材。Dot 正製作 model04、model05、enemy08、beast02，交付前使用既有肖像、獸魂標記及機甲測試方塊，HUD 註明狀態。交付後須對齊動畫、比例、輪廓與接地，同時移除代用標記。正式場景細節、相柳九頭演出、巨靈戰新影片左右構圖尚待實檔驗收。
- 測試在 `tools/tests/tides.test.mjs`、`tools/tests/bridge.test.mjs`。節點測試 264/264 通過，含通道正逆行、門鎖、角色、機關、護送失敗、三次淨化與倒地停噴。Chromium 手機尺寸測試用傳送、加速計時與清敵驗證關鍵節點。17 份流程巡檢無腳本錯誤。總監複核後加註模型測試狀態並縮小相柳標記。未做實體手機及無輔助通關驗收。本地評測分支，尚未發布。

## 20261213g4

正式存檔採 1-1 → 1-2 → 2-1 → 2-2。世界地圖、出擊簡報與結算下一關共用資料。2-1 的燈塔為護送守點終點，2-2 啟用戰前、戰中、戰後插段。正式勝利後登記相柳和通關，評測無正式進度。未補造模型，沿用現有代用外觀，測試標籤只出現在評測。g3 音樂一併交付。

檔案在 03_endless_war/js/ 的 core/{data,dev}.js、main.js、combat/stage.js、kaiju/index.js、ui/story.js、world/{tides,tide-art}.js 與 version.js。無新增媒體。tools/tests/{dungeon-map,story-chapter-review,tides}.test.mjs 同步更新。276 項測試通過。Chromium 390×844 搭配決戰橫式，以模擬既有存檔從標題及地圖進入 2-1，下一關接 2-2、喚醒、相柳決戰、過場和存檔。測試透過本地程式掛鉤跳房、加速清場並注入決戰勝利，未做手機實機無輔助通關。準備推送 Pages 來源分支，待線上版本確認。

## 20261213g5

- g4 已驗證公開版本。g5 依 AR-053 及 V3 第 48、93 頁製作。js/world/tide-art、tide-surface、tide-ruins、terrain-maps、stage11-art 處理地坪、水光、景深、鐘柱、發光蕈與立繪。js/core/camera、game 調整相機與人物比例，js/ui/hud 與 css/game.css 共用首領列，js/version 登記模組。
- 原生 PNG 無損轉 WebP，兩片式載入後合併，回組逐像素 AE=0。相柳為臨時立繪，四個模型待換。手機尺寸 Chromium 直橫向渲染，修正徽章網址後重跑相柳預警及正式流程，測試以程式完成燈塔及決戰勝利，驗證 2-2 寫入。276 個測試通過。未做 iPhone 實機效能驗收。

- `assets/source/pic/concept/endless_war_terrain22_station.png` 2172x724 2679328 B SHA256 5d1b7c1f229f814807689c78a362d2a0636c93899f6684bafb5ebcbc3b3466bb
- `assets/source/pic/concept/endless_war_terrain22_tidal_court.png` 1254x1254 2844314 B SHA256 3f83af2ea0ac94b3b856bbf1416ec6d0a6a9ff54aba190236911da107de54c78
- `assets/source/pic/concept/endless_war_terrain22_xiangliu.png` 1254x1254 3132440 B SHA256 e02042546942cfacfcba89819606e301f0fb471d0d8847a2c252f3bfd6f51246
- `assets/runtime/bg/endless_war_terrain22_station.webp` 2172x724 2060546 B SHA256 dc2e1ffd9aa9761a5b7fb3d56fbdbabd3a9e15a77d96cfc96442dbb851b9971a
- `assets/runtime/bg/endless_war_terrain22_tidal_court_0.webp` 1254x627 1104788 B SHA256 81428e60ebc4d821c5b08b34f06bb452f2113f870c2fe131d439b54b7f4de06d
- `assets/runtime/bg/endless_war_terrain22_tidal_court_1.webp` 1254x627 1079966 B SHA256 4bcb2888b4936b7f63d183117fe39a18986230a3a7114cbf17df646467a0f6b9
- `assets/runtime/bg/endless_war_terrain22_xiangliu_0.webp` 1254x627 1121894 B SHA256 ce76e3eef681db9248d83bb93877c8534591de0db0082f39ada0a29f33b3de5b
- `assets/runtime/bg/endless_war_terrain22_xiangliu_1.webp` 1254x627 1215138 B SHA256 7d292ccf6668d6ffc9af7e2c56654b71ab63b68832182a1f7643f530df0a2e89

## 20261213g6

- g5 正式站已核對。使用者提供 Dropbox 合輯 c2_7seg_1080_crf26.mp4（1080×1920，24 fps），原檔存 source/video，依第 0、145、290、485、655、848、1042 幀串流複製為七段，解碼比對縮圖序列覆蓋全部 1235 幀。dock 入港、beacon 漁市吊橋、rescue 燈塔、net 舊網、rise 喚醒後、boat 首輪插敘、coat 回港。js/ui/{harbour,review,story}、js/main、js/combat/stage、js/kaiju/index 負責觸發。略過巨靈戰會略過戰內鏡頭，減少動態時保留對話。
- 使用者交付 jimeng-2026-12-13-3660 相柳（1920×1080）原檔改名 runtime/video/kaiju/xiangliu-big.mp4，js/kaiju/{move-film,stage,rules} 中取得主攻且能量足夠首次優先大招。原片朝右，播放時水平翻轉，右向左。八段音軌無重新編碼，data/audio-catalog.json 登錄以 Web Audio 同步。5181「我方召喚大招九首潮湧」原片只歸檔，使用者已取消獸魂。
- 移除召喚模組、I/Q、HUD、冷卻及喚醒獎勵、教學、載入朱厭與暖圖。保留舊存檔欄位不執行，角色共鳴與支援獨立。更新對應 JS、HTML、CSS、三語說明、版本與測試。
- 277 項測試通過。Chromium 手機尺寸正式進關腳本以事件完成守塔、喚醒與勝利，另測開關減少動態、評測直達、劇情連播、手動觸發戰中插敘和大招，確認載入、跳過、原片方向、存檔。未以 iPhone 驗收。

- `assets/source/video/c2_7seg_1080_crf26.mp4`  16719424 B SHA256 655ee4fd1d22fd437affe7c4337dcc94eb051343ed5ad6a7d8a7146d1de3cef1
- `assets/source/video/endless_war_xiangliu_summon_5181.mp4`  17770929 B SHA256 ccd258a55c1ef61017c93b5e2882e60c51989945bcb44035f14e2ff712c5cb59
- `assets/runtime/video/harbour-beacon.mp4`  1660738 B SHA256 cda3edd99916680d86b81e71dc756edbfea48a13ab9fb7237f04e945f9771076
- `assets/runtime/video/harbour-boat.mp4`  3502533 B SHA256 fd5bd71c49c90f2463560b26abbf305106a13a8c8e0e33ffe1cc24c0ea82fd66
- `assets/runtime/video/harbour-coat.mp4`  2642730 B SHA256 c8255fda77ad65fb5a74aebcfed93fda7c0a7418468342690cfe685105ff436b
- `assets/runtime/video/harbour-dock.mp4`  2399531 B SHA256 be80baa53f86172c3fd293d4e6c0387348630dedc20ecc809c623bea1ce93621
- `assets/runtime/video/harbour-net.mp4`  2019721 B SHA256 7dcdc7c96fffe0c18a308a31c76f38d771821c3dfefaada90a766fdd4e92e660
- `assets/runtime/video/harbour-rescue.mp4`  3839362 B SHA256 f0fc3ce00a4962aba7c8583f035c094a90bd284aaefe4ca3cd70d61171085a2f
- `assets/runtime/video/harbour-rise.mp4`  2467792 B SHA256 c2006bcd508d991af904d38e5c532fdc971188dc83afe1b6d2b6ff578175d9a1
- `assets/runtime/video/kaiju/xiangliu-big.mp4`  19449218 B SHA256 a6d5abbf81913bbfcc0cca9aac2d3d2e458e3b2dbf64d57e36f4705782f27e14
- `assets/runtime/audio/sfx/harbour-beacon.m4a`  123364 B SHA256 de3ebfb4aad30bc321c90eb4a1770f05923d1e058301e2cf86cff589dbfebe5c
- `assets/runtime/audio/sfx/harbour-boat.m4a`  165949 B SHA256 a265883fabc82aaa3a183fb862980c7dbda4849fd51860c5c40f75824cc68a17
- `assets/runtime/audio/sfx/harbour-coat.m4a`  167336 B SHA256 bdc7cb4752f03ece374fb1c45d6966a787232619fd805f7b3f206c656b7d4855
- `assets/runtime/audio/sfx/harbour-dock.m4a`  121747 B SHA256 587945c985bdb1c6297405bd291d178f901b14afb7a6f74fbf089a42f446d3a7
- `assets/runtime/audio/sfx/harbour-net.m4a`  144688 B SHA256 e948be487592f1fc6313c3d428b8fbd8d39990c3348dc2ca22caa97a3ba43cba
- `assets/runtime/audio/sfx/harbour-rescue.m4a`  187437 B SHA256 072abac5039a7e2168ca066bea39edb2fa4cd95a2c5166cc16169769498affd2
- `assets/runtime/audio/sfx/harbour-rise.m4a`  177189 B SHA256 5ca563571f54aa1bba56f8a4fca0418db8a9548e15fd6bd69afbf7465c7710f7
- `assets/runtime/audio/sfx/xiangliu-big.m4a`  100061 B SHA256 ea896de9e6ff97fb326bc005e2c09c17b6dca3e26157ca6dba05aaefaaf4ef31

## 20261213g8

AR-053、054、055。六場巨靈戰改用獨立立繪和場景。既有影片、共鳴與巨靈支援分開處理。決戰新版美術與迷宮用 3D 角色分工，後者仍待 Dot。城市加列車與冷卻管，海港加潮水、浮標、碼頭和岸燈。第一章首領拉遠入場鏡頭，第二章補橋與退水文字。
評測直達參數 `?quickpass=1&show=arena&chapter=2-2`，章節可改 1-2 至 5-2，6-1 直達真身，附加 &form=mirror 看鏡身。正常劇情連播不使用直達入口。
本機 Chromium 七組決戰畫面、17 張流程巡檢、第二章模擬完成存檔與跳過帝江後接修復影片均已檢查。281 項自動測試通過。總監複驗確認朱厭鏡頭與港區敵人，指出的通行提示缺字已修。未在實體 iPhone 驗證，未代表每場都以手動實戰通關。素材原圖與 WebP 尺寸、雜湊如下。

- `assets/source/pic/concept/endless_war_terrain11_station.png` 1254x1254 2754319 B SHA256 6b8aa52eebdc499caa8cbf905b0052dc8abf9c7fcbb16aa9efee2a1b9ac31326
- `assets/source/pic/concept/endless_war_terrain12_reactor.png` 1254x1254 2883943 B SHA256 acad2e22f8387213b2d8e0fcaa938e81de31ada2115e2700b2765d0f176d10aa
- `assets/source/pic/concept/endless_war_terrain21_port.png` 1254x1254 3301595 B SHA256 472c387c8b68bb37335a8f9c2a38d880191b4d51a35bf983037552465a73d4a1
- `assets/source/pic/concept/endless_war_terrain_sea.png` 1254x1254 2152694 B SHA256 417bf8c692bc26faea971388a063779abbccd0da0d1e5ae5d6862edceee93b66
- `assets/runtime/bg/endless_war_terrain11_station_0.webp` 1254x627 1035478 B SHA256 3948a692a6855886079ae6fb89b856afd3d8eb4136d067bbf2396ff9659d7191
- `assets/runtime/bg/endless_war_terrain11_station_1.webp` 1254x627 1008170 B SHA256 d8fcc5508e058fa306cd4e97407b46bb19cb557ac7c2b1cf245cd923d4622d74
- `assets/runtime/bg/endless_war_terrain12_reactor_0.webp` 1254x627 1030776 B SHA256 9a596b8b9be9d143f37b55257884a1feb081e3adf1ccaabacca404f2e29d8a28
- `assets/runtime/bg/endless_war_terrain12_reactor_1.webp` 1254x627 1009120 B SHA256 a9a4323865797407f321bce8fef08f0f926cbbaab18b4240183b99f2a037d794
- `assets/runtime/bg/endless_war_terrain21_port_0.webp` 1254x627 1205032 B SHA256 f02cb3e3fab97ba6e55d3a849a995b58d3149452055da7527b322e843448da38
- `assets/runtime/bg/endless_war_terrain21_port_1.webp` 1254x627 1184532 B SHA256 8a332e11695910f3873b3ed84ca1d9605f8942dc26529cfb0f814395ca734af5
- `assets/runtime/bg/endless_war_terrain_sea_0.webp` 1254x627 903410 B SHA256 b82ae27136f81eafdea1ee6bdff09e37227dd08c046033c7a42c07b6a8d08643
- `assets/runtime/bg/endless_war_terrain_sea_1.webp` 1254x627 864604 B SHA256 e699955cc64848ee71e590a0d97dd408fc32a79f1c65661372d3fd279dbc9df4
- `assets/source/pic/concept/endless_war_duel_beasts.png` 1254x1254 2842557 B SHA256 1e49274e12d785fac7a8aa388eebe77986f72c9280c4f398deafd471a16950b1
- `assets/source/pic/concept/endless_war_duel_bifang.png` 1254x1254 2173998 B SHA256 b9e44d9614a36b9bded28a7068b1d47709178c8558706216f73976fef7151058
- `assets/source/pic/concept/endless_war_duel_dijiang.png` 1254x1254 3360304 B SHA256 0c3413caca6fbcd6183262db0e8d0aeb936235527c870ea4b2ed585e4a19a04f
- `assets/source/pic/concept/endless_war_duel_divine.png` 1254x1254 3103834 B SHA256 a6b8887bf245819fa02381ce026c561046d1f901c562c14e950b6a8cfd2c6e6f
- `assets/source/pic/concept/endless_war_duel_sea.png` 1774x887 3135839 B SHA256 11d9e42fcbb7d5e6d7d291974807e1ea0218e078392dff13425a88ac3258d8ee
- `assets/source/pic/concept/endless_war_duel_worlds.png` 1774x887 3204830 B SHA256 0ed3e43eacc3720954bf48e8c0d1409ec7e3ee8077ab6593f8a40b1c0e34c69a
- `assets/runtime/bg/duel/beasts_0.webp` 627x627 551820 B SHA256 9721497b15aa43e5f4cfce0eaa2de6aee081851077511fc854ce2ecb614146f6
- `assets/runtime/bg/duel/beasts_1.webp` 627x627 412038 B SHA256 96650fe68bc67e8a4a9a5fb52eed6afa9507037329cfa4d824d878d1ffc4553c
- `assets/runtime/bg/duel/beasts_2.webp` 627x627 527046 B SHA256 bb65c02f3802878eb6613e86972c34692ede2516c720e15eb8cd3d927226c0ae
- `assets/runtime/bg/duel/beasts_3.webp` 627x627 484240 B SHA256 126dbb3b8d5b1c74d7a53195d065f939544500cefc474a5f2ef53e39d869ac5a
- `assets/runtime/bg/duel/bifang_0.webp` 1254x627 963652 B SHA256 c8d6c504e2c11ef994ed471cb4b18dcc88c0c8bfaedaf2e6aa970814978b3a3f
- `assets/runtime/bg/duel/bifang_1.webp` 1254x627 718394 B SHA256 ae47898998a2deb375223621a1394d8dc014b3819f7ea490d8a4003db32e41d7
- `assets/runtime/bg/duel/dijiang_0.webp` 1254x627 1474176 B SHA256 b3e64cd573dd222f92da59dbcf326f4bea75737601eabfe2bf1561a41d5c78f1
- `assets/runtime/bg/duel/dijiang_1.webp` 1254x627 1086938 B SHA256 ff67382da0a7d0943b7853476a419cd07d3969f5e7f7e4b0eca34fc068004105
- `assets/runtime/bg/duel/divine_0.webp` 1254x627 1276680 B SHA256 5daa2a2bae54ad08215808d554ac0ac3564fe9a372e2922b493c1383285c047d
- `assets/runtime/bg/duel/divine_1.webp` 1254x627 1097630 B SHA256 0f0c493325a569b173487170cf1023b6c4be853a7cd5d0b5fc832fe950e666b1
- `assets/runtime/bg/duel/sea_0.webp` 1774x444 1254014 B SHA256 cf5c2075e5ec66a2442d95ab847fc703baec536b33d2a9988a110e6284c24622
- `assets/runtime/bg/duel/sea_1.webp` 1774x443 1272358 B SHA256 df84a7000dd23bf9827a6e9fa3228d2bf241962e5a0a50e7e934a0053d41695b
- `assets/runtime/bg/duel/worlds_0.webp` 887x444 607160 B SHA256 77f3c1089de666b942849b8b9c74e00dc69e6ba8a5dd24f7e0ca19a900bb73d2
- `assets/runtime/bg/duel/worlds_1.webp` 887x444 653278 B SHA256 297febe8dbfd9b3028cfa18afa4cf7b1d2ab0c7a5c882d32a54c180a5adbb07b
- `assets/runtime/bg/duel/worlds_2.webp` 887x443 606708 B SHA256 c8b637cd5d2f3327fe79200868d06e9e05829023b98217b8ee3bde41f413a15e
- `assets/runtime/bg/duel/worlds_3.webp` 887x443 575896 B SHA256 f4e73d9f607629f9a5de9d4d878a361e8a68cef6aec02184e0ec62e14a123230

## 20261213g9

帝江真身戰從零格開始，精準打中三顆真寶珠，即使沒拿到比例充能，也會將能量補到兩格，可立即使用神焰爆發。兩連勝後的巨靈反攻輪維持原規則。其他五場與司鏡鏡身不受影響。

- g8 用 Chromium 模擬行動版，以加速回合時鐘及鍵盤輸入進行評測戰，未改寫血量或關卡結果。朱厭、相柳、夔、狍鴞、燭龍與帝江真身皆達到勝利，司鏡鏡身進入逆熵。真身勝利離場與按略過兩種路徑均看到修復影片。
- g9 追加三顆起手、兩顆、反攻、普通場及三倍傷害回歸測試，共 282 個測試通過。

## 20261213h0

AR-056 兩張母圖、八張無損切片。車站列車、反應爐、漁舟與龍首使用走道下的場景層，四區橋面依原走道轉折和門檻配置。欄燈隨鎖變化，橋欄只送出鏡頭附近的實例。兩章共四關入口、橋面、兩場首領及 17 張流程巡檢完成，繁中畫面複審通過。修復既有英日介面三項解除機關提示缺字。新舊版對照使用同一台 Chromium 模擬手機，港區入口三角形從未裁切的 112581 降至 63083，非實機幀率。原有地圖、碰撞與劇情保留。

月璃預留 assets/runtime/models/model04.glb，尚未收到模型，仍用過渡頭像。Dot 交付時要先確認骨架、比例、手部及動作，之後將 js/core/assets.js 的 model04 設為 ready 並驗收 2-1 和 2-2 換人、攻擊、技能與復活。頭像在 3D 載入成功後隱藏。

- `assets/source/pic/concept/endless_war_terrain_district.png` 1774x887 3248620 B SHA256 5e8bd75e4f3e682fac0fa2b8090e91ffc7aff58fabe70b43deec156e9719d1e2
- `assets/source/pic/concept/endless_war_terrain_walk.png` 1254x1254 3780431 B SHA256 4837b2e2d0316b5ea8325d591cb531a7172134793c1d971d9317d6347d533637
- `assets/runtime/bg/endless_war_terrain_district_0.webp` 887x444 586846 B SHA256 c91992b00bfff37c61d425941516c317a3a09cd03a317979451f962f5fed51d1
- `assets/runtime/bg/endless_war_terrain_district_1.webp` 887x444 611304 B SHA256 3e2afe9077cb8babdc9ea7cdaf93e3d09d06a712c1e1995ec61e08f912e9d159
- `assets/runtime/bg/endless_war_terrain_district_2.webp` 887x443 622530 B SHA256 7203b2ae1c882be2a64bd6fd61041c8ec7b651212013025ed30a29b07e058f74
- `assets/runtime/bg/endless_war_terrain_district_3.webp` 887x443 656276 B SHA256 3331fd1bd3b523a233810c08b12afbbc001497ef657b73a5d54c2e3bc4a5e57e
- `assets/runtime/bg/endless_war_terrain_walk_0.webp` 627x627 647680 B SHA256 4efe4d022b84993bccc25e06afeb13e3dfbc200ce094e1106f8fccf2281639ba
- `assets/runtime/bg/endless_war_terrain_walk_1.webp` 627x627 669842 B SHA256 825e15ba3bea339301ddba0fd1d681ac93a9cce7061572fbb7ce9ddd1a4385ca
- `assets/runtime/bg/endless_war_terrain_walk_2.webp` 627x627 674608 B SHA256 66ff4917393e79ddc542948c98949e882ebcdd9c257b1d9e4edb71ca58b4795a
- `assets/runtime/bg/endless_war_terrain_walk_3.webp` 627x627 646546 B SHA256 7cf62e637546637b5cdc5324758b521d4991d6a8b37f18121b847582cbee38d1

## 20261213h1

- 前版 h0 e9a5cd16 已上線，32 個線上檔案比對一致。h1 隨本次提交送 Pages，部署結果以正式站為準。
- 更正早前分類。大招〈九首潮湧〉使用使用者提供的 5181（assets/source/video/endless_war_xiangliu_summon_5181.mp4），小招用 3660 突咬。兩支保留 1920×1080、6 秒 H.264 原片與 AAC 分軌，已核對音軌封包一致。js/kaiju/{stage,move-film}.js 依攻方及大小招選片，敵方水平翻轉；data/audio-catalog.json 獨立登記。
- js/kaiju/rules.js 只在相柳獲得主攻時依能量優先尚未展示的招式；若先突咬，下次取得主攻且未滿大招所需能量時補一格。未強迫玩家輸掉對拼。減少動態仍略過影片。
- 首回合蓄勢後的船過場，模擬延遲 1600 ms 重現整片黑底。改為首幀就緒才遮住戰場，略過、失敗、重播仍可銜接；css/arena.css 蓄勢加聚光、能量格數，載入時跳過鍵避開血條。
- tools/tests/{audio,kaiju-move-film}.test.mjs 等 289 項通過。行動 Chromium 844×390 加速回合，以鍵盤輸入首輪蓄勢、第二輪相柳九首潮湧、第三輪突咬，驗證影片及原音 ID、方向、自然結束與跳過。全流程 17 張截圖無頁面錯誤。未驗實體 iPhone。待 Dot 交月璃完整模型。

- `assets/runtime/video/kaiju/xiangliu-big.mp4`  17770929 B SHA256 ccd258a55c1ef61017c93b5e2882e60c51989945bcb44035f14e2ff712c5cb59
- `assets/runtime/video/kaiju/xiangliu-small.mp4`  19449218 B SHA256 a6d5abbf81913bbfcc0cca9aac2d3d2e458e3b2dbf64d57e36f4705782f27e14
- `assets/runtime/audio/sfx/xiangliu-big.m4a`  100001 B SHA256 67e05ecd6e1e0802fbc356bc631904b442e19906aaced7aa472f3db742ca485d
- `assets/runtime/audio/sfx/xiangliu-small.m4a`  100061 B SHA256 ea896de9e6ff97fb326bc005e2c09c17b6dca3e26157ca6dba05aaefaaf4ef31

## 20261213h2

- 修正 g3 將迷宮配樂套到選關與劇情的範圍問題。js/main.js、js/ui/mirror.js、js/core/{game,audio}.js、js/combat/stage.js 及 data/audio-catalog.json 依畫面分流。既有 #31 青銅之鐘（bgm_z6-explore.mp3）於選關、cg20、敲鐘和 cg21 播放。#33 鏡淵裂戰（bgm_z6-combat.mp3）在實際迷宮與守門戰播放，敲鐘後回原秒數。帝江初戰 #32 實惟帝江也，cg23 變身起接 #34 逆神之意。未更動音樂檔及其他迷宮的遇敵規則。
- tools/tests/audio.test.mjs 補充第 21.5 秒開始解謎後續播的測試，290 項通過。行動版 Chromium 由港區切到鏡淵連播，觸發敲鐘並按 F/F/J，經守門、揭曉、鏡身、強制演出、真身，記錄實際播放中的音軌為 31→33→31→33→31→32→34。測試用開發模式跳房及略過首戰，尚未用實體 iPhone 驗證。
- 前版 h1 加速實戰補測六場及鏡身、真結局均通過，24 秒錄屏的蓄勢到過場及相柳兩支影片期間未偵測到黑屏。h2 隨本次提交送 Pages，正式環境需核對版本及以上音軌。

- `assets/runtime/audio/music/bgm_z6-explore.mp3` SHA256 b808e5a95579018bc37b8eac32843d5a368abdf7b213608f4170b0ad2d090cf2
- `assets/runtime/audio/music/bgm_z6-combat.mp3` SHA256 007672f0c7a8703c4a1acc05ec493cd09e9174baed3b7dcb4b12e25bd9e4ed82
- `assets/runtime/audio/music/bgm_s-reveal.mp3` SHA256 9756bd36382aa6523e82d394f74e1d2b609b9a1005a84096f41b6fe473672327
- `assets/runtime/audio/music/bgm_b6-dijiang.mp3` SHA256 65a2c4f60ffcb36f4fab3a5528d6e6611062dcdc3ff805f74c59cbd007a9ec59

## 20261213h3

- h2 在行動 WebKit 橫向 844×390 重現。第一回合蓄勢後播放 port-boat 時，playing 已觸發，currentTime 卻停在 0.017 秒，錄影有 8.12 秒黑屏。Chromium 直片則占 844×1500，超出畫面。原始直片本身無黑幀。
- js/ui/harbour.js、js/kaiju/{index,stage,move-film}.js。沿用使用者第二章救援船原片，從 assets/runtime/video/harbour-boat.mp4 另取橫向運鏡，完整保留 194 幀（960×540、H.264 Main 3.1、24 fps、8.083 秒），原音沿用 sfx_duel_harbour_boat 的獨立 AAC。保留直式原檔及第二章母片。戰前預讀並以 Blob 播放，結束釋放，無進度時保留戰場並接回五句對話。僅此段採用影格確認與短逾時。js/version.js 更新為 h3。
- tools/tests/kaiju-move-film.test.mjs 新增兩個案例，共 292 項通過。行動 WebKit、Chromium 實際進 2-2 決戰，按鍵加速第一回合，完整播放到 ended 再逐句進到第二回合準備。WebKit 同路徑錄影 27 秒無黑段。未測實體 iPhone。隨本次提交送 GitHub Pages，以正式站回讀為準。

- `assets/runtime/video/harbour-boat-battle.mp4`  3036542 B SHA256 1f41ad594f4a5a189d5e276b70c33d8a3fdf8209220a795434521ba9b8f711f2

## 20261213h4

- 標題頁「開始遊戲」改用單次金屬扣擊、火焰破風、G／D 共鳴尾音，與片頭開頭銜接。原創合成母檔 44.1 kHz、單聲道、16-bit PCM、0.78 秒；遊戲檔 MP3 96 kbps，量測 −15.26 LUFS、−2.73 dBTP。v01 保留。已同步 AR-048 需求單、data/audio-catalog.json 及 js/version.js，沿用 sfx_ui_start 的首觸與靜音機制，未變動 BGM 和其他按鈕。
- Node 292 項測試通過。Chromium、WebKit 行動視窗以觸控和鍵盤各觸發一次、靜音零次，均載入 v02。Chromium 測到片頭時間前進；WebKit 本機靜態測試站未驗證片頭播放，未測實體 iPhone。h4 隨本次提交送 GitHub Pages，以正式站回讀為準。

- `assets/source/sfx/endless_war_sfx_ui_start_v02.wav`  68874 B SHA256 26ad972a82ed06234c58c9b97cf0ffd59f31096e2a8bbce5d83f2576f6624cbe
- `assets/runtime/audio/sfx/sfx_ui_start_v02.mp3`  10075 B SHA256 971a70c9e520dc8606fbe640e2a1ee5c17875dae2ca07f69f8fc2cae67160690

## 20261213h5

- 使用者指定圖 3 與 20 招字稿版型。依最後指示保留筆鋒、字距、光邊與角度，主色跟出招者。assets/runtime/ui/ult-gallery/title_weiyan_zh-Hant.png 沿用原圖。19 張透明字稿由 node tools/art/duel-type.cjs NotoSerifCJKtc-Black.otf 產出，OFL 字型母檔 SHA256 3ad2c936d8757c8c4d661394592a40d29bd66351d0e6971310f19b159d380db7。tools/art/ultimate-type.py 同步擴充失敗備援字型。i18n/zh-Hant.json 的 duel.move.* 共十型態二十招，新增的招式名待使用者確認。改名後應重跑字稿工具。
- js/kaiju/{stage,arena-art,move-art,move-film}.js 與 css/arena.css 支援分側橫版插畫、速度線、震動、暫停及減少動態。朱厭只翻插畫，相柳只翻影片，字保持正讀。畢方、朱厭、相柳保留 6 影片。後段大小招共用各型態插圖，大小招分別設計字稿、時長與幅度。即夢新影片待後補。相柳原件從 runtime/video/kaiju/xiangliu-{big,small}.mp4 移至 source/video/endless_war_xiangliu_{big,small}.mp4。行動交付版使用 ffmpeg libx264 8-bit yuv420p high 4.2 crf16 veryfast faststart，保留 1080p60 與原音。WebKit 原 High 10 黑畫面重現，換檔後實測兩招可見。
- ImageGen 生成母檔映射，檔名以 exec UUID 前六碼記錄。b42847 → duel_mirror → mirror_weiyan/sijing。fa8fb2 → mirror_reveal、3e203b → mirror_grace、e5ef87 → mirror_power 分切為鏡裂、展翼、壓境、天光、伸手、授力、覺醒等八張過場。7fc3a8 → duel_moves_foes 與 5d8b6a → duel_moves_mirror 分為 8 張 cutin_duel_*。均保留 PNG 母檔與 WebP 無損遊戲分片。299c42 → cover33b_sky，封面已套到 Suno A 版。
- 使用者授權下載 Suno A 版 817705a8-f3e3-4e38-a7a5-0c5537ed7ced 一次。歌曲 33.5 天光接住了我們，92.76 秒，遊戲音檔 128kbps、-16 LUFS。data/audio-catalog.json、js/core/audio.js 和 js/ui/mirror.js 在眾人失敗與短暫沉默後天光出現時進歌，授力完接 34。cg21 自白全程使用使用者指定的無面眼鏡造型，戰後鏡裂至授力前 32.5 秒強制演出，cg22 加上衛焰接住沈霆與火焰成形的過程。js/ui/{story,review}.js 和 js/kaiju/index.js 跟蹤港區影片播放，刪除影片已演出的重複旁白，保留無片敘事。修復片後以車站再會銜接。
- node --test tools/tests/*.test.mjs 在完整資產映射下 295 項通過。WebKit、Chromium 模擬手機逐一檢視 20 招與 6 段影片，總監複核 9 張。Chromium 加速戰鬥時鐘與鍵盤通關 1 至 6 及鏡身倒轉，真身勝利進復原影片，評測略過真身亦進復原、CG24 與片尾。相柳劇情連播網片後 1/3 直接海瀾台詞，現身片後直接戰鬥。真機 iPhone 未測。WebKit 測試環境曾啟動崩潰，重跑完成。入口 ?quickpass=1&show=mirror 直接到自白，不改正式存檔。交付目標 claude/fervent-ride-4h0vjm，提交時待 GitHub Pages 發布複核。

- `assets/source/pic/concept/endless_war_duel_mirror.png` 1774x887 2277059 B SHA256 1472a9da3d2024736fd91e8ccddebeeb8959692c6c69d42b0ea228cb8ebb54da
- `assets/source/pic/concept/endless_war_duel_moves_foes.png` 1536x1024 3776086 B SHA256 a533bbdcf99c48c7dd0c6fde224f710ec98642b3ce72a521dfac858f0f1033c9
- `assets/source/pic/concept/endless_war_duel_moves_mirror.png` 1536x1024 3193064 B SHA256 0151d01e3e16bb2878381bbe4c0c9657e1840939bda58d7792588f7531238ebc
- `assets/source/pic/concept/endless_war_mirror_grace.png` 1536x1024 2910392 B SHA256 148e37f73b7a62fefaa580632405831112e4e95e4d5fdce50ef34a932228986b
- `assets/source/pic/concept/endless_war_mirror_power.png` 887x1774 3204095 B SHA256 b83971a205de4e028177fa3ca866038562e9d12f662b92c1d74fd5852ac000de
- `assets/source/pic/concept/endless_war_mirror_reveal.png` 1536x1024 3804076 B SHA256 7b3ce19daeae912e9c70fef14bc9f9e3b44c54d8b2d4bb7bf367d7476ce15b00
- `assets/source/pic/reference/endless_war_cover33b_sky.png` 1254x1254 3332012 B SHA256 f76dc7d57e47cec266a287c477ea23b58028d349d50f908964e028d305b38763
- `assets/source/music/endless_war_bgm_33b_sky.mp3`  2192488 B SHA256 ff32ec9201b169f7ed3923d114e6b10dbf60bf28c59efbb62164d41b3840d30d
- `assets/runtime/audio/music/bgm_sky.mp3`  1484972 B SHA256 aedac839aa9abd177b347df5e695778133d4984017591f5959cab1589e81f227
- `assets/runtime/bg/duel/mirror_sijing.webp` 903x878 922118 B SHA256 8c3054f3740d7077d46825f8dd690d53574caadb463dcfd6d82df9c04ca3e77c
- `assets/runtime/bg/duel/mirror_weiyan.webp` 871x878 743430 B SHA256 667f2b77de88d3659e7bc0789ee5e4d32c8d4e5d6ccd1298ac802a56fc0f0b8e
- `assets/review/chapters/mirror_awaken.webp` 440x1010 808406 B SHA256 20e569d815ae8e298b23a3c3fd3b6391e458c862ce7a44a0467ea734e1e77a9c
- `assets/review/chapters/mirror_crack.webp` 508x1024 641048 B SHA256 48be2f3137f0954b490b0e0c11f543e1af10f276c7269e99e552d6dcdd342813
- `assets/review/chapters/mirror_descent.webp` 508x1024 1030074 B SHA256 a7e671560f67047a395d4be3ebd718439edd8efa724a962a3dfea67dfd92d5a6
- `assets/review/chapters/mirror_fracture.webp` 508x1024 901854 B SHA256 651e59162fcb13a6d723080f6f407275dac43a3f9278ddd08136b6284674ef8c
- `assets/review/chapters/mirror_gift.webp` 508x1024 785892 B SHA256 d4543c7e6cabe52944e0b93889357eca61f39723bd0143e5aecf82f41498a60c
- `assets/review/chapters/mirror_grasp.webp` 440x958 666590 B SHA256 ad8b256a08e66674727330f24822ffe1bc8b6d5441c197b4adcf66b25928f898
- `assets/review/chapters/mirror_light.webp` 508x1024 810914 B SHA256 e78909b80c701a621ad5945b206ab0f9889f81c3faaf04139d768b2abeb3a043
- `assets/review/chapters/mirror_wings.webp` 508x1024 968426 B SHA256 95660add2ff0fea619d7a4d66cf2321530066e7d5481ab4f30e42c796542cc06
- `assets/runtime/ui/ult-gallery/cutin_duel_bifang_composition.webp` 764x508 606744 B SHA256 17c0b48367cfa7c11b15504a6cf84f807eefd03ff591fe21f5fa68a438c309ad
- `assets/runtime/ui/ult-gallery/cutin_duel_dijiang_composition.webp` 764x508 777700 B SHA256 907462616c2a16f7bc2dc7a5db4aede746daa98546cbd7c6f690076778988b64
- `assets/runtime/ui/ult-gallery/cutin_duel_divine_composition.webp` 764x508 698340 B SHA256 fb510ed1b6f3e5dfb9a4f5aac97c7cb07a442dfe42a3ded28757d6589b1ba2bc
- `assets/runtime/ui/ult-gallery/cutin_duel_kui_composition.webp` 764x508 654710 B SHA256 c6d80834b51a9d99079c89a0c0e6b8499b4f1c2de90f53c92b26d20d59882e2c
- `assets/runtime/ui/ult-gallery/cutin_duel_paoxiao_composition.webp` 764x508 675980 B SHA256 43911f3c8c05a28d34888b87b05a3b531acf87b57e71069c48f7f40c20433861
- `assets/runtime/ui/ult-gallery/cutin_duel_sijing_composition.webp` 764x508 595486 B SHA256 d979a3f4a04ca64aff7688484326deafb601897e5ed1f7f41394646b05abf265
- `assets/runtime/ui/ult-gallery/cutin_duel_weiyan_composition.webp` 764x508 577250 B SHA256 a34fb23b6dabfd36dd36001674ed8cb8be1aa081cdb5830b5d9ed09574dcf513
- `assets/runtime/ui/ult-gallery/cutin_duel_zhulong_composition.webp` 764x508 685456 B SHA256 980d892fa3b21e070ac91f2ec7ed11a9a34cf52c85c859bb7da055246fc16e40
- `assets/runtime/ui/ult-gallery/title_duel_bifang_small_zh-Hant.webp` 1100x330 152444 B SHA256 9ebfff0abba3f7ca2b987de85b592788a375f3c10971ed139a43368a5bad2921
- `assets/runtime/ui/ult-gallery/title_duel_dijiang_big_zh-Hant.webp` 1100x330 124566 B SHA256 8903e3e0f1807380d6ad778d04f9b38c5df3d996e7aeb5712ec727350d87e3f1
- `assets/runtime/ui/ult-gallery/title_duel_dijiang_small_zh-Hant.webp` 1100x330 165722 B SHA256 fe91c744f74ae98550c0587c6015bd50d6994416e3c9550b4f3385a5b465a0e0
- `assets/runtime/ui/ult-gallery/title_duel_divine_big_zh-Hant.webp` 1100x330 156284 B SHA256 cc2b3379e08ccab5daa58a5bbdd89df787d801145eb9a7457b198f9158d461ed
- `assets/runtime/ui/ult-gallery/title_duel_divine_small_zh-Hant.webp` 1100x330 128228 B SHA256 f0804a5a0fe9cf2ab70ee5bf5445bac4d63c5e56e6f410aa527f886db246dd5e
- `assets/runtime/ui/ult-gallery/title_duel_kui_big_zh-Hant.webp` 1100x330 119112 B SHA256 5e5d4ca5ca9a6f42f6e061411aa6eee2bdac314dff8dbcb4a7ae2fea74850a25
- `assets/runtime/ui/ult-gallery/title_duel_kui_small_zh-Hant.webp` 1100x330 110962 B SHA256 2348c26f41820013cde459d6615423c81edef9d06eea98c3f32339ec84d53d84
- `assets/runtime/ui/ult-gallery/title_duel_paoxiao_big_zh-Hant.webp` 1100x330 144544 B SHA256 eba48ec685cfa61ebba5553653d3bbf2cf2b46b85946a9b11138713e0aa1a105
- `assets/runtime/ui/ult-gallery/title_duel_paoxiao_small_zh-Hant.webp` 1100x330 134424 B SHA256 7f6bcdcaf43d92c93beed68372f1e83eeca77d7b4a6b7dc3c1da42c0329ecb97
- `assets/runtime/ui/ult-gallery/title_duel_sijing_big_zh-Hant.webp` 1100x330 160620 B SHA256 aab91b8d3ed9e6c665933444dbe05ae999f99e496388db6116a122a08fc2737a
- `assets/runtime/ui/ult-gallery/title_duel_sijing_small_zh-Hant.webp` 1100x330 153174 B SHA256 062be694414ab99c8adae4ad392946fd87b4c00b050e2c8128841205084f6362
- `assets/runtime/ui/ult-gallery/title_duel_weiyan_big_zh-Hant.webp` 1100x330 155370 B SHA256 e5cd2b97ba85c8466dabe957b13ec592e05982cc29580310cb3daa7ce6304d52
- `assets/runtime/ui/ult-gallery/title_duel_weiyan_small_zh-Hant.webp` 1100x330 152106 B SHA256 b4861122a7aad7a9e07082c020fa05cc493f922754b370742e2be26c9a745b60
- `assets/runtime/ui/ult-gallery/title_duel_xiangliu_big_zh-Hant.webp` 1100x330 140102 B SHA256 f9ec578242ba74e0c7070284fafcfe923e3306b27db18aed76bf067ad0904c41
- `assets/runtime/ui/ult-gallery/title_duel_xiangliu_small_zh-Hant.webp` 1100x330 141966 B SHA256 9899312f4713e94bfa4304cf52a20c96e6a05b0a1ca3f08d866fc01d953f65db
- `assets/runtime/ui/ult-gallery/title_duel_zhulong_big_zh-Hant.webp` 1100x330 150076 B SHA256 d2885d1649bf7324ce6cc13c721672a2bf8ad46f5e557bee4c121e56d6229e5d
- `assets/runtime/ui/ult-gallery/title_duel_zhulong_small_zh-Hant.webp` 1100x330 147752 B SHA256 0771fb0c01d1502bdda567d17b625c6138d0e160bc9dcdd7a29abd1103fd4c4e
- `assets/runtime/ui/ult-gallery/title_duel_zhuyan_big_zh-Hant.webp` 1100x330 150326 B SHA256 3d2664b5b4d4f67d0be99c1aa73b8ea62cc8d5f1e7f32459bf376bbccb8a70b2
- `assets/runtime/ui/ult-gallery/title_duel_zhuyan_small_zh-Hant.webp` 1100x330 141782 B SHA256 30bf67e0de675bd357ae671aed709e250a5e75c9e831d123798493b045ab24a3
- `assets/runtime/fonts/ew-strike.otf`  100796 B SHA256 e1039cc63fa4e2ef2f2c68a18f860ba478f5e5ea5191e8ece982dbea63a8a2fb
- `assets/source/video/endless_war_xiangliu_big.mp4`  17770929 B SHA256 ccd258a55c1ef61017c93b5e2882e60c51989945bcb44035f14e2ff712c5cb59
- `assets/source/video/endless_war_xiangliu_small.mp4`  19449218 B SHA256 a6d5abbf81913bbfcc0cca9aac2d3d2e458e3b2dbf64d57e36f4705782f27e14
- `assets/runtime/video/kaiju/xiangliu-big.mp4`  7386956 B SHA256 0876721476224c56947176837ad97602ec88d64dba7067c5087839634b442c2e
- `assets/runtime/video/kaiju/xiangliu-small.mp4`  7968311 B SHA256 b7100e82a72ff9085f19f9a48042e1fadca79d457ad04d9a66295d36537ef4b8

## 20261213h6

- 正式模式讀取完整 stageOrder，2-2 勝利可按下一關，舊檔可從雷暴浮城續玩。3-1 至 5-2 依序播放 CG09–19、補入五組轉場與三場戰中對話，搭配夔、狍鴞、燭龍實戰和一般片尾。燭龍戰前採特寫以免提早看到沈霆。沒有替三章載入未完成的迷宮，也沒有製作新影片。
- 每節結束才記進度，戰敗、返回地圖不越關。未開的迷宮暫以故事完成授予該關同 ID 碎片，重播不重複。一般片尾後回地圖，符合 5-2 和 10 枚碎片才開放鏡淵，正式模式無略過決戰按鈕。評測模式仍可連播直進鏡淵，沿用獨立存檔。日後開放迷宮時，將實作關加入 STAGES 並將該節故事掛回對應 beat，檢查跨關接點及碎片。
- 297 項測試通過。Chromium 手機尺寸載入已完成相柳的存檔，確認返回地圖不提早解鎖，以鍵盤輸入加速實戰三場獲勝，核對戰中與戰後對話、片尾入口及鏡淵出擊頁。另模擬 2-2 結算按下一關，核對評測劇情連播 3-1 至 6-1，不覆蓋正式進度。目標為既有 GitHub Pages 發布分支。

## 20261213h7

- 依定稿 STORY.md 補前因與後果。開機讀入擴充台詞，正式模式也會觸發車站管線、首戰黃帽子與月璃代價。港口加進封鎖命令、燈塔救援、海瀾決定同行。港口影片成功就省略對應文字。回收單、白崇的決定、六人重聚與送行卡銜接兩個結局。帝江消散影片載入失敗改用七格圖文，玩家主動略過不重播。
- 三張新畫面沿用 CG09、13、15 和人物設定，對應三罐熱飲、斷橋救人、核心門前。原生 PNG 與運行用 WebP 均 941×1672，提示、母檔、雜湊與狀態見 assets/records/story-inserts-h7.json。進遊戲使用，待使用者美術驗收。
- 298 項測試通過。Chromium 手機尺寸、減少動態，評測連播從序章逐段跳過至鏡淵迷宮，抽查三張新圖對應的旁白。另從鏡淵決戰測試兩次略過、強制演出、授力及真結局收尾。沿用 h6 正式進度。未實作第 3 至 5 章迷宮。

- `assets/runtime/cg/cg09_drinks.webp` 941x1672 342496 B SHA256 c8d7007acd5f6f4b618f8e87390a7ef26c5cb763da85bd8ca515f2698e64fbb9
- `assets/runtime/cg/cg13_bridge.webp` 941x1672 558912 B SHA256 a9da12c49e6e0a22ea9f3eab65e82f3eeee28ff52d7d97a3c0da424e44427236
- `assets/runtime/cg/cg15_threshold.webp` 941x1672 431480 B SHA256 326d860df9055a60b4de25e42689f20fe4be10a0afdf7898011c59028bc2a281

## 20261213h8

- 從浮城、斷橋、回收單鋪陳到燭龍戰。海瀾把名字寫在月璃掌心，石破交代當年堵門的責任。鏡淵以兩人守在鏡外，其他四人入鏡。月璃拒絕司鏡的交換條件，海瀾和石破把敲擊訊號送進鏡中。第一回合後插入帝江真身戰六句合力對話，保留原戰鬥難度與通關條件。真結局回收繩結、掌心與橋的伏筆。
- 新畫面 mirror_anchor 直式 941×1672，對照船員服、旋龜盾、嘉年華海岸與片尾兩人造型，原生母檔與交付追溯見 assets/records/story-inserts-h8.json，已接入待美術驗收。
- 全 299 項測試通過。在 Chromium 手機尺寸，以具備十碎片的存檔進鏡淵，測試用呼叫迷宮完成，鍵盤輸入加速兩戰，確認第一戰倒轉、新插圖、真身戰戰中插段、勝利回程、謝幕與正式進度。評測連播另驗證過場。目標沿用 GitHub Pages 發布分支。

- `assets/review/chapters/mirror_anchor.webp` 941x1672 676630 B SHA256 ae984131562fa486d5df354e30a3f39e522485f3b2118cbcc7444b63d817af19
- `assets/source/pic/cinematics/endless_war_mirror_anchor.png` 941x1672 3311808 B SHA256 7c344eec85ab6d17a5e5c0f2bd907296fdd913804521e5fb6f5b30b5615516c2

## 20261213h9

- 十一關戰前商議各用一幅專圖。05〈作戰前夜〉在簡報圖載入後開始，第一關先求救、裂變、最後鐵路，再到司鏡投影桌。連播用行動圖接區域曲，實玩由 startStage 接手，鏡淵迷宮沿用 33，古鐘 31。保留獨立首領與劇情曲。
- 新增首次巨靈化訓練回憶、月璃遺忘與逆鏡歸還、黃帽子小滿、六人分工。3-1 至 5-2 用圖文呈現迷宮，仍無可走迷宮，三場巨靈實戰。6-1 七房觸發，快速通關補未播段落。避免舊 build-public-story 覆寫擴充台本。
- 共 29 張新 CG，含十一張戰前商議。PNG 原畫、同尺寸 WebP 96 與圖像提示詞見 assets/records/story-inserts-h9.json。附來源與輸出校驗。待使用者驗收。
- 301 項測試通過。Chromium 手機尺寸測得五個迷宮從作戰前夜切換並播放該關曲、連播十一處戰前起樂。正式存檔測試用已解鎖進度，模擬七房清場、敲鐘、加速雙戰獲勝至真結局及回圖。未測實體 iPhone。

- `assets/source/pic/cinematics/endless_war_cg09_rail.png` 941x1672 3685804 B SHA256 6460507d0f5ad5374edfd9320201ccf93567149af25b7f54dc8ee53f39f6cfc6
- `assets/runtime/cg/cg09_rail.webp` 941x1672 913552 B SHA256 0992ab3dc31f74469e7d46ef77fecbe834801ed1f0fb35e99f15eef81d97b022
- `assets/source/pic/cinematics/endless_war_cg10_bo.png` 941x1672 3302009 B SHA256 4146cc64c6e6a091e6ad637488d710af8e363c468bba4785a1b86b325651260a
- `assets/runtime/cg/cg10_bo.webp` 941x1672 794648 B SHA256 533d56a709aaf08e78fb063d857cc13838466c6036df9caf05f61a1b07d7a6da
- `assets/source/pic/cinematics/endless_war_cg13_cell.png` 941x1672 3019775 B SHA256 b88874bad93fe5df1113f9f3645862694f74cf880f124fdd7f152dd6564c1277
- `assets/runtime/cg/cg13_cell.webp` 941x1672 677404 B SHA256 75ab79114aaa92590a0ce465e1f5bca1a736cc42652f3a7c31db09dab030b74b
- `assets/source/pic/cinematics/endless_war_cg14_bashe.png` 941x1672 3333676 B SHA256 0d9bedcc10475a5354418ea7c76081b3742bebe356f7cffa9b1ffdcc0f65e647
- `assets/runtime/cg/cg14_bashe.webp` 941x1672 811432 B SHA256 f8225cc95141b2b9a22381bce83bdca38b52f5f069d5e925aae77f40ebe571e0
- `assets/source/pic/cinematics/endless_war_cg15_archive.png` 941x1672 3034588 B SHA256 14a9a20be9f02bbda8c84df361421d6410bda0981baa135fc0c5b434c4a5fc77
- `assets/runtime/cg/cg15_archive.webp` 941x1672 685588 B SHA256 786af4a0b643d72ede64a2d4bb62d3291b2277d5ac3cb4f751330d7e4d021949
- `assets/source/pic/cinematics/endless_war_cg16_bridge.png` 941x1672 2950984 B SHA256 f1823293753d103023e51ec2ad2c91cf43037b6e57f3916fd33ad76c36d4658e
- `assets/runtime/cg/cg16_bridge.webp` 941x1672 667292 B SHA256 3ea88ca64f4d64f7b3f552f847af353b548b90da8bc0e8121ba8abe526d2967d
- `assets/source/pic/cinematics/endless_war_mirror_unity.png` 941x1672 3333367 B SHA256 b89c2b025e6a618526cd35d6fbe806e36d9ecafb7117f168d16b343733fb9ded
- `assets/review/chapters/mirror_unity.webp` 941x1672 783108 B SHA256 42d45c3eeedbde1b786b027d840f037f1592c1c32c6790c8482c6d2c0e6f29cf
- `assets/source/pic/cinematics/endless_war_cg09_echo.png` 941x1672 3357897 B SHA256 1f5d4f2dc6bc653e6d4d189e3fc8e88848399892e983b73399b05f965eb299bb
- `assets/runtime/cg/cg09_echo.webp` 941x1672 799728 B SHA256 2d294cf6a5dc57b09adf0368f5522156f449f92e2450e69c3392fe61cc00a6c8
- `assets/source/pic/cinematics/endless_war_cg14_order.png` 941x1672 2599981 B SHA256 0bb8412cd54f1ea99fb9da8057d81c12d38e228c1c8cb20e5a7283d660fcf7c0
- `assets/runtime/cg/cg14_order.webp` 941x1672 561178 B SHA256 fe87f7924a545b1bef2396407515eeead0d75bef663cc16465f3d404c139c66b
- `assets/source/pic/cinematics/endless_war_cg15_guard.png` 941x1672 3466056 B SHA256 576fb944c55c0e0cf66cab6e1482c697e550706a68fadfcea0aa13c621216a70
- `assets/runtime/cg/cg15_guard.webp` 941x1672 861220 B SHA256 ac84e9f4deac8f3624aa85878778d3a69854ab5560c8aa442729256b8c1adda8
- `assets/source/pic/cinematics/endless_war_cg16_ring.png` 941x1672 3805404 B SHA256 788328de5eb79f09b4b9b7f71b48e26207a211965e51a0eca75155161515bb33
- `assets/runtime/cg/cg16_ring.webp` 941x1672 948506 B SHA256 f817da711a7ff910ebb696a3f946c095a0c283926d8383a960a838d41f18ceb5
- `assets/source/pic/cinematics/endless_war_mirror_desk.png` 941x1672 3039272 B SHA256 97c834a39a4dff51bad5c53af1989d6df78e46f90cf9ab24ca9fdc4d0c2f4ab2
- `assets/review/chapters/mirror_desk.webp` 941x1672 690518 B SHA256 d2ac0dc5893e095fe5a67ad1c6714612dbf3431d2019803c7daf3fcdfcb02800
- `assets/source/pic/cinematics/endless_war_cg05_lesson.png` 941x1672 2002146 B SHA256 0f85d3a8ab2bdffae54631bf7f5b2ad1ca31edf117d6ab4876cc985548027998
- `assets/runtime/cg/cg05_lesson.webp` 941x1672 291838 B SHA256 2cd24da128e3413af2329141602c2b2efa90fb4b559f88ec6f0a26b60f9c279d
- `assets/source/pic/cinematics/endless_war_cg06_hat.png` 941x1672 2367218 B SHA256 d64a4811e7f42d8f0ea89e08145052683b5c1f0b16f6bb2e88c245474554a661
- `assets/runtime/cg/cg06_hat.webp` 941x1672 412694 B SHA256 46bb3b4b3f75b5e0b10a1c0bce6ebf43cc49123d3b97273a4330ceab23f81380
- `assets/source/pic/cinematics/endless_war_cg12_names.png` 941x1672 2386106 B SHA256 94aeec3b9b5495266b2382388f46a221b9303753052cbaede67de4a976697410
- `assets/runtime/cg/cg12_names.webp` 941x1672 415358 B SHA256 2f1c0dd31e7864974ab80d0696202a878e976aadf6a36a4ba8968b7e810d2737
- `assets/source/pic/cinematics/endless_war_mirror_hat.png` 941x1672 2261159 B SHA256 0d823cfa3936142b2039ddd18192f33d24beda81ac0ed222e39fac80241b509a
- `assets/review/chapters/mirror_hat.webp` 941x1672 373850 B SHA256 a1ae6cd1058ff635cb9e48ca23115176e98f82e567b19c368d16a042944b4962
- `assets/source/pic/cinematics/endless_war_cg01_rain.png` 940x1673 2693932 B SHA256 0e6068c15024a7a20035f3e106f75341f1d6366147a8e5d3e195ca72c35aff98
- `assets/runtime/cg/cg01_rain.webp` 940x1673 588372 B SHA256 1849fbc85abd494757a6c8d613b76d3c5745d1f497c2b98f2b60e1b325c66f4d
- `assets/source/pic/cinematics/endless_war_cg01_sos.png` 941x1672 2167725 B SHA256 9d4e968539bb6227937689c9c59802b0f9dd5076caa961ea6602376f22ea0a44
- `assets/runtime/cg/cg01_sos.webp` 941x1672 374578 B SHA256 06f8ce90240c16e874c3b94d580be1eb23793d6c1d8f4c19d38c23349bb4d21a
- `assets/source/pic/cinematics/endless_war_cg02_brief.png` 941x1672 2468393 B SHA256 1e0c850a2993a804724eaf35856046a7c50d63f0156f78a48be84912ef2349e8
- `assets/runtime/cg/cg02_brief.webp` 941x1672 483140 B SHA256 1f808c3785e8ef97d7ee4ca65ccb35cf3db1d43a48f2b2da578aefd306fb1440
- `assets/source/pic/cinematics/endless_war_cg03_brief.png` 941x1672 2742752 B SHA256 3b3148aee5be95c350a7ecb162e9bf6751ac0ebc050d5b032afc578316a2000b
- `assets/runtime/cg/cg03_brief.webp` 941x1672 579864 B SHA256 74a86e98041a7a73c13051ef9e912d42092c69f7071883289801148f80c8b035
- `assets/source/pic/cinematics/endless_war_cg07_brief.png` 941x1672 2887294 B SHA256 a803648809e84d3ac33277edc3a7fa8fbc7b92ea1d2a5670dcee3054364c01b8
- `assets/runtime/cg/cg07_brief.webp` 941x1672 633194 B SHA256 b19140e99d43b0ae16c689dd46d0420d2a917ae555b352f2389a61d7c5b01234
- `assets/source/pic/cinematics/endless_war_cg08_brief.png` 941x1672 3218008 B SHA256 0fafc5c4fa12c499753f3dab26b13ccc103e9983cbde48a8ba831d94b7ac19dd
- `assets/runtime/cg/cg08_brief.webp` 941x1672 775392 B SHA256 cf8c750365bedc6b939a4778c3606894ecac5d47bad8c48f589919d8e668b8b0
- `assets/source/pic/cinematics/endless_war_cg09_brief.png` 941x1672 2947954 B SHA256 f1fdb308868274e9a3266a57731bde9899ef2afb9dba72fffe5d3c3cecb6c3b9
- `assets/runtime/cg/cg09_brief.webp` 941x1672 660142 B SHA256 2b360daddc3c75af3cff4856ecc980edbbac9c3b90f47726bb26a35c50e4ca0b
- `assets/source/pic/cinematics/endless_war_cg10_brief.png` 941x1672 2823411 B SHA256 1cb144a5549729031012545278b7edd96a8163f514e5e963977b8829bec30214
- `assets/runtime/cg/cg10_brief.webp` 941x1672 623438 B SHA256 f01a67eae68e667cc81d8f9a68fd7865161962cc3aa47f5ba38848d1d65f8a96
- `assets/source/pic/cinematics/endless_war_cg13_brief.png` 941x1672 3108053 B SHA256 1a60c549e0e5fb2762155d37dee069d9cf1d28cc65672e80dc813ed4cf6ddb76
- `assets/runtime/cg/cg13_brief.webp` 941x1672 698638 B SHA256 278c0dd64250c2924c8350d7dcb21cc994f19a166aac662e08d7db4dba70b1d0
- `assets/source/pic/cinematics/endless_war_cg14_brief.png` 941x1672 3091829 B SHA256 ae629b8537d541324b1eaa5fa8f28be64daa714f8d4a86301523196d3bcf3a4a
- `assets/runtime/cg/cg14_brief.webp` 941x1672 743408 B SHA256 7a4625eb57d5c67d4dac04e1d03c03406ec2d03edf9900d420776b72e63abd61
- `assets/source/pic/cinematics/endless_war_cg15_brief.png` 941x1672 2865794 B SHA256 2426ef7ab718f21eccf68bf2b68964bcd840b5bf5b2b6bd94426f08a925aabd4
- `assets/runtime/cg/cg15_brief.webp` 941x1672 592246 B SHA256 da9137a59fdfaebd005b5974fda742465b40aff9a571b1670ec1e433f220c75e
- `assets/source/pic/cinematics/endless_war_cg16_brief.png` 941x1672 3138337 B SHA256 2cfc108d00ec83d06d25b894f8c06c591db065db2cbdd8786422f58dcabb134c
- `assets/runtime/cg/cg16_brief.webp` 941x1672 748326 B SHA256 ed15f6dd4bf310b0590da7a3a4a95457161fa1616ea6af66e2ef95c5646e5770
- `assets/source/pic/cinematics/endless_war_mirror_brief.png` 941x1672 3412700 B SHA256 54005403ea6d2d6a612fdf3c7777e6c53505ed05d34efc16d837135ee882d317
- `assets/review/chapters/mirror_brief.webp` 941x1672 847982 B SHA256 0f1fd9e85180d1da3597460de21242136a23cdf6d9e07b59a9b894aa37d25019

## 20261213i0

- 版本從 h9 接續 i0。進出作戰前夜時提前釋放更早且仍在淡出的音樂，保留本次交叉淡化，避免快速跳過時同時播放三軌。資料、台本與 29 張圖均沿用 h9。
- 302 測試通過。Linux WebKit 原本在快速點進關卡時曾關閉頁面，調整後已重測 1-2、2-1、2-2，均收到遊戲音樂播放與時間推進，實機仍待驗。

## 20261213i1

- 使用者提供即夢 7847，原片另歸檔。1280×720 60fps H.264 CRF16 level 4.1 +faststart，約 6 秒，原音 AAC 串流複製並交給音效匯流排。普通畢方在 1–5 章蓄勢播放，未出畫面超時、錯誤或減少動態用同角色大招構圖。其他角色、鏡身戰與神焰形態只用各自大招圖，角色色蓄勢，不觸發傷害。
- 暫停、跳過共用小切角樣式，顯示 30×30，點按 44×44，載入中維持同位置。303 測試通過。Chromium 以遊戲內選招驗證完整播放、暫停/恢復、跳過、錯誤回退、能量 +1 無傷，大小招仍結算及兩鈕位置尺寸一致。未測實機。

- `assets/source/video/endless_war_bifang_wait_7847.mp4`  14483074 B SHA256 4b264f4e72bf91e7a9b96bf9049b78ee7797c281f8b4b2cb5943363aa6f3cb00
- `assets/runtime/video/kaiju/bifang-wait.mp4`  5353416 B SHA256 1cb4bb3c99c073d2a8bba97ba4199a9a82fdaf26da484107c79f1adac59e928e
- `assets/runtime/audio/sfx/bifang-wait.m4a`  99752 B SHA256 5595c67fb5e6250cb28ef31e0aa0e5ab2c4e4437182eb294bc5ec7f282c5c9ea

## 20261213i2

- 五人支援橫幅沿用本人與巨靈圖，以各人主色分層收束，中央留給招式和角色。暫停同步凍結，減少動態呈靜態。303 項測試通過，Chromium 橫向檢查五人、暫停、收場與減少動態。

## 20261213i3

- 以 i2 為基底。i2 線上 59 個檔案位元核對完成。i3 的正式關卡、評測與劇情連播共用 SEA_BEATS，在九井喚醒後插入 tideWings，尾格銜接 harbour-rise；無影片以 tideRise 承接。戰後嚴烈以紅色通訊下令，金環收緊時海瀾母親失聲，三人拒絕收核，敲三下由白芷拉回。獨立劇照 cg08_wings、cg08_order、cg08_core 對應同名 endless_war_*.png，前者只用已補回手臂版。
- OpenAI ImageGen 新繪。依專案角色設定集 sheet06/08/09、cast02/09–13、cg21、cg08、三位既有角色立繪與港區影片取景。保留透明母圖，逐格轉 WebP，檔案依下列雜湊。dialogue_harbour 2×2，每格 627px 方形，依序石破、白崇、嚴烈、朱厭人身。dialogue_divine 3×2，每格 512px 方形，依序儵、忽、西王母、刑天、燭龍、司鏡面具。劇情、群戲、鏡淵、戰中對話與支援使用發言人立繪，旁白不疊。整張設定圖不進首屏。
- 305 項測試。Chromium 390×844 連播含略過戰鬥至真結局，橫式 844×390 戰鬥準備、戰中半身與直式 390×825 對話取景。圖層調整後已抽查戰前與神殿、授力。實體 iOS 待驗。第三至五章為劇情與巨靈戰，無可走迷宮。提交後由既有 Pages 分支部署。

- `assets/source/pic/cinematics/endless_war_dialogue_divine.png` 1536x1024 3103561 B SHA256 3fdac4726e96026119eefe2678975cbf34d1b379ea3eb5230a1c2c780d11a1ad
- `assets/source/pic/cinematics/endless_war_dialogue_harbour.png` 1254x1254 2242181 B SHA256 41e77cb54fa9db5c0b17cab984486999781324ac0f3462e43aa21df49fcd1ebf
- `assets/source/pic/cinematics/endless_war_cg08_brief.png` 941x1672 3218008 B SHA256 0fafc5c4fa12c499753f3dab26b13ccc103e9983cbde48a8ba831d94b7ac19dd
- `assets/source/pic/cinematics/endless_war_cg08_core.png` 941x1672 2675846 B SHA256 276b26caef093c79c645a47f04b7dc94ede36238a09b6a25989d14481026132b
- `assets/source/pic/cinematics/endless_war_cg08_order.png` 941x1672 2560661 B SHA256 3799d7062821ca235773f7d89751a05b5c1caf7da01e4e596b26a41c28819494
- `assets/source/pic/cinematics/endless_war_cg08_wings.png` 941x1672 2796108 B SHA256 c7c4fb8ec9e1e295c66e304df722b8f92bdcd8f16798b2ed6fb0f1621df04090
- `assets/runtime/cg/cg08_wings.webp` 941x1672 512760 B SHA256 d45de246aaa59d76178a5714eb809069961d32225138d6e5e804532ade83bd6c
- `assets/runtime/cg/cg08_order.webp` 941x1672 454786 B SHA256 33ad6b61630889a0394e0445ff5be77be6f6e172e079167d19712d1bd0ae1ef3
- `assets/runtime/cg/cg08_core.webp` 941x1672 466740 B SHA256 c449ec8086232607f1bddd79128c08e7a2c43e28501e96719cf336b8a1bbf2ff
- `assets/runtime/portraits/portrait_baichong_neutral.webp` 627x627 122346 B SHA256 557b266a8e5cf3de42feb498db6cf67372fb1dc541f68b29c3dc5ea92b8f22b1
- `assets/runtime/portraits/portrait_dragon_neutral.webp` 512x512 144802 B SHA256 9a9c9c96c9cf0a0c3fc6b7fd29d8d56fc8b3d773177a845959c1b4c542fb87a2
- `assets/runtime/portraits/portrait_hu_neutral.webp` 512x512 120608 B SHA256 802b7ce274eace26aecd6c4411c50f506763c5e709a20ac8c801159c21001939
- `assets/runtime/portraits/portrait_queen_neutral.webp` 512x512 138972 B SHA256 6bff7e10d128929d28cd4fbb6b7f26d2e8c87f91937b4ba19bb6641ff3383741
- `assets/runtime/portraits/portrait_shipo_neutral.webp` 627x627 141278 B SHA256 4e91c5363ba00a05f626b6a28e16578a0c6d4f2d26fe4650c222cc139c6285d7
- `assets/runtime/portraits/portrait_shu_neutral.webp` 512x512 109288 B SHA256 ae36064f25c78f2303dd7f410a5bae4851e4ded1365c2a573be3340eb3852753
- `assets/runtime/portraits/portrait_sijing_mask.webp` 512x512 98776 B SHA256 57baa4a61a010d2f505f1ebe924b92e1e431f04a78e910939e622b87aded07fc
- `assets/runtime/portraits/portrait_xingtian_neutral.webp` 512x512 108500 B SHA256 d1effbcf5d4cbd6ca4d2108cc58dbb4d52b88de5ab0843ba407237da9edcd1d2
- `assets/runtime/portraits/portrait_yanlie_neutral.webp` 627x627 116844 B SHA256 7957ea008b1466d51feaf8e6b0ba19c39ee2b47e49532f9dc3f6cf853299c4cc
- `assets/runtime/portraits/portrait_zhuyan_neutral.webp` 627x627 116084 B SHA256 6e4bdb81e2f20426aa85f8f8ea067bca4a89373351f041f819c55d86ad1d09a6

## 20261213i4

- 劇情連播與關卡共用過場。十片鏡子、末班車、小滿、奇蹟代價、前一班礦工、五人接力與六人歸一補完。已補相柳收網後落地、雷塔、礦坑及崑崙畢方出場與收束。院長鏡身段保留人身戰。三至五章仍為劇情與巨靈戰，沒有新增可操作迷宮。
- 18 張無字過場插畫，依現有角色立繪、巨靈招式圖與章節設定由 OpenAI ImageGen 新繪，繁中字幕另疊。已在聊天展示遊戲預覽，依指示接入更新版，待使用者美術驗收。cg09_hands 取左、中、右三格為 cg03_static、cg09_lever、cg09_train。cg10_hands 僅取左、右為 cg10_cup、cg10_spark。中格缺手不採用，改用整張 cg10_lift。cg10_band 只反轉底圖，左腕依角色自身方向。其餘同名 PNG 對應 WebP。舊劇情與版本替換圖、片另存 assets/_alternate/cinematics，索引附雜湊，舊插圖保留原路徑。
- 白芷九尾、沈霆夔、石破旋龜、海瀾文鰩、月璃燭龍分別對應 cg03_fox、cg10_drums、cg13_shell、cg14_fish、cg16_sun。cg10_change 是失控的過渡。cg10/14/16_wings 為畢方。cg16_fist、mirror_tremor 回收左手伏筆。
- 19 段短聲音。中文以 Kokoro-82M（Apache 2.0，zm_yunxi、zm_yunjian、zf_xiaoxiao）合成，孩童以調音處理，群眾多軌疊合，另有呼吸與專案原有 boss_die v03/v04 加工的吼聲。storyCues 按台詞鍵配對，改台詞索引時同步調整，已加自動檢查。畫面速度線與晃動避開字幕，減少動態時停用。戰鬥用雙方圓框與戰中頭像。
- 306 項測試通過。Chromium 390×844 評測連播以略過決戰走完兩個結局。Chromium、WebKit 390×825 及 844×390 檢查左手、巨靈、字幕與圓框。19 段音效解碼，實測觸發、略過、靜音。實體 iPhone 待驗。

- `assets/review/chapters/mirror_tremor.webp` 941x1672 384622 B SHA256 3c8667c16e46e43ab5cfeb5095fd45ccf09b28d7159b29fe923d71652bb14315
- `assets/runtime/audio/sfx/story_back.mp3`  20419 B SHA256 14c90f9eadacbb6fe3a094509319f620ee15c27610a98a062da4a354f0d1907b
- `assets/runtime/audio/sfx/story_breath_f.mp3`  8194 B SHA256 f4aa71700540e29823d32fd17eea4a6351492506bdf4efc5c3826e9bab8908d9
- `assets/runtime/audio/sfx/story_breath_m.mp3`  6313 B SHA256 2902876eb6cd968d81b5f6cc5bf62a087d721ad9e446a1091f375446ef984b44
- `assets/runtime/audio/sfx/story_brother.mp3`  21359 B SHA256 754cdad7f0c82ed0f2a24587239b7fdc30a43dda2604940a35de98cb7439d0a2
- `assets/runtime/audio/sfx/story_child.mp3`  22927 B SHA256 42929ac2d12d59ab666f0e55e2ffc09364811ddd7d2b443166e45562374f083d
- `assets/runtime/audio/sfx/story_dean.mp3`  22300 B SHA256 179d8c5b9dcece1ca22a4777c2bfa93656bd79e04221fc0e17f2fd3bd5539471
- `assets/runtime/audio/sfx/story_father.mp3`  27315 B SHA256 4512a2701a55cd5488de9cb3a29977820f512c55488601df932be3007bbb8ba6
- `assets/runtime/audio/sfx/story_god.mp3`  19479 B SHA256 f1e6bfd816e7107ee58d2eb673085efc49501443d1036dce01a7ce0a5e7ac598
- `assets/runtime/audio/sfx/story_growl.mp3`  26375 B SHA256 43dd67c5971117b4ae904628998cbdb7995427c209d9cd69fac7f338e17b7550
- `assets/runtime/audio/sfx/story_hailan.mp3`  17911 B SHA256 b0e8c3df433e87dae9cb455da73b786ab2dceefc8c534e7e79dab1957bd38878
- `assets/runtime/audio/sfx/story_order.mp3`  32017 B SHA256 744e8829e3487f19c402429120a4a27c3ce032d29398ca28492e239be89346f2
- `assets/runtime/audio/sfx/story_panic.mp3`  44556 B SHA256 eaad9c9119163b636ceb89f7661f25d94132fdeed492d322c162e536ca1ccbd0
- `assets/runtime/audio/sfx/story_return.mp3`  14463 B SHA256 85817647f850b1154c19591b9804c7bb31d90c7e69b4b419d86a38249a31d4cb
- `assets/runtime/audio/sfx/story_reunion.mp3`  44556 B SHA256 4446334a3ff171c842fcd519fbec154b4e6e498dffe9342839f744ae8170d8fc
- `assets/runtime/audio/sfx/story_roar.mp3`  21046 B SHA256 81cbe6988523e5a381eafb73f2cf822e22d39e28364b2d79b96b17db3fa7a46f
- `assets/runtime/audio/sfx/story_shout.mp3`  17911 B SHA256 e612ea1043e21263d018fdb57548b4a8f87a9355000a17fa5f3c683ffcab8381
- `assets/runtime/audio/sfx/story_sister.mp3`  13209 B SHA256 8f915a925c260daddc8cb96777f010c07f7d52a63e32ea3a6759392f077edf5a
- `assets/runtime/audio/sfx/story_woman.mp3`  12582 B SHA256 666714c0e0765532044a7858bdb9c76b5afeef93df70929c6bb64796308f2a9b
- `assets/runtime/audio/sfx/story_yueli.mp3`  15717 B SHA256 b25958a5359c8e3e3a9c3bcdd9baaba6ae244d69905262c807a2b46953aa6789
- `assets/runtime/cg/cg03_fox.webp` 941x1672 511668 B SHA256 c987872817bc6091fbbd26219919878f6bfac5f8274fb8f52b07be51aac7db23
- `assets/runtime/cg/cg03_static.webp` 504x1024 165814 B SHA256 613919a1da3f542c0ae5fc7948fecbc32fe0b0ab3fcdd5c2ed2a7636ef0fbe29
- `assets/runtime/cg/cg09_lever.webp` 504x1024 209530 B SHA256 065b5a9726fe57c20cdd1cd4fb77510cbb3965b2d00479edbe7e955f32601c1a
- `assets/runtime/cg/cg09_train.webp` 504x1024 141416 B SHA256 3ccef4d65047e840c3f40e03147a51d53c0ab320756331615be28b815d838a47
- `assets/runtime/cg/cg10_band.webp` 941x1672 404378 B SHA256 1e2dc655317e87e72806a3de61dbfb36316b8fecd6edf8e2ffa3afc654e16bf6
- `assets/runtime/cg/cg10_change.webp` 941x1672 643320 B SHA256 87b94ccd5784fa898a9ef12f38f175d3caa1b491681eb1d4ca30cbf6531a098b
- `assets/runtime/cg/cg10_cup.webp` 504x1024 168246 B SHA256 49a3c4015215de53f55351336176b21ff6ac2a5607e715fbd617c8f034c02ff9
- `assets/runtime/cg/cg10_drums.webp` 941x1672 532904 B SHA256 ad796235798a24d39b0126b24504c50a2ae301128251fddc05cd4f52d653c37a
- `assets/runtime/cg/cg10_lift.webp` 941x1672 535288 B SHA256 65964f0cdba6c9feefe96b7d16ea2a84552d84169d41bfd9d929b8918918afe6
- `assets/runtime/cg/cg10_spark.webp` 504x1024 198560 B SHA256 bd7beb5bf25f77f6cdfddcab4644548037d3e0483bf66dbb53d8c82bed824ce7
- `assets/runtime/cg/cg10_wings.webp` 941x1672 704204 B SHA256 8fdb51495b5018cf688a6bd968ead22638f2b0cdc4688c4c8e0a0a39d4dbe5ae
- `assets/runtime/cg/cg13_shell.webp` 941x1672 589300 B SHA256 450ca3f63e3faa9984bc40a5c1844b45ac1782d4a006dbf92e3eb03e977c3cca
- `assets/runtime/cg/cg14_fish.webp` 941x1672 640918 B SHA256 11eb992ac6572515b1aad5a39494bb84bd6a9858ad457b0f352dacc982a1135a
- `assets/runtime/cg/cg14_wings.webp` 941x1672 536046 B SHA256 79c1e36b27a9f9e31bf820f464956526cdb171f9b6283ee09a146eac4b5c6b76
- `assets/runtime/cg/cg16_fist.webp` 941x1672 433638 B SHA256 8d58e6f89d09025eee6453aa0021d6b0cca4ddb00e21bdd64c3c4fdf380aeca1
- `assets/runtime/cg/cg16_sun.webp` 941x1672 588164 B SHA256 08b22dc9b6e95a0e8155ca50d4d9712ffb1adb0ba9ed789c6c83d896c55d5899
- `assets/runtime/cg/cg16_wings.webp` 941x1672 615816 B SHA256 4d576fbff6d57b3f6d962b52c1324a18c854ad27a84df3ab8f4ff8f6f0e0fbab
- `assets/source/pic/cinematics/endless_war_cg03_fox.png` 941x1672 2984731 B SHA256 4bb7978ca0233f26b2122da1be34b888fad611655b1d0da6b9bdee3732767318
- `assets/source/pic/cinematics/endless_war_cg09_hands.png` 1536x1024 3043743 B SHA256 3e19cb2de7ec693316716e2ddf4c8dcd7ff93feae4ec566a41f5aa642720eba3
- `assets/source/pic/cinematics/endless_war_cg10_band.png` 941x1672 2709349 B SHA256 3cc90617d633ef44f931173e913b0caa73e85af74843ff6e16436f12f998ec09
- `assets/source/pic/cinematics/endless_war_cg10_change.png` 941x1672 3368589 B SHA256 a2448c78a1606355a8bcdc23a4be4dc0eb267a9b17f83e0c6e863f00b3171dc4
- `assets/source/pic/cinematics/endless_war_cg10_drums.png` 941x1672 3032286 B SHA256 9f0844f9f5c98e16e9d6b7453aceb862d07ee416fe4a674d845f0e4381296819
- `assets/source/pic/cinematics/endless_war_cg10_hands.png` 1536x1024 3072388 B SHA256 4beded1efb1f2e256a57a69142429c71a546ee546130e52a21d35c3b14e421d3
- `assets/source/pic/cinematics/endless_war_cg10_lift.png` 941x1672 2937874 B SHA256 78906a9a36bb4825eff18a82fabd56d157e28074483b7e378aa78b6d1494f7e9
- `assets/source/pic/cinematics/endless_war_cg10_wings.png` 941x1672 3479385 B SHA256 fbe9cdef5be7277092f86e40e2ca6f6f7b693e7371f17af9f50556d95433d32d
- `assets/source/pic/cinematics/endless_war_cg13_shell.png` 941x1672 3149834 B SHA256 7f4cb1c81d3f8462743e883d527af3caa8282febc0807df4bb3e57f8ad0aaf41
- `assets/source/pic/cinematics/endless_war_cg14_fish.png` 941x1672 3201780 B SHA256 2159b5abe232409b46a3642c5b704fe631a931a769d11e97ebdd853e98d528b9
- `assets/source/pic/cinematics/endless_war_cg14_wings.png` 941x1672 2925251 B SHA256 c678da1b612c734c50519bc31e5700c811fc12a49dfff80ce97666050deebde7
- `assets/source/pic/cinematics/endless_war_cg16_fist.png` 941x1672 2667001 B SHA256 e4cbdaea1151403d0bedebec7b41400c2085b373b99ac2fcf62599f49092bbbf
- `assets/source/pic/cinematics/endless_war_cg16_sun.png` 941x1672 3178768 B SHA256 d2074a37cf74cd1f326b6e5dcd15bae6d92ac44f0ed5fd49f422a10bb324495e
- `assets/source/pic/cinematics/endless_war_cg16_wings.png` 941x1672 3110285 B SHA256 044949696982bbcf55c9650546c0bb3024940ac04b6902eee405698743506056
- `assets/source/pic/cinematics/endless_war_mirror_tremor.png` 941x1672 2671249 B SHA256 bffd5bf6f09eeea7ea5ddcda762bfb77a082dab8174c31f46b0b5985139bcb6c
- `assets/source/sfx/endless_war_story_back.wav`  78020 B SHA256 63e2d23df408c6ac9754b5bde7b26a9b724c40c03611870ff029d3014fdffc23
- `assets/source/sfx/endless_war_story_breath_f.wav`  29790 B SHA256 0d9e5e9868683ef0f7ccc68cc5ee90baf43272444facf03f41460f2e1923d5a7
- `assets/source/sfx/endless_war_story_breath_m.wav`  21752 B SHA256 13d01c9342f38c6b9c816d84b598ab4b85a7babd695eb669fde40b02ff9587b9
- `assets/source/sfx/endless_war_story_brother.wav`  82250 B SHA256 64d24e03e1d762a8712b347815e0f9f18d9f980b174376536cfff8e73be70ef1
- `assets/source/sfx/endless_war_story_child.wav`  88834 B SHA256 13f5938e0b9521e56ffaf41106b89965ccf3a87044dfe36c1bc7b97479d6a16a
- `assets/source/sfx/endless_war_story_dean.wav`  86088 B SHA256 4bfdee5f378bb9c651a4ac127c584e615a1a4f360095bf786a2ec9908a2d00d5
- `assets/source/sfx/endless_war_story_father.wav`  105442 B SHA256 3b7fae1e8c2fd1994a4d03f92d25f655c1a43427ee6fe635d1a5575e4d1f420f
- `assets/source/sfx/endless_war_story_god.wav`  75264 B SHA256 95a5cf651263b258afec6ea9285f1dfb6fae9ad35d12797a114bf72bcbffd437
- `assets/source/sfx/endless_war_story_growl.wav`  101802 B SHA256 beb91221573c184a9df42b554e4a9954ba0dc967cbc1fe8c573defa692b8ee9f
- `assets/source/sfx/endless_war_story_hailan.wav`  68846 B SHA256 6eb9e3b6c2bcfc20b924fded64a141883c6b7e207ce268ddb54e6f3173fd3076
- `assets/source/sfx/endless_war_story_order.wav`  125320 B SHA256 b5bdf9e669c4b5f7c5546c1d0729266d962faf1972b489259e2e5e78f8e5acfe
- `assets/source/sfx/endless_war_story_panic.wav`  175244 B SHA256 04fb051415e826409c7097599c650ab90614472af63d0035aceb62aa80d767aa
- `assets/source/sfx/endless_war_story_return.wav`  54780 B SHA256 0c71476b0c7ae3b3a0b85b01ea8bf2fce77e3a8d2834c650ca8f016e04411af8
- `assets/source/sfx/endless_war_story_reunion.wav`  175244 B SHA256 cb1e32b06aa06cc180e7534757872e82f037aec3379efedb2e7cb12d479ad110
- `assets/source/sfx/endless_war_story_roar.wav`  80682 B SHA256 9fc4e3e80c0e499cfb579e7ad82b4f22afedbacdcd30a538376830356d27214e
- `assets/source/sfx/endless_war_story_shout.wav`  68374 B SHA256 5a304e1ec8cd1a57d691eb9a119ae1be4007aec954ac097c3eea7ac2d82b6475
- `assets/source/sfx/endless_war_story_sister.wav`  49766 B SHA256 cbe08adee94fda03bf4c983ee8c34c98a45207af6f28579dab3e07f302bc9aea
- `assets/source/sfx/endless_war_story_woman.wav`  47310 B SHA256 3054584046684c1d36d2b2190e02aa8a619ea89edc67f3941ddf6a0223db60a7
- `assets/source/sfx/endless_war_story_yueli.wav`  60086 B SHA256 2948d2f17a1f2100b7873499951e05677c8f8c97ce36bdce4f8ab944c1e87d95
