# AR-056｜迷宮場外景物

第一章車站列車與反應爐渦輪，第二章漁舟與海底龍柱殘垣。以遊戲俯視角，分別為水面或下層結構，保留走道和戰場的視覺重心。不繪製文字、角色或 HUD。原圖無損切四格，驗證場外銜接。

追加同角度的四組橋面，依車站導盲磚、反應爐散熱鋼板、港口木棧道與神殿石階排序。銅欄和燈帶在引擎沿橋兩端實作，橋邊不另加碰撞。

h0 使用 ImageGen 生成 terrain_district 與 terrain_walk 母圖，從左上逐行編號 0 至 3 對應 1-1、1-2、2-1、2-2。兩張皆採原生 PNG 無損四切。原圖在 assets/source/pic/concept，切片在 assets/runtime/bg。載入、配對、場外座標、通道轉折與橋欄燈號見 js/world/terrain-maps.js 及 js/world/district.js。[檔案索引與驗收](../handoffs/2026-12-12-endless-war-zone2-blockout.md#20261213h0)
