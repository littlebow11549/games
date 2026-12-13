---
name: godot-voxel
description: "在使用 Zylann Voxel Tools 的 Godot 專案建置體素地形、洞穴、挖掘、分區載入、碰撞及存檔。處理 Godot Voxel 的平台相容性與驗收。"
---

# Godot Voxel 體素地形

確認專案有 project.godot，核對 Godot 版本、Voxel Tools 模組或 GDExtension、目標平台及相應匯出範本。對 Three.js 或 Phaser 遊戲只提供相容性分析。若要移植引擎，另列出場景、物理、資產、存檔與部署的遷移成本。現有《無盡之戰》維持 Three.js。

## 先建一個能重現的區域

1. 記錄 seed、生成器版本、世界範圍、出生點與地形座標系。放一個跟隨玩家的 VoxelViewer，先以小範圍確認可視、碰撞與載入。測試匯出成品能辨識模組類別。
2. 方塊挖建用 VoxelTerrain、VoxelMesherBlocky、方塊庫與 VoxelBuffer.CHANNEL_TYPE。平滑洞穴用 VoxelLodTerrain、VoxelMesherTransvoxel 與 VoxelBuffer.CHANNEL_SDF。生成器、編輯通道和網格器必須一致。
3. 以世界座標擊中地形後，轉回地形局部座標。以下範例限定等比例、每單位一體素的平滑地形。傳入局部半徑。編輯範圍含邊緣時先確認鄰塊已載入，拒絕半徑超過遊戲預算的請求。

```gdscript
func carve(terrain: VoxelLodTerrain, hit: Vector3, radius: float) -> bool:
    if radius <= 0.0 or radius > 8.0:
        return false
    var center := terrain.to_local(hit)
    var extent := Vector3.ONE * (ceilf(radius) + 2.0)
    var brush := terrain.get_voxel_tool()
    if not brush.is_area_editable(AABB(center - extent, extent * 2.0)):
        return false
    brush.channel = VoxelBuffer.CHANNEL_SDF
    brush.mode = VoxelTool.MODE_REMOVE
    brush.do_sphere(center, radius)
    return true
```

4. true 表示送出編輯。用射線和角色落腳測試碰撞是否已更新，完成後再更新局部尋路。對出生點、任務入口與必經通道設保護區。卸載後取消舊的等待工作。
5. 需要持久化時使用版本相容的 VoxelStreamSQLite，放在 user:// 下的獨立世界檔。呼叫 save_modified_blocks() 後按安裝版本等待非同步工作完成，再切換世界或關閉。保留上一版測試存檔。

## 驗收

同一 seed 重進、跨區塊挖洞、遠離再回來、儲存重開、快速移動穿越 LOD 邊界。回報洞口及碰撞是否一致、峰值記憶體、載入時間和最慢幀。若平台沒有可用模組或匯出範本，標記未驗證。

[安裝](https://github.com/Zylann/godot_voxel/blob/5c13111d4589f0a2b0ea7fb07837776ab714230b/doc/source/getting_the_module.md) · [入門](https://github.com/Zylann/godot_voxel/blob/5c13111d4589f0a2b0ea7fb07837776ab714230b/doc/source/quick_start.md) · [VoxelTool](https://github.com/Zylann/godot_voxel/blob/5c13111d4589f0a2b0ea7fb07837776ab714230b/doc/source/api/VoxelTool.md) · [存檔](https://github.com/Zylann/godot_voxel/blob/5c13111d4589f0a2b0ea7fb07837776ab714230b/doc/source/streams.md)
