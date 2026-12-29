# SR-06.2　台北實際街廓試飛

場景組把松山、信義、淡水河與側邊山稜放進同一組公尺座標。從 `flight/?map=streets&from=dive&view=first` 進入。未加 `map=streets` 時保留正式版手工場景。兩個資料檔只在獨立對照入口請求。用戶端不連圖磚服務，地表不含門牌、使用者帳號、店名或衛星照片。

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

兩檔各自 gzip。解開後欄位皆小端序。在有權開啟測試站的情況下，可從頁尾「資料」免費取得兩個原始輸出檔。

- [街廓資料庫](../../assets/runtime/models/skybound_riders_map01_taipei.bin) 3,309,246 bytes，採 ODbL 1.0。SHA-256 `d462ca5edff21ba97f78da4a1434c67f45b01671b941d6b49f4af3296bd50e8f`。檔頭 `<4sHHII` 為 SRC1、4096、半徑 12288、105003、32159，依序為類別圖、投影遮罩各 4096² bytes（6 m/像素），建物表及線段表。建物每筆 `<2h4HBB` 為中心 X、Z（0.5 m），寬深（0.25 m）、方向（π/65535）、高（0.25 m）、用途、來源標記。路段每筆 `<4hBB` 為兩端 X、Z（0.5 m）、寬（0.25 m）、道路分類與架高標記。詳見 `pack.py`。
- [地形](../../assets/runtime/models/skybound_riders_map01_relief.bin) 1,068,754 bytes，SHA-256 `5de18fbcbf6f980bd11aeb46f95ea1eb4f10102ff3a69c8b1fe8d4c210dc150c`。檔頭 `<4sHH` 為 SRH1、1025、32，接 1025² 筆 uint16，以 0.25 m 記高。去除局部尖峰，盆地低地收斂至 5 m。河岸銜接在遊戲讀取兩份資料時才計算。
