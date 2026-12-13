---
name: effekseer
description: "使用 EffekseerForWebGL 在 Three.js 製作、載入或排查 .efkefc 特效。適用角色技能、元素粒子、巨靈變身、命中瞬間及手機 WebGL 效能驗證。"
---

# Effekseer 戰鬥特效

先確認遊戲使用 WebGL、已有的特效事件、時間單位、相機、顯存預算與減少動態設定。若任務只要評估或預覽，維持正式版原有路徑。沒有可用的特效檔時，先列明素材缺口，將替代效果和原生 Effekseer 驗證分開報告。

## 接入順序

1. 在官方發行頁選定同版 JS 和 WASM，核對編輯器輸出格式、授權、相依貼圖與相對路徑。WASM 以 application/wasm 提供。避免讓非戰鬥頁預載整套特效。
2. 同一個 renderer 共用一個 context。等 effekseer.initRuntime 的成功回呼後才 createContext，再用 context.init(renderer.getContext())。場景切換時防止過期的載入回呼操作已釋放的物件。
3. 對單檔呼叫 context.loadEffect，在成功回呼後用 context.play(effect, x, y, z) 取得 handle。封包用 loadEffectPackage 及相符的解壓器。快取以檔案、版本與縮放為鍵，失敗走既有特效。
4. 起手時將手部或翅膀的世界矩陣更新，取世界座標給 handle.setLocation。附著效果每幀跟骨點更新。落地或命中特效保留事件當下座標。傷害與判定由戰鬥模組發出，視覺播放不再觸發一次。
5. 沿用畫面更新迴圈。以下範例適用直接繪製至預設 framebuffer 的單相機流程，dtSeconds 是已扣掉暫停、套用慢動作的秒數。使用後製時在對應畫面通道繪製並復原渲染目標。

```js
function drawWithEffects(renderer, scene, camera, context, dtSeconds) {
  renderer.render(scene, camera);
  if (!context) return;
  try {
    if (dtSeconds > 0) context.update(dtSeconds * 60);
    context.setProjectionMatrix(camera.projectionMatrix.elements);
    context.setCameraMatrix(camera.matrixWorldInverse.elements);
    context.draw();
  } finally {
    renderer.resetState();
  }
}
```

6. 離場時先對該場景的 handle.stop()，無使用者後才 context.releaseEffect(effect)。共用 renderer 銷毀時才 effekseer.releaseContext(context)。測試 WebGL context 恢復與重進關卡。

## 《無盡之戰》驗收

從 03_endless_war/js/combat/fx.js 和 js/core/game.js 的事件及主迴圈開始。先試衛焰的橙金火羽或沈霆的紫色電弧，保留原本美術字、時間點、影片、音樂及地面預警。比較同關同波怪物的原版與試作版，記錄首發延遲、連放十次的 p95 幀時間、載入量和離場後的資源數。另測低動態、暫停、轉向與載入失敗。交付實際觸發方式與回退方法。

[WebGL 範例](https://github.com/effekseer/EffekseerForWebGL/blob/accb827e32e60d3986fe9924237ebe81d98b55f0/Release/Sample/index.html) · [API](https://github.com/effekseer/EffekseerForWebGL/blob/accb827e32e60d3986fe9924237ebe81d98b55f0/Release/effekseer.d.ts) · [編輯器](https://github.com/effekseer/Effekseer)
