# 台北飛行地標與廣場

[地標定位資料](../../js/cities/landmarks/taiwan-sites.js)依 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) 整理，採 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。來源與台北實際街廓相同，使用 [Geofabrik 台灣 2026-12-28](https://download.geofabrik.de/asia/taiwan/taiwan-261228.osm.pbf)。[來源校驗碼與座標轉換](../../tools/taipei/DATA.md)及[街廓資料庫](../runtime/models/skybound_riders_map01_taipei.bin)可供複核。

座標取各建物外環在台北本地切平面上的最小旋轉外接矩形中心。X 向東，Z 向南。長軸或面向街道的正面作為局部座標軸。每筆 y 是遊戲導航高度。建築高度、窗格、燈光、屋頂、匾額筆畫、階梯及碰撞均為飛行遊戲的近似重建，不供現地導航。

| 可選地標 | 資料物件 | 建模範圍 |
| --- | --- | --- |
| 中正紀念堂 | [上殿](https://www.openstreetmap.org/way/1052759759)、[基座](https://www.openstreetmap.org/way/1052759757) | 以八角殿堂中心為準，沿西北軸伸出階梯 |
| 自由廣場牌樓 | [牌樓](https://www.openstreetmap.org/way/1052759782)、[廣場](https://www.openstreetmap.org/way/1053359244)、[國家戲劇院](https://www.openstreetmap.org/way/1052759776)、[國家音樂廳](https://www.openstreetmap.org/way/1052759775) | 六柱五門，兩側場館為獨立模型。可沿中門穿越 |
| 臺北車站 | [主站體](https://www.openstreetmap.org/way/23641610) | 紅瓦層頂、天窗、時鐘、站名 |
| 圓山大飯店 | [主樓](https://www.openstreetmap.org/way/25202548) | 飯店主樓、陽台、門廊 |
| 西門紅樓 | [紅樓](https://www.openstreetmap.org/way/222080307) | 東側八角樓與西側十字樓 |
| 臺北北門 | [承恩門](https://www.openstreetmap.org/way/238316480) | 城門拱道、磚牆及灰瓦頂 |
| 松山機場 | [第一航廈](https://www.openstreetmap.org/way/549458178)、[第二航廈](https://www.openstreetmap.org/way/498435030)、[跑道](https://www.openstreetmap.org/way/678331011)、[停機坪](https://www.openstreetmap.org/way/498435009) | 航廈與登機橋。10/28 跑道中心線依兩端座標重新投影，在舊有地表上增繪引導標線和邊燈 |
| 國父紀念館 | [主館](https://www.openstreetmap.org/way/189788192) | 黃瓦曲簷、朱柱與南側前階 |
| 總統府 | [總統府](https://www.openstreetmap.org/relation/206817) | 中央塔體、紅磚側翼與兩個中庭 |

每座建築合為一個索引網格。近處的材質使用既有城市窗格圖集的雜訊通道。每座建物的可見範圍隨高度及跨度調整，碰撞不隨鏡頭消失。松山兩航廈、廣場與兩廳院分開設置，禁止隨機植樹的場地不額外產生牆體。

執行 `node tests/landmarks-taiwan.mjs --city` 可檢查三檔網格、座標、門洞及距離剔除。執行 `node tests/landmarks-taiwan.cjs` 在正式台北街廓頁中以自由相機檢查十四個畫面。畫面只供檢視建築，對外使用須附 OSM 署名及圖資連結。
