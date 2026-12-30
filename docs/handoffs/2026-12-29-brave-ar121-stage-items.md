# AR-121｜勇氣超人三組場景道具 V1 原稿

**25 張來源候選，0 點；不改程式、玩法、正式檔，不生成 3D。**

需求單：[AR-121](../art-requests/2026-12-29_brave-guy-stage-items.md)，現況：[15 種模型](brave-stage-items/models.jpg)，視覺：[AR-120 已正式版 58 px 對照](brave-own-items/ar120-58px.jpg)。
原稿目錄：[stage-items](../../02_brave_guy/assets/source/pic/items/stage-items/)；[QA](../../02_brave_guy/assets/source/pic/items/stage-items/QA.json)、[總覽](../../02_brave_guy/assets/source/pic/items/stage-items/AR121_items_overview.jpg)、[58 px 對照](../../02_brave_guy/assets/source/pic/items/stage-items/AR121_58px_comparison.png)、[印刷稿](../../02_brave_guy/assets/source/pic/items/stage-items/AR121_prints_overview.jpg)。

- 校園 A01–05：亂丟文具、期限鬧鐘、籃球、打翻的水桶、上課的紙板人。
- 夜景 B01–05：松果石頭、南瓜燈、木桶、黏樹液、稻草人。
- 辦公室 C01–05：亂丟文件、過熱印表機、辦公椅、打翻的咖啡、加班的紙板人。
- P01–10 模型印刷貼圖：保持原需求實際寬高比例；P04 紙箱板共用。P05 南瓜臉中心 (512,524)，十道瓜稜；P10 杯套留白標籤中心 x=640；P05/P10 水平接縫與 P06 四方接縫需零差。

## 下一步 Claude 接入
1. 先 fetch 並合併最新，不可 force push，不覆蓋原圖及正式檔。照 AR-120 的 `js/item-prints.js`/ `js/item-models-own.js` 流程，把三組 stage icons 與 P01–P10 轉至獨立 runtime 候選（保持 ID、功能、數值、碰撞、判定、掉落與動畫）。校園與辦公室共用紙箱板 P04，黃色資料夾可由程式換色為藍色。
2. 先接現有 `item-check.html` 隔離預覽，新舊可切換；正常入口暫不啟用新圖。模型 UV 不能被拉伸、翻轉或錯位；保留現有紙板人臉髮衣，確認南瓜臉方向、咖啡杯標籤方向、藍格衣紋理接縫，鐘面、尺無任何數字。文字、火花由程式放，未啟動時引線不點燃。
3. 390 / 320 px、橫式、中英日、校園／夜景／辦公室，確認 15 道具使用、撿取、舊版切回與 58px 小圖辨識，附實際模型與按鍵對照；使用者認可後才換正式。原稿 QA 不是實機 QA，實體手機未測。

## 貼到新對話
請接手 AR-121《勇氣超人》場景道具美術接入。倉庫 littlebow11549/games，分支 claude/fervent-ride-4h0vjm；先 fetch 並合併最新版，不可 force push。先讀 docs/art-requests/2026-12-29_brave-guy-stage-items.md、docs/handoffs/2026-12-29-brave-ar121-stage-items.md 和 02_brave_guy/assets/source/pic/items/stage-items/README.md、QA.json。15 張 1024² 透明主圖與 10 張尺寸固定平面貼圖、提示詞、總覽已交，0 點。比照 AR-120 接入 item-check.html 預覽，維持原模型與玩法，校園／夜景／辦公室三組完整比對，檢查南瓜及咖啡杯套展開方向、接縫、58 px、新舊及三語，熊隊長認可後上正式。不要生成 3D，不覆蓋舊檔。

## 已換正式版（2026-12-29，熊隊長認可「三組新圖換正式版」）
- `STAGE_PRINTS` 正式預設開啟；`?stageprint=old` 可看舊外觀，新圖抓不到時自動退回。

## 接入預覽紀錄（2026-12-29）
- 預覽頁：`02_brave_guy/item-check.html`（校園 1-2、夜景 2-1、辦公室 3-1；三位角色；中英日；新圖／現在）。使用評測存檔。
- 當時正式版未變：`main.js` 的 `STAGE_PRINTS` 只在 `?stageprint=new` 開啟。認可後改成 `!== 'old'` 即可，舊外觀保留作回退。
- 執行檔：`assets/runtime/pic/items/stage/` 25 張 webp，共約 281 KB，只載入當下場景需要的。原稿未改動。
- 貼圖與三語標籤工具集中在 `js/item-prints.js` 的 `printShop`；藍色資料夾、粉紅便利貼由程式換色。
- 已核對：南瓜臉朝正面、咖啡杯套標籤朝正面、格紋與兩張環繞圖接縫、鐘面圓心；籃球沿用原本的貼圖。
- 順手修正：咖啡杯蓋模型面朝反、顯示成全黑，新外觀改為正常杯蓋。
- 已測：390×844、320×640、844×390；15 種場景道具與 5 種補血的撿取、使用、滿血不撿；切回舊圖。實體手機未測。
- 實拍：[遊戲畫面](brave-stage-items/ar121-in-game.jpg)、[模型](brave-stage-items/ar121-models.jpg)、[58px 新舊對照](brave-stage-items/ar121-58px.jpg)。

## 2026-12-30　模型照設計圖再修一輪

用技能庫的 [model-outline-check](https://github.com/littlebow11549/skill-library/tree/main/skills/model-outline-check) 對照 AR-121 設計圖，兩種鏡頭高度各九個角度，取最接近的角度。只動外觀，傷害、範圍、時間與掉落都沒改，0 點。

| 道具 | 輪廓重合 前 → 後 | 改了什麼 |
|---|---|---|
| 水桶 | 0.64 → 0.74 | 微傾、水越過桶緣倒下並濺起、泡沫與海綿露出、提把加粗 |
| 咖啡 | 0.70 → 0.83 | 杯身傾斜、咖啡溢出成滴、杯蓋移到右後、熱氣改成有粗細的曲線 |
| 辦公椅 | 0.74 → 0.85 | 扶手與椅背加高、椅腳加長、輪子朝向一致 |
| 文具 | 0.77 → 0.86 | 鉛筆張開、作業簿與尺加大並傾斜、顏色提高 |
| 松果石頭 | 0.87 → 0.89 | 松果改成一片片鈍頭鱗片、石頭改切面、青苔獨立一層 |

- 全部道具共用的材質球把暗面提亮、光源降低，因為遊戲鏡頭由上往下，原本正面都落在暗面。其餘 10 件外形不變。
- 會倒水的容器（`SETS[set].pour`）使用後立在水灘上，其他仍側躺。
- 水桶輪廓分數仍最低，主因是水花位置與提把前後角度，和設計圖不必完全相同。
- 版號 `20261230fit1`。實體手機未測。
