# 《無盡之戰》2-1 船屋｜Tripo 漁船重製（試玩）

使用者退回無貼圖 Blender 船，指定改用 Tripo。以遊戲既有的沉港木板圖作色材參考，製作同一艘船的正、左側、船尾三視圖，使用私有 Smart Mesh P2.0 單次生成。前、側及船尾／甲板輪看通過後才做 2K 貼圖。100＋10 點，餘額 620；沒重抽、沒公開 Tripo 作品。

- Tripo 工作台： https://studio.tripo3d.ai/zh/workspace/texture/db81c363-95ab-43d4-8bb3-5b623cc5468a
- 原生 GLB：03_endless_war/assets/runtime/models/boathouse-fishing-boat-tripo-v2.glb，1,636,072 bytes，8,850 三角面、一個網格批次。SHA256 91db0e91416f83fd1ca0ecc9425a2f97e513f56b33aa5ff0e2d6bbb4d349b4c1。內嵌 2048×2048 基底色 JPEG，未聲稱有法線或金屬貼圖。舊 Blender GLB 檔保留。
- 場景：只換 2-1 船屋東側，位置 (64.04,-1.80,31.40)、yaw 0、scale 7。沿用實際動水，座標鎖在原步道外。沒有改碰撞、路線、角色或決戰。2-2 不載入新船。如 Tripo GLB 讀不到，只有船不顯示，遊戲及水流可繼續。
- 隔離 WebGL 844×390 與 390×844 均讀到 2048×2048 真貼圖，並實看輪廓與駕駛艙；2-1 真資產 200、刻意 404 回退、2-2 零請求、兩關動水、所有可走區不相交均驗過。測試用存檔，沒有實體手機驗證。
- 目前只供試玩／美術預覽。私有三視圖和原生 GLB 已歸入第二關場景補件的 Tripo 漁船資料夾。
