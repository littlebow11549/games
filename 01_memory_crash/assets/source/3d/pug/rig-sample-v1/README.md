# AR-066 小巴隊長（骨架／動作代表樣）

使用者 2026-12-25 17:37 認可 360° 本體方向，無新增 Tripo 點數。以已歸檔的 4,999,134 三角原型（SHA256 a167c…46b9）直接減面及保留原始 UV/PBR 貼圖，不使用上一階段的渲染代理。25k 近看本體實際 22,471 面；加獨立頭罩及背包共 36,759 面。原稿未壓縮、配件可單獨取下，尚不是規格的 2MB/500KB 正式交付檔。

- `Pug_Captain_Rig_TwoClips.blend`：可編輯原稿，以 24fps authoring；根骨、四肢、耳、尾、下巴及兩配件 socket 共 24 骨（含非變形），每頂點最多 4 影響。
- `Pug_Captain_Rig_TwoClips.glb`：實際重匯入確認兩動畫 `idle`（4秒）與 `joy_big`（3秒），五個表情形變目標，玻璃為實際 glTF transmission，獨立 backpack 與 helmet。此階段重點是動作方向與變形，不是完整遊戲上線。
- `rig_landmarks.json`：量測骨點、影響上限。 `rig_qa.json`：實際匯入 GLB 每幀範圍、腳底、估算頭罩與頭／手穿插、網格邊拉伸的數字。 `rig_sample_manifest.json`：SHA256 與摘要。
- `build_rig.py`、`lods.mjs`、`qa.py`：供重複製作；腳本的相對路徑按 source 目錄調整，原全身由上一份 body-h35-4k manifest 還原。用 meshoptimizer 和 Blender 4.3.2（free local）。原始 4K maps 仍內嵌，最終壓縮和外存要補。
- 技能引用：character-rig / character-clips / character-factory、E44，同鏡頭逐幀、實際 glTF 播放、量測腳底與接觸，維持已核准短肢比例。實際 mesh 的頭罩輪廓限制高舉幅度，不強拉四肢。
- 已改善腳底在靜止／落地時下沉及早期歡呼手穿頭罩的問題；頭罩 profile 近似體積檢查 0 個頭／手越界，並不是所有部件逐三角面相交測試。肩部及眼周仍有可量測拉伸，眼是整體貼圖上的形變表情（非獨立眼球/眼瞼），不宣稱全部表情已驗收。接受後再完善其他 11 個動作／細表情、配件減面及 LOD、貼圖尺寸與正式壓縮；不改遊戲程式。
