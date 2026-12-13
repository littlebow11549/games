---
name: recast-navigation
description: "用 Recast Navigation、Detour 或 recast-navigation-js 建立導航網格，處理 NPC 尋路、追擊繞障、窄門、關門重算及隊友群體移動。"
---

# Recast 與 Detour 尋路

先重現卡住路線，記錄地圖、起終點、角色半徑、樓層和門狀態。在簡單房間先測現有碰撞與直線移動。確認需要跨障礙規劃時，採用以下流程。

## 建置與查詢

1. 將可走地面和牆的碰撞三角形轉至統一世界座標。Three.js 先更新 matrixWorld。使用 Y 向上、逆時針三角形，負縮放時檢查法線。排除裝飾、角色和粒子，勿把上下兩層壓成同一平面。
2. 依角色尺寸設定格寬 cs、格高 ch。原生 rcConfig 的 walkableHeight 取 ceil(height / ch)，walkableRadius 取 ceil(radius / cs)，walkableClimb 取 floor(maxClimb / ch)。確認使用的包裝庫是否已轉換單位。用一個可通過與一個不可通過的門寬驗證。
3. 小地圖可單網格，大地圖按區塊建置。固定地形優先離線建置，記錄座標、來源雜湊、設定與函式庫版本。瀏覽器可採獨立的 recast-navigation-js，先核對匯入方式和 WASM 版本，避免同時載入兩份核心。
4. 在原生 Detour 先 findNearestPoly 確認起終點所屬樓層與非零參照，再 findPath 取走廊，findStraightPath 取路點。檢查部分路徑及輸出截斷。終點不可達時不能直接穿牆補最後一段。
5. 以下是 Web 包裝庫的查詢範例。只在啟動階段 await init() 一次，保留 navMesh 和查詢器供多個角色重用。目標需先在合法樓層，容許距離使用遊戲世界單位。

```js
function route(query, start, goal, tolerance) {
  const { success, path } = query.computePath(start, goal);
  const end = path?.at(-1);
  if (!success || !end) return null;
  const error = Math.hypot(end.x-goal.x, end.y-goal.y, end.z-goal.z);
  return error <= tolerance ? path : null;
}
```

6. 動態門用區域旗標、受控連結或局部重建處理。門狀態改變時立即禁止跨越並撤銷受影響路徑。多人共道時用 DetourCrowd 或現有避讓，維持單一移動控制器。角色已到達路點、目標移動或路線失效時再推進或重算。換圖時釋放查詢器、群體和網格。

## 《無盡之戰》驗收

核對 03_endless_war/js/world/dungeon.js、js/combat/stage.js 的 canWalk 和 js/combat/foes.js。保留門鎖、封房、深水、攻擊距離及擊退判定。測試 U 形牆、關門後重開、斷路、多人窄橋與上下重疊樓層。交付導航網格疊圖、到達結果、穿牆次數、重算次數與查詢耗時。

[建置範例](https://github.com/recastnavigation/recastnavigation/blob/9f4ce64458dfae86e1239c525ddc219c4e9e06f1/RecastDemo/Source/Sample_SoloMesh.cpp) · [Detour 查詢](https://github.com/recastnavigation/recastnavigation/blob/9f4ce64458dfae86e1239c525ddc219c4e9e06f1/Detour/Include/DetourNavMeshQuery.h) · [Web 包裝庫](https://github.com/isaac-mason/recast-navigation-js)
