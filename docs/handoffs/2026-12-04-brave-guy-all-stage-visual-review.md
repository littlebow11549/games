# 勇氣超人｜全 16 關視覺審稿

依劇情登場順序排列。點選原圖可看原生細節。1-1 是四張高清圖拼成的實機基準，其餘 15 張為本次新繪的完整關卡構圖，等候使用者看圖。

[每關的動線、預定分區及環境動態](../art-requests/2026-12-04_brave-guy_all-stage-visuals.md) · [1-1 的無縫拼接經驗](../references/2026-12-04-brave-guy-seamless-stage-maps.md)

| 劇情關卡 | 高清分區規劃（欄×列） | 審稿原圖 | 原圖像素 |
|---|---:|---|---:|
| 1-0 宿舍房間 | 1×2 | [開啟原圖](../../02_brave_guy/assets/_alternate/stage-map-review/brave_guy_scene01_1-0_route-review.png) | 1122 × 1402 |
| 1-1 教學大樓長廊 | 2×2（已拼） | [構圖母檔](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_scene02_campus-route-detail.png) · [四區高清素材索引](../../02_brave_guy/assets/records/brave_guy_asset-index.md#ar-025-教學大樓四區高清試走底圖與動態遮罩) | 合圖 2034 × 2540 |
| 1-2 籃球場 | 2×3 | [開啟原圖](../../02_brave_guy/assets/_alternate/stage-map-review/brave_guy_scene03_1-2_route-review.png) | 1122 × 1402 |
| 1-3 教官室與司令台 | 2×3 | [開啟原圖](../../02_brave_guy/assets/_alternate/stage-map-review/brave_guy_scene04_1-3_route-review.png) | 1122 × 1402 |
| 1-4 校門口 | 2×2 | [開啟原圖](../../02_brave_guy/assets/_alternate/stage-map-review/brave_guy_scene05_1-4_route-review.png) | 1254 × 1254 |
| 2-1 黑森林 | 3×4 | [開啟原圖](../../02_brave_guy/assets/_alternate/stage-map-review/brave_guy_scene06_2-1_route-review.png) | 1122 × 1402 |
| 2-2 夜晚的村落 | 3×3 | [開啟原圖](../../02_brave_guy/assets/_alternate/stage-map-review/brave_guy_scene07_2-2_route-review.png) | 1254 × 1254 |
| 3-0 加班的辦公桌 | 1×1 | [開啟原圖](../../02_brave_guy/assets/_alternate/stage-map-review/brave_guy_scene08_3-0_route-review.png) | 1254 × 1254 |
| 3-1 一樓大廳與打卡機 | 2×3 | [開啟原圖](../../02_brave_guy/assets/_alternate/stage-map-review/brave_guy_scene09_3-1_route-review.png) | 1122 × 1402 |
| 3-2 開放式辦公室與茶水間 | 3×3 | [開啟原圖](../../02_brave_guy/assets/_alternate/stage-map-review/brave_guy_scene10_3-2_route-review.png) | 1254 × 1254 |
| 3-3 會議室 | 2×2 | [開啟原圖](../../02_brave_guy/assets/_alternate/stage-map-review/brave_guy_scene11_3-3_route-review.png) | 1254 × 1254 |
| 3-4 客服部與匿名留言板 | 2×2 | [開啟原圖](../../02_brave_guy/assets/_alternate/stage-map-review/brave_guy_scene12_3-4_route-review.png) | 1254 × 1254 |
| 3-6 財務部與年終帳 | 2×3 | [開啟原圖](../../02_brave_guy/assets/_alternate/stage-map-review/brave_guy_scene14_3-6_route-review.png) | 1122 × 1402 |
| 3-7 跨部門與甩鍋會議 | 3×4 | [開啟原圖](../../02_brave_guy/assets/_alternate/stage-map-review/brave_guy_scene15_3-7_route-review.png) | 1122 × 1402 |
| 3-5 頂樓老闆辦公室 | 2×2 | [開啟原圖](../../02_brave_guy/assets/_alternate/stage-map-review/brave_guy_scene13_3-5_route-review.png) | 1254 × 1254 |
| 4-1 董事長室 | 3×3 | [開啟原圖](../../02_brave_guy/assets/_alternate/stage-map-review/brave_guy_scene16_4-1_route-review.png) | 1254 × 1254 |

## 本輪交付

每張構圖按關卡功能設計起終點、地標和分岔。全圖原稿存於既有備選分類下的新批次資料夾；逐圖雜湊與命名可從[素材紀錄](../../02_brave_guy/assets/records/brave_guy_ar026_stage_visuals.md)回查。小型單房規劃 1 塊；有多區和回路的大關規劃 6、9 或 12 塊。1-1 的實機驗證紀錄及程式連結已整理到[製作筆記](../references/2026-12-04-brave-guy-seamless-stage-maps.md)。

本批交付全圖供審稿。全圖定案後，按實際遊玩鏡頭標定地面密度，逐塊高清重繪並對準共用區域，再做橫縫、直縫與交點實走；各關的環境動態和碰撞也在該階段驗證。工作分支 `art/campus-route-playable`，本批沒有變更遊戲載入或正式部署。

## 戰鬥空間修訂

重新構圖 10 關。1-0 與 3-0 依床及工位桌的比例放入現役學生、上班族模型。3-1 與 3-6 撤除排隊設施；3-2 取消球場線和運動道具。2-1、2-2、3-4、3-7 及 4-1 把障礙集中到場邊，留出橫移與繞背空間。[重繪指示](../art-requests/2026-12-04_brave-guy_combat-floor-revisions.md)

16 關均有主路、交戰區與怪物接近方向。基礎波數取自 `js/story.js`，狂潮依 `js/main.js` 對各怪種最高數量乘 1.3 並四捨五入，再依關卡規則決定是否追加。難度與同場上限會改變實際登場數量。1-4 與 4-1 的箭頭表示守關者。這些動線屬美術與玩法提案，接入碰撞後仍需實測閃避、卡位和刷怪。[逐關座標、波數與兩個室內場景的模型尺度](../../02_brave_guy/assets/records/brave_guy_ar026_encounter_layouts.json)

| 關卡 | 基礎波數量／狂潮 | 交戰與退路 |
|---|---|---|
| 1-0 | 5、8 | 兩側門先後送入小幹譙；玩家可橫移穿過中央，不把出口堵死。 |
| 1-1 | 12、17／22 | 小怪從兩側步道口進庭；佛賴弟王留在北廣場，直廊作為戰場間的連接。 |
| 1-2 | 15、17／25 | 器材邊線與對側看台提供不同接近方向，正式球場整片留給錢大姐和玩家。 |
| 1-3 | 15、21／28 | 小怪由左右外廊先後切入，北側司令台前保留橫向躲開衝鋒的空間。 |
| 1-4 | 直接守關 | 本關直接打惡夢超人。從校門方向接敵，兩翼供玩家繞開衝刺。 |
| 2-1 | 8、13／17 | 小怪由林線兩側切入，守關者從古樹前現身；草地中央供玩家橫移與繞背。 |
| 2-2 | 13／17 | 第一波從市場兩側巷口進場；守關者在北側神社前接戰，河岸留作退路。 |
| 3-0 | 5 | 五隻加班鬼可分別從兩側服務門接近；南半部空場能退一步後朝另一側繞過。 |
| 3-1 | 6、13／17 | 左右側門分批進怪；加班鬼王在鐘前交戰。大廳中央可斜向閃避，原排隊區完整留給戰鬥。 |
| 3-2 | 12、16／20 | 茶水間附近的兩側通路先進小怪；北側留出能同時拉開新雞與八卦蛇的空地。 |
| 3-3 | 14／18 | 敵群從會議廳兩側入口接近；打藍經理時沿兩排桌子之間縱向拉距離。 |
| 3-4 | 16／20 | 兩側服務口分流進場，上下兩片空地給遠程敵與玩家移動；留言牆前保留守關區。 |
| 3-6 | 14、17／22 | 出納廳兩側輪替進怪；金庫前打錢經理，中央空地可橫越，原排隊繩全部撤除。 |
| 3-7 | 14、18／23 | 三個部門口能分批進場，中央空廳供小怪波次，北側空場留給假忙森主管。 |
| 3-5 | 14／18 | 由露台兩翼預告進怪；冠老闆佔北側，桌前整段留給橫移和拉開距離。 |
| 4-1 | 直接守關 | 本關直接打夢魘超人，北側進場；裂晶集中在外圍，中央地面供閃衝、繞背與轉向。 |
