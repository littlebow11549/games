# SR-17.2　上海、東京、洛杉磯飛行地標

[三城定位與名稱資料表](../../js/cities/landmarks/sites.js)及下列地物輪廓依 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) 整理，依 [Open Database Licence 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。地理來源為 Geofabrik 的上海、關東、南加州 2026-12-29 公開摘錄。可查閱[原始摘錄、座標與檔案校驗值](geodata.json)、[街廓與地形製程](../../tools/geodata/README.md)或[各城資料下載](../../flight/data.html)。台北另見[台北飛行地標與廣場](landmarks-taiwan.md)。

三城共有 32 個可導航點。30 處建築、紀念物及交通設施各有立體模型，其餘兩點位在黃浦江及東京灣水域。塔身、觀景台、屋簷、燈光、舞台、橋梁結構和碰撞依飛行視角手工重建，局部樓高、配色、比例與現況會有差異。遊戲圖資不供現地導航。

## 讀取座標

- 使用與街廓相同的 WGS84 局部公尺投影，X 向東，Z 向南。上海原點為東經 121.491°、北緯 31.235°，東京為東經 139.766°、北緯 35.673°，洛杉磯為西經 118.369°、北緯 34.049°。上海未加入 GCJ-02 或 BD-09 偏移。
- 每筆保留經度 `lon`、緯度 `lat` 與來源識別碼 `osm`。首字母 n、w、r 分別表示 OSM 節點、路徑、關係。建物通常取最小旋轉外接矩形中心。塔軸、橋梁中心與水上航點的例外見下文。
- `height` 是地標參考高度，`y` 是遊戲中的導航高度。地基直接取對應城市的地形高度。主橋面以遊戲海平面為零，`deck` 是主車道表面標高。實際飛行半徑分別為 11,760、11,760、13,800 公尺。
- `footprint` 依序記錄替換街廓用的寬、深與 Y 軸旋轉弧度。沿寬、深的局部位移 (u,v) 旋轉 θ 後，東向增量為 u cos θ + v sin θ，南向增量為 −u sin θ + v cos θ。橋面、燈光、碰撞與建物共用[座標變換](../../js/cities/landmarks/frame.js)。

## 上海

[地標模型](../../js/cities/landmarks/shanghai.js) · [橋梁模型](../../js/cities/landmarks/bridges.js)

|地標|主要來源|建模依據|
|---|---|---|
|東方明珠|[w40778038](https://www.openstreetmap.org/way/40778038)|採塔軸與三腳支撐。升降柱、球體和天線各有碰撞。|
|上海中心大廈|[w165792123](https://www.openstreetmap.org/way/165792123)|以地面外環面積形心定位，塔身 632 m，分區縮徑和扭轉。|
|金茂大廈|[w376075961](https://www.openstreetmap.org/way/376075961)|八角退台、屋冠與桅桿合計 420.5 m。|
|上海環球金融中心|[w10691100](https://www.openstreetmap.org/way/10691100)、[w279942892](https://www.openstreetmap.org/way/279942892)、[w279942896](https://www.openstreetmap.org/way/279942896)|底層約 60.2 × 59.8 m。屋冠沿對角線，長軸約 0.869 弧度，替換範圍採 85 × 85 m。通孔從地基上方 430 m 至 470 m，寬度約由 32.6 m 增至 54.8 m。|
|外灘海關大樓、外灘十二號|[n476149343](https://www.openstreetmap.org/node/476149343)、[w178407318](https://www.openstreetmap.org/way/178407318)、[w178407325](https://www.openstreetmap.org/way/178407325)|海關鐘樓採景點位置，正面沿江。相鄰圓頂建築依外廓定向。|
|外灘人民英雄紀念塔|[w47007059](https://www.openstreetmap.org/way/47007059)|沿三個斜向塔腳分別建模。|
|豫園湖心亭|[w228035340](https://www.openstreetmap.org/way/228035340)、[w62072384](https://www.openstreetmap.org/way/62072384)|湖心亭與九曲橋。以橋上轉點逐段建立水面上方棧道。|
|南浦大橋、外白渡橋|[w729895038](https://www.openstreetmap.org/way/729895038)、[w27498117](https://www.openstreetmap.org/way/27498117)|主橋段沿實際軸線，分別採 50 m 與 8 m 遊戲橋面。橋下與桁架間保留淨空。|
|黃浦江|[w71118583](https://www.openstreetmap.org/way/71118583)、[w47088277](https://www.openstreetmap.org/way/47088277)|原點位於水域多邊形內，距河道中心線約 3.6 m。|

**東方明珠定位核對**　[w40778038](https://www.openstreetmap.org/way/40778038) 的名稱、通訊塔標籤及 Wikidata Q223207 相符。三個外伸支腿使最小外接矩形中心偏到 (410.70, −777.91)。因此取最大內切圓圓心 (405.92, −764.20)，與面積形心相距約 0.18 m，距黃浦江水域邊界約 223 m。原先比對的 (758, −608) 位於另一座高 226 m、53 層的[建物分件 w164957792](https://www.openstreetmap.org/way/164957792) 內。差異來自地物選擇。

## 東京

[鐵塔、晴空塔、現代建築](../../js/cities/landmarks/tokyo.js) · [門樓、寺院、皇居與車站](../../js/cities/landmarks/tokyo-heritage.js) · [橋梁](../../js/cities/landmarks/bridges.js)

|地標|主要來源|建模依據|
|---|---|---|
|東京鐵塔|[r4247312](https://www.openstreetmap.org/relation/4247312)、[w315657519](https://www.openstreetmap.org/way/315657519)、[w313815246](https://www.openstreetmap.org/way/313815246)|以觀景台中心定位塔軸。四腳對照 w1244967004 至 w1244967007，底層商場對照 r4247313。紅白桁架、機房、觀景台和天線總高 333 m。|
|東京晴空塔|[w288269147](https://www.openstreetmap.org/way/288269147)、[w288269148](https://www.openstreetmap.org/way/288269148)|下部三角斷面逐步轉圓，兩層觀景台、天線與鋼構總高 634 m。|
|彩虹大橋、東京灣|[r18497742](https://www.openstreetmap.org/relation/18497742)、[w1348279694](https://www.openstreetmap.org/way/1348279694)、[w1348279701](https://www.openstreetmap.org/way/1348279701)、[r13904308](https://www.openstreetmap.org/relation/13904308)|兩座橋塔中點為主跨中心，主跨 570 m，雙層橋面 67 m 和 58 m。東京灣航點在主跨以南約 350 m。|
|淺草雷門、淺草寺本堂|[w173154849](https://www.openstreetmap.org/way/173154849)、[w91008673](https://www.openstreetmap.org/way/91008673)|各自按屋頂朝向、中心與寬度定位，保留門口燈籠、曲面瓦頂和前階。|
|皇居富士見櫓|[w176109780](https://www.openstreetmap.org/way/176109780)|採 15.5 m 高三層白壁櫓。|
|東京車站丸之內站房|[r4856156](https://www.openstreetmap.org/relation/4856156)、[r4856159](https://www.openstreetmap.org/relation/4856159)|以兩個八角屋頂分件的中心決定主樓軸向。南翼另沿斜向端部建模。|
|新宿東京都廳、澀谷 Scramble Square、東京巨蛋|[w89877471](https://www.openstreetmap.org/way/89877471)、[w617560918](https://www.openstreetmap.org/way/617560918)、[w20028328](https://www.openstreetmap.org/way/20028328)|分別呈現分岔雙塔、屋頂觀景平台和張力索薄膜頂。|

## 洛杉磯與好萊塢

[山區、戲院與街道](../../js/cities/landmarks/hollywood.js) · [市區高樓](../../js/cities/landmarks/hollywood-towers.js) · [碼頭與遊樂園](../../js/cities/landmarks/hollywood-pier.js)

|地標|主要來源|建模依據|
|---|---|---|
|好萊塢山字牌|[n3204926589](https://www.openstreetmap.org/node/3204926589)、[n2291855283](https://www.openstreetmap.org/node/2291855283)|每字獨立取地基、寬度及方向。由西至東為 w125433363、366、364、365、372、370、367、369、362（後八筆略同一前綴 125433）。另有後方 92 m 通訊塔。|
|葛里菲斯天文台、好萊塢碗|[w422130705](https://www.openstreetmap.org/way/422130705)、[w133701914](https://www.openstreetmap.org/way/133701914)、[w427527131](https://www.openstreetmap.org/way/427527131)|天文台採北門、南側主穹頂與兩座望遠鏡圓頂。好萊塢碗按舞台南緣設軸，以山坡地形抬升扇形看台。|
|星光大道、中國戲院|[w385640303](https://www.openstreetmap.org/way/385640303)、[w424105908](https://www.openstreetmap.org/way/424105908)|採戲院前 251 m 路段兩側星形鋪面，入口留中庭。星形圖案及裝飾為原創，未依個別名人名牌重製。|
|好萊塢高速公路|[w31353366](https://www.openstreetmap.org/way/31353366)|沿真實車道方向設置示意門架，路面原位保留。|
|唱片大樓、洛杉磯市中心、威爾希爾大廈|[w422141102](https://www.openstreetmap.org/way/422141102)、[w23973401](https://www.openstreetmap.org/way/23973401)、[w496246723](https://www.openstreetmap.org/way/496246723)|圓塔依 w907834019，市中心圓形屋頂依 w495115500，威爾希爾尖塔位於 w901739648。|
|聖塔莫尼卡碼頭|[w22728853](https://www.openstreetmap.org/way/22728853)、[w173532595](https://www.openstreetmap.org/way/173532595)、[w742372514](https://www.openstreetmap.org/way/742372514)|碼頭中心接近岸線，西南端跨入海面。摩天輪直徑 25.4 m，輪架轉動時吊艙保持直立。雙層軌道沿 w742001941、w742002180、w749374125、w742002179、w749374126 的簡化中心線建模，高度依層級示意。|

## 重現檢查

在遊戲目錄執行下列指令。第一項使用 Node.js 22.12 以上讀取本機壓縮檔。第二項需要 Playwright 與 Chromium，產出 16 張實際街廓、天空及水面的固定機位畫面和相機記錄。畫面採自由鏡頭、隱藏操作介面，僅供地標技術檢視。公開使用時請保留地圖署名和圖資連結。

```sh
node tests/landmarks.mjs --integrated
SR_OUT=/tmp/skybound-landmarks node tests/landmarks-views.cjs
```

三檔網格測試檢查 WGS84 數值重投影、三語名稱、飛行半徑、導航點淨空、實體碰撞、橋下通行、金融中心孔洞、戲院中庭、摩天輪減少動態模式及資源釋放。重投影誤差僅反映表內座標換算與四捨五入，不能推論原始測繪精度。地標遠景透過索引範圍省略小型裝飾，碰撞仍以近景結構為準。摩天輪以固定圓形包絡代表運行範圍。
