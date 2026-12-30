# SR-06.2　台北實際街廓試飛

場景組把松山、信義、淡水河與側邊山稜放進同一組公尺座標。從 `flight/?map=streets&from=dive&view=first` 進入。R4.4 遊戲中心預設帶入 `map=streets`，兩個資料檔在進入街廓場景後才載入。舊連結未帶參數時仍使用手工場景。用戶端不連圖磚服務，地表不含門牌、使用者帳號、店名或衛星照片。

## 資料與範圍

- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。Geofabrik [Taiwan 2026-12-28](https://download.geofabrik.de/asia/taiwan/taiwan-261228.osm.pbf)，資料截至 2026-12-28T21:21:02Z。SHA-256 `55366afbdea2eca53917eefa6869a6b6fd01171bccd224b97ac07735a6c76dbc`。歷史來源可能會輪替，當次衍生資料庫隨場景可下載。
- [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) 的 USGS SRTM 高度。[N25E121.hgt.gz](https://s3.amazonaws.com/elevation-tiles-prod/skadi/N25/N25E121.hgt.gz) 的 SHA-256 為 `84e3c158800216366fbd81ba5664a4725ea2661be3cf2d3e5d0595723438aad8`。[N24E121.hgt.gz](https://s3.amazonaws.com/elevation-tiles-prod/skadi/N24/N24E121.hgt.gz) 為 `0222394fc4f47e154d9271d82c99ca73a44e6e25a2b6e0a48c81d7bd5a169267`。詳見[來源聲明](../../assets/runtime/models/CREDITS.txt)。
- 中央點 WGS84 121.525° E，25.044° N。東為 X 正向，南為 Z 正向。當地每度經差取 100914.110 公尺，緯差取 110773.542。台北 101、台北大巨蛋、忠孝橋為依估計定位手工搭建的地標。可飛半徑 11,760 公尺。地勢、道路寬度、匝道、樹木、橋墩和淨空為遊戲尺度。
- 105,003 筆建物體塊中，5,623 筆有高度，27,979 筆依樓層估計，其餘 71,401 筆依面積、類別與地段推估。形狀以旋轉矩形簡化。樓層、屋頂及地形有高度調整，少數重疊或面積過小的建物移除。載入時排除水中及不貼地的項目，遠景採分區選取。數量為收錄筆數，無法代表畫面同時顯示數量。用途限遊戲場景評估。

## 可重製資料

用 Python 3、osmium 4.4、NumPy 2.6、Shapely 2.2、rasterio 1.5 及 affine。在含上述三份來源的本機工作目錄執行，將 `GAME` 指向 `05_skybound_riders`。PBF、中間 JSONL、環境和快取不進版本庫。

```sh
python3 "$GAME/tools/taipei/extract.py" taiwan-261228.osm.pbf taipei.jsonl
python3 "$GAME/tools/taipei/pack.py" "$GAME/assets/runtime/models"
```

原街廓與地形兩檔各自 gzip。解開後欄位皆小端序。從試飛畫面頁尾的[圖資下載](../../flight/data.html)可免費取得目前三個原始輸出檔。

- [街廓資料庫](../../assets/runtime/models/skybound_riders_map01_taipei.bin) 3,309,246 bytes，採 ODbL 1.0。SHA-256 `d462ca5edff21ba97f78da4a1434c67f45b01671b941d6b49f4af3296bd50e8f`。檔頭 `<4sHHII` 為 SRC1、4096、半徑 12288、105003、32159，依序為類別圖、投影遮罩各 4096² bytes（6 m/像素），建物表及線段表。建物每筆 `<2h4HBB` 為中心 X、Z（0.5 m），寬深（0.25 m）、方向（π/65535）、高（0.25 m）、用途、來源標記。路段每筆 `<4hBB` 為兩端 X、Z（0.5 m）、寬（0.25 m）、道路分類與架高標記。詳見 `pack.py`。
- [地形](../../assets/runtime/models/skybound_riders_map01_relief.bin) 1,068,754 bytes，SHA-256 `5de18fbcbf6f980bd11aeb46f95ea1eb4f10102ff3a69c8b1fe8d4c210dc150c`。檔頭 `<4sHH` 為 SRH1、1025、32，接 1025² 筆 uint16，以 0.25 m 記高。去除局部尖峰，盆地低地收斂至 5 m。河岸銜接在遊戲讀取兩份資料時才計算。

## SR-06.2 實際載入與修整

- 中畫質種子 45291 實測載入 104,827 個建物體塊。32,159 筆來源線段經分割、遮蔽過濾和架高後，保留 23,619 段平面道路、16,323 個架高段和 15,056 座示意橋墩。這是全域幾何計數，同一條路會被切成多段。遠處物件按鏡位及預算隱藏。
- 忠孝橋北側的試飛航道有兩個水面內環。下載檔保留原始遮罩。`geo-field.js` 只在該航道內把特定低灘視為漲潮淹沒，畫面、岸線與飛行高度採同一水位。不可將遊戲中的橋梁淨空、河道或陸地位置當作導航依據。
- `geo-roads.js` 建立高架橋面、橋墩及地面道路。`geo-blocks.js` 依距離分配幾何與立面層次。`taipei.js` 提供 101 的裙樓、屋頂天窗與主塔。`trees.js` 僅在街廓模式依地勢及水岸調整植被。
- 畫面底部的 `© OpenStreetMap contributors` 連到授權說明，隱藏飛行儀表也會保留。點擊資料連結暫停飛行，`flight/data.html` 提供繁中、英文、日文版本、兩份實際資料及完整 `CREDITS.txt`。外用截圖若移除介面，必須在圖旁另附資料來源與衍生資料庫連結。
- 兩檔總計 4,378,000 bytes。現代瀏覽器需支援 WebGL 2 和 `DecompressionStream('gzip')`。`node tests/streets.cjs base` 確認未選街廓的原版連結不請求街廓模組或資料。視覺回歸與碰撞測試列在[遊戲說明](../../README.md)。

## SR-06.4 步道、巷道和地表

R5 另載入 [街道細節](../../assets/runtime/models/skybound_riders_map01_paths.bin)，共 1,811,837 bytes，SHA-256 為 `4a75bef506870ef78520657092b2d1557027400d33b30e4c8c60adf8c4f1accf`。同一份 Geofabrik 台灣來源，© OpenStreetMap contributors，依 ODbL 1.0 提供完整衍生資料。於原工作目錄執行下列命令。

```sh
python3 "$GAME/tools/taipei/paths.py" taiwan-261228.osm.pbf "$GAME/assets/runtime/models"
```

gzip 解開後，4096 × 4096 單通道無符號 8 位元陣列。西北角 (−6144, −6144)，向東為列內遞增，向南換列，每格 3 公尺。只採集地面 way，遮罩依代碼由小到大覆蓋，0 空白、20 街區、40 綠地、80 運動場或遊樂場、100 露天停車場、120 建物、160 人行與單車道、180 服務道路、200 住宅巷道。道路寬度為近似值。未包含橋梁、地下道路、地址或個人資料。路樹、建築外牆、機房、橋上照明、水波、車輛與停車格為遊戲繪製，沒有實景攝影或即時交通資料。
