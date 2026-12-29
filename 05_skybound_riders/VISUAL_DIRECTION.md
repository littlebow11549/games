# 場景與角色介面 R1

右手制，公尺、秒，Y 上，初始朝 -Z，+X 右。Three.js r188，Linear 工作色域，sRGB 輸出，ACESFilmicToneMapping，曝光約 1，半球天空光 1.75，暖陽方向光 2.7，冷色輪廓光。場景使用指數霧和高度天空。主景細節強於陰影，近實遠虛，保持辨識輪廓。模型、燈光、地形、道具在同一個真實深度空間，地標按藝術比例重建。

## 工程契約

- js/riders/index.js 匯出 createRider(id, quality)，id 為 'blade' | 'angel' | 'pilot' | 'psy' | 'armor'，quality 為 'low' | 'medium' | 'high'。回傳 {root: THREE.Group, sockets: THREE.Object3D[], update(state), dispose()}。根節點由主程式設世界位置、旋轉、全身傾角；模型腹部約原點、最低點不低於 -1.55m，依真人比例，機身長約 4.6m，翼展約 5.6m。sockets 為引擎／翼／劍／手腳等世界尾流起點，主程式供應飛行尾流，角色部處理局部發光與裝備動作。state={time, dt, speed, turn, pitch, boost, hit, takeoff, idle, reduced}，speed m/s，turn 正向右 [-1,1]，pitch 正上仰 [-1,1]，boost/hit [0,1]，takeoff 0 待機到 1 飛行，idle/reduced 為布林。無外部依賴，自行釋放，靜態幾何合批。
- js/cities/index.js 匯出 createCity(id, quality, seed)，id 為 'taipei' | 'shanghai' | 'tokyo' | 'hollywood'，quality 同上。可回傳 Promise。回傳 {root:THREE.Group, spawn:{x,y,z,yaw}, radius:number, heightAt(x,z), probe(x,y,z,r), places:[{key,x,y,z}], update(state), dispose()}。yaw 正向右、弧度，前向(sin(yaw),0,-cos(yaw))。spawn 面向主地標且前方至少 500m 安全。原點為城市中心，radius 為可用半徑，heightAt 為地形(不含樓)，全球水面 y=0 由主程式供應，陸地需 y>0，水底 y<0。probe 為高頻靜態物碰撞，無碰撞回傳 null，有則 {kind:'building'|'rock'|'tree',top:number}，r 單位公尺，主程式處理地面與水。places 為標誌地點 (key 用英文短字，供導航，y 為可抵達高度)。update({time,dt,x,y,z,camera,quality,reduced})。主程式負責天空陽光、霧、水、角色、動態障礙、道具與提供相機。各部門的測試只寫至 /workspace/scratch 專屬子目錄。

## SR-04.2｜曦光聖翼修訂

玩家 2026-12-29 新指定唯美、柔和的天使。此前角色鎧甲設定由這條決定取代。採成年女性溫柔神情、金色長波髮、細小花飾與光環、象牙白飄逸紗裙、細金繡、赤足、白色層疊羽翼，柔緩展翅。移除肩甲胸甲、護腕、重靴與武器。舊三視、舊主圖於核對時退回，不進遊戲。極光戰神保留獨立黑銀藍動力裝甲。

## SR-04.3｜超能力者與封面定稿

玩家 2026-12-29 指定 04 為美式街頭風格的美國超能青年。銀色短捲髮、漸層髮側、耳釘、紫瞳、紫色帽衫、黑身象牙白袖的棒球夾克、星芒圖騰、工裝褲與腰帶、紫白高筒球鞋。紫色念力靠雙手與粒子表達。03 的飛行載具與 05 的科技戰甲互相獨立。美式城市動作海報的強光與輪廓可作氛圍參考。

最後依玩家親自回貼確認，以 skybound_riders_title01_launch_v3.png 五人合照定稿，保留所有像素和構圖。雙主角替代構圖取消。原創標題與可操作按鈕放在左側留白。遊戲中心橫直幅、無字入口與社群圖依各自比例另作，沿用逐風駕駛主視覺。

## SR-05.3　定位優先，前稿均未定案

玩家想從熟悉的城市上空選擇要去的地方，身體一傾，下面的景物就改變速度和方向。高空看出方位，俯衝感到失重與風壓，低空從樑柱、水紋、屋頂辨別高度。先以真實可玩鏡頭對照，不新增主視覺圖。原有選單和人物留給舊版本試玩，五人的最終美術重新開放。
