# AR-120｜勇氣超人專屬道具與共用補血道具
**原稿候選，不改正式版。0 點。**

需求：[AR-120](../art-requests/2026-12-29_brave-guy-own-items.md)；現況 [models.jpg](brave-own-items/models.jpg)、[in-game.jpg](brave-own-items/in-game.jpg)。本次沿用已上線的可玩模型與 AR-078／AR-116 介面視覺，只提高美術原稿水準。

## 交件
原稿目錄：`02_brave_guy/assets/source/pic/items/own-items/`。
- A01–A05 小天使：賓果卡、驚喜盒、彩球、泡泡水、人形立牌，共 5 張。
- B01–B05 惡夢超人：便條、帳本、行李箱、心靈雞湯、禮物，共 5 張。
- C01–C05 共享：完整超商包裝鮭魚飯糰、無品牌炸雞桶、雞腿便當、福利社麵包、熱可可，共 5 張。
- P01–P09：9 張平面印刷面稿。P03、P07、P08 左右無縫，P06 四方連續。其他使用需求單指定尺寸。
- [文件與圖檔](../../02_brave_guy/assets/source/pic/items/own-items/README.md)（檔名、提示詞、尺寸、透明度/邊界及 SHA256）。
- 日景與夜景合成示意各 390×844，總覽、58 px 原尺寸比較、貼圖總覽並附於同目錄。
- ImageGen 逐件生圖；平面貼圖按對應原圖設計。

## 接入前請查
1. 不覆蓋原圖或正式檔；先將 AR-120 v1 原稿轉 runtime 候選，保持既有 ID、道具用途、數值、碰撞、使用時機、掉落、放置與角色專屬判斷。三位共享五補血道具。
2. 圖示透明 1024×1024；至少 64 px 留白。字由程式依既有中英日槽位配置，切勿烘焙到無字原稿。
3. 9 張平面貼圖按現在模型的 UV 與材質面套用，檢查印刷圖位置、無透視、左右與四方接縫；原稿未實際貼上正式模型，須實機驗證。
4. 飯糰保留封膜，不露白飯與餡；炸雞桶不要加入真實品牌。
5. 先以預覽入口或隔離測試存檔，在 390/320 直式及橫向日夜實際確認按鍵、道具說明、拾取、使用與掉落、三角色分配、5 補血道具及舊版回退。只有熊隊長認可後才能切正式。真機未測。

## 貼到新對話
請接手 AR-120 勇氣超人道具美術接入。倉庫 littlebow11549/games，分支 claude/fervent-ride-4h0vjm；先 fetch 並合併最新，不可 force push。先讀 docs/art-requests/2026-12-29_brave-guy-own-items.md、docs/handoffs/2026-12-29-brave-ar120-own-items.md、02_brave_guy/assets/source/pic/items/own-items/README.md 與 QA.json，並查技能庫 game-ui-art / threejs-game-ui-designer。15 個圖示及 9 張平面貼圖為候選原稿，0 點；先接預覽，實機核對 58px、模型 UV、三語文字由程式呈現、三位角色專屬與共用道具，不動玩法、不覆蓋原檔、不生成 3D。附日夜實機截圖，熊隊長認可後才換正式。

## 接入預覽（2026-12-29，待熊隊長認可）
- 預覽頁：`02_brave_guy/item-check.html`（可切三位角色、日夜景、中英日、新圖／現在的圖）。使用評測存檔，不影響正式進度。
- 正式版未變：`main.js` 的 `ITEM_PRINTS` 只在 `?itemprint=new` 開啟；預設不會載入任何新圖。認可後把這一行改成預設開啟即可，舊外觀保留作回退。
- 執行檔：`assets/runtime/pic/items/own/` 24 張 webp，共約 276 KB，只載入當下角色需要的。原稿未改動。
- `js/item-prints.js`：載圖與三語標籤；`js/item-models-own.js`：貼到模型。P01 的藍綠卡由程式換色；P02 貼面改成正方形以免星星變形；P07、P08 水平位移，讓圖案朝正面。
- 已測：390×844、320×640、844×390；日景 1-2、夜景 2-1；中英日；三位角色；10 種道具的撿取、使用、補血 25%、滿血不撿。實體手機未測。
- 實拍：[日夜](brave-own-items/ar120-day-night.jpg)、[模型](brave-own-items/ar120-models.jpg)、[58px 新舊對照](brave-own-items/ar120-58px.jpg)。
