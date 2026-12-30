# SR-17.1　上海、東京與洛杉磯飛行圖資

街廓與細節資料 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。[Geofabrik](https://download.geofabrik.de/) 上海、關東、南加州 2026-12-29 公開摘錄，三份 PBF 的同步時間均為 2026-12-29T21:22:51Z。依 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供每城完整的街廓及細節衍生資料庫。地形另由 [Mapzen Terrain Tiles / AWS Open Data](https://registry.opendata.aws/terrain-tiles/) 的 Skadi 高度格網製作，保留[地形署名](../../assets/runtime/models/CREDITS.txt)及[來源條款](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)。使用一角秒的 N31E121、N35E139、N34W119 及 N33W119。地形檔不含 OSM 幾何。遊戲角色、美術及程式與上述資料庫分開。

[來源、檔案雜湊、各城統計及座標抽查](../../assets/records/geodata.json) · [台北格式](../taipei/DATA.md) · [完整下載入口](../../flight/data.html)

|城市|WGS84 原點（經度，緯度）|街廓半寬|每格|資料庫、路網細節與獨立地形|
|---|---|---|---|---|
|上海|121.491，31.235|12,288 m|6 m|[街廓](../../assets/runtime/models/skybound_riders_map03_shanghai.bin) · [細節](../../assets/runtime/models/skybound_riders_map03_paths.bin) · [地形](../../assets/runtime/models/skybound_riders_map03_relief.bin)|
|東京|139.766，35.673|12,288 m|6 m|[街廓](../../assets/runtime/models/skybound_riders_map04_tokyo.bin) · [細節](../../assets/runtime/models/skybound_riders_map04_paths.bin) · [地形](../../assets/runtime/models/skybound_riders_map04_relief.bin)|
|洛杉磯／好萊塢|−118.369，34.049|14,336 m|7 m|[街廓](../../assets/runtime/models/skybound_riders_map05_hollywood.bin) · [細節](../../assets/runtime/models/skybound_riders_map05_paths.bin) · [地形](../../assets/runtime/models/skybound_riders_map05_relief.bin)|

## 幾何篩選核對

|城市|擷取外環記錄|另計建物分件|尺寸及範圍篩選後|水面過濾及空間抽選後|向量路段|
|---|---:|---:|---:|---:|---:|
|上海|74,513|3,120|69,846|69,822|36,841|
|東京|1,356,271|16,176|1,119,736|156,000|53,833|
|洛杉磯／好萊塢|800,171|1,561|653,611|156,000|52,496|

首兩欄分別對應 `extract_city.py` 計數 b、p。中間兩欄為 `pack_city.py` 的 eligible buildings 與 packed。這些都是衍生幾何紀錄數，並非整座城市的實際建物總數。不同地區的 OSM 資料涵蓋與更新程度不一，上海未標繪的街區可能較疏，東京及洛杉磯部分低樓則以地面輪廓呈現。

## 投影與精度

- WGS84 原點一階局部投影，X 向東，Z 向南，距離單位為公尺。上海直接依 OSM 的 WGS84 資料定位，未套用 GCJ-02 或 BD-09 偏移。低解析度、高度估算與地形修整只適用本遊戲，請勿用於導航。
- 街廓檔 gzip 解開後與台北相同。小端序檔頭 `<4sHHII` 依序為 SRC1、4096、半寬、量體筆數、路段筆數。接兩個 4096×4096 的 uint8 圖層，各為地物和投影，再接建物及道路表。格網西北角為 (−半寬, −半寬)，往東增加欄值，往南增加列值。地物 0 為水域，68 和 87 為綠地，115 為機場，149 為一般地表，185 加七倍道路等級為路面。投影層為簡化的東南向遮蔭。
- 建物表 `<2h4HBB` 每筆 14 bytes。前兩欄為半公尺單位的中心 X、Z，再依序是 0.25 m 單位的寬、深，π/65535 單位的旋角，0.25 m 單位的高度，用途和來源。來源低兩位為 2 高度標籤、1 樓層推算或 0 推估，第 3 位表示 building:part。依最長立面方向及實際平面面積縮減成旋轉矩形。缺高度和樓層者採各城地段、用途、占地及固定種子估高。樓層換算和底層高程均可能與現況不同。
- 排除過小、過大、地下及中心在水域的量體。大型城市以 156,000 筆為上限，優先保留超過 42 m 的樓宇、中心區及各 52 m 方格代表量體，再依高度、面積、是否有標籤及距離填充。細節圖另保留中心區原始建築外部輪廓，未跟著抽稀。地標可能具有多層重疊幾何，遊戲端另處理手作地標的占地。筆數包含建築分件，與獨棟建築數或每幀顯示數不同。
- 路段表 `<4hBB` 每筆 10 bytes，含半公尺單位的兩端 X、Z，0.25 m 單位的寬度，低四位道路等級、橋梁位和圖層。住宅巷弄進入地表圖層，保留主路與橋梁的向量段。省略地下道路。道路寬度來自標籤、車道或類別。橋面淨空另由遊戲處理。
- 水域取河道、湖泊、多邊形的內外環。海岸線經圖幅邊界切割後建立平面分區，依各有向海岸線「左陸右海」的中點法線取樣和長度判定水陸，保留港灣與島嶼。狹窄水溝、乾河道及高處內湖未必能在遊戲海平面飛行。
- paths 單獨 gzip 解開後為 uint8 4096²，三城皆是 ±6,144 m，每格 3 m。分類碼與台北相同。relief 解開後為 SRH1、小端序 `<4sHH` 和 1025² 個 uint16，高度 0.25 m 一階，每格 32 m。線性內插後用 5×5 灰階開運算抑制建築尖峰，在高山保留部分細節，低地收斂至遊戲基準 5 m。實際水岸銜接於執行時處理。

## 從原始資料重製

使用 Python 3.12、osmium-tool 1.18.0、libosmium 2.22.0、Python osmium 4.4、NumPy 2.6、SciPy 1.17、Pillow 13、Shapely 2.2、orjson 3.13、rasterio 1.5 及 affine。先將 GAME 設為遊戲資料夾絕對路徑，以下指令在空白的暫存工作目錄執行。PBF、暫存幾何與下載快取不需要放入遊戲或版本庫。來源過期時可使用相同 SHA-256 的本機封存檔。只驗證已交付資料時，可在有 NumPy、SciPy 及 Node.js 22.7+ 的環境執行最後兩行。

```sh
set -e
TOOLS="$GAME/tools/geodata"
export OSMIUM_POOL_THREADS=2 OPENBLAS_NUM_THREADS=1
python3 "$TOOLS/download.py"
sh "$TOOLS/clip.sh"
python3 "$TOOLS/relief.py" shanghai tokyo hollywood
for city in shanghai tokyo hollywood
do
    python3 "$TOOLS/extract_city.py" "$city"
    python3 "$TOOLS/pack_city.py" "$city"
done
python3 "$TOOLS/audit.py"
node "$TOOLS/check-sites.mjs"
```

核對項目包含壓縮後檔案長度和 SHA-256、解碼長度、半寬、座標和圖層值域、量體高度來源、地標接近程度、主要水域的四向連通性和橫剖面。沒有收錄或另行發布地址、商家、個人或編輯者欄位。


## 本版抽查

- 上海黃浦江在原點所在橫剖面約由 X = −252 m 延伸至 408 m，南浦大橋下由 750 m 至 1,140 m。北至圖幅北緣內約 400 m、南至南緣內約 740 m 的六處水點互通。上海中心、金茂、環球金融中心和外白渡橋的 WGS84 點到對應高度量體中心或路段偏差約 6.72、1.55、0.20、0.03 m。
- 東京台場為陸地。彩虹橋主跨、橋南 350 m 航點、東京灣、淺草旁隅田川和荒川五個水點互通。主跨中心到最近高架線段約 1.33 m。
- 聖塔莫尼卡碼頭所在緯度 34.008735° 的陸海分界在 X ≈ −11,900 m。碼頭陸側、海側及威尼斯外海各取一點，海側兩處連通。好萊塢高速公路查點到最近高速道路線段約 0.07 m。
- 31 個地形、街廓及水陸抽查點和三城 32 處地標投影另行核對。地標的經緯度與 X、Z 坐標換算差距小於 0.01 m，僅說明程式及資料使用同一座標基準。圖資的實地精度仍受來源、建物簡化、6–7 m 地表格網與 32 m 地形格網限制。
