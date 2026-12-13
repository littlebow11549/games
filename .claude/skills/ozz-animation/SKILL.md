---
name: ozz-animation
description: "使用 ozz-animation 處理骨骼動畫取樣、動作混合、根骨位移與多人效能，評估 Three.js GLB 動畫與 C++ 或 WASM 播放器的取捨。"
---

# ozz-animation 角色動作

先分辨是動作原稿、骨架對應、播放切換，還是取樣效能問題。檢查相同角色的待機、起步、跑步、急停和受擊。自然待機需要原有重心和呼吸動作，混合器只能混合已有姿勢。

## 接入流程

1. 盤點骨架階層、名稱、原地動作或根位移、單位、軸向、綁定姿勢、逆綁定矩陣和事件時間。保留來源 GLB。離線以相容版本的 gltf2ozz 轉換骨架與動畫，記錄轉檔工具版本及設定。不同骨架須先重定向。
2. 確認執行環境。原生專案可接 C++ runtime。瀏覽器需要獨立驗證的 WASM 橋接與生命週期。對 Three.js 先量測 AnimationMixer 的切換和取樣成本，若處理原有動畫淡入淡出就足夠，保留原播放器。
3. 共用不可變的骨架與動畫。每個實例依每條同時取樣的軌道配置 SamplingJob::Context，Resize 到 num_joints()。每個局部姿勢緩衝長度用 num_soa_joints()，模型矩陣長度用 num_joints()。初始化後重用。
4. 依下表接入，檢查每個 Run() 的回傳值。失敗時保留最近有效姿勢並記錄出錯的動畫與骨架。

| 階段 | 輸入與輸出 |
| --- | --- |
| SamplingJob | 每個 clip 的 animation、context、ratio 產生局部姿勢。循環動作把時間正規化至 [0,1)，單次動作在 1 停止。先排除零時長。 |
| BlendingJob | 以各層權重混合局部姿勢，指定 skeleton.joint_rest_poses() 與正閾值。待機切跑步可先試 0.18 秒，再按腳掌著地時刻修正。 |
| LocalToModelJob | 由混合後姿勢和骨架產生模型空間矩陣，依原關節順序和綁定空間更新蒙皮。 |
| 角色控制器 | 由控制器或根骨擇一驅動位移。以時間跨越事件點觸發腳步和接觸，循環回捲時分段處理，避免混合期間重複觸發。 |

5. WASM 每幀批次傳遞矩陣，記憶體成長時重建 TypedArray view。離場釋放實例和快取。不可同時讓兩個播放器寫同一組骨頭。

## 驗收

《無盡之戰》先讀 03_endless_war/js/world/stage11-art.js 和 js/kaiju/model.js。保留原角色外觀、碰撞、攻擊時間與鏡頭。檢查待機重心、急轉滑步、暫停恢復、換人、低幀率漏事件及多角色不同步。比較同場景原版與試作的 CPU 幀時間、首載大小和記憶體。標示用了哪一種播放器。

[官方專案](https://github.com/guillaumeblanc/ozz-animation) · [播放](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/samples/playback/sample_playback.cc) · [混合](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/samples/blend/sample_blend.cc)
