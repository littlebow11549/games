# AR-076 B1 夔：來源盤點（不是交付模型）

- 最新 Games `claude/fervent-ride-4h0vjm` 提交 `77f131272170553382c06421c719eb67eee0624b`；Git 遞迴 8,503 條，未截斷。查 kui/beast03/夔/guardian：只有設定圖、圖示、2D 特效、音樂、劇情圖；不存在相符 3D。
- 舊 AR-039 原始 beasts 資料夾只有朱厭輸入圖；AR-052 CSV beast03 仍「待核對認領」，Tripo 任務、點數、驗收欄全空。最新 runtime 只有 beast01、beast02，沒有 beast03。AR041-043 分支 `197c8fd78a6ee844f6eb077bca804aa613f4eda6` 的完整樹也只有 Kui 2D layers/concept；分支名稱搜尋 kui/beast/guardian 為空。
- Library 名稱搜尋 kui/beast03/夔 共三筆，兩張圖片與 AR043 ZIP。實際 ZIP 19 條全為 PNG、JPG、合成腳本、JSON、MD、SHA256；沒有 GLB、FBX、blend。雲端工作區與共享區檔名搜尋未找到 Kui 模型。
- 參考 `endless_war_sheet13_kui_v2.png`：原生 3000×2000，同一造型含英雄場景、仰頭正面、右向側面、俯視斜前、奔馳與騰空；不是完整中立四面，無背面／另一側，並有雷光、光圈、胸前光槍等。抽取既有小圖可以供造型參考，不能冒稱乾淨四面建模圖。
- 參考 `endless_war_spirit02_shenting.png`：1254×1254 RGBA，紫雷剪影；無完整背面結構。造型依鎖定圖：單足及金屬蹄、雙彎角、紫銀毛流和長尾、靛紫甲片、金屬扣與布料；不要把雷光與光暈建進模型。
- 已讀 `model08.glb` baseline：1,283,528 bytes、1 mesh、4,285 tris、1 image、1 skin、9 clips（idle、slash、hurt、fall、peck、dive、shoot、run、kick）。它是畢方鳥形，不能作夔的本體替身；只參考 GLB 結構、手機性能及整合習慣。
- 需求是已綁架、單 mesh、6000–12000 三角面、1024 單貼圖、<2MB、Y-up/+Z/腳底 Y0，idle 2s、run 0.7s、wave .4s、heavy .6s、sweep .8s，原地。55° 俯視，四面截圖及五段影片。現階段沒有可交 GLB。

## 製作方式檢核與不扣點路線

共用技能庫守則、projects/games.md、INDEX、USAGE、character-design、character-rig、character-review、threejs-3d-generator 已確認。threejs-3d-generator 是 Tripo OpenAPI 付費路徑；新單禁止扣使用者點數，不能用。既有原模優先原則已執行。未啟動新付費服務、未新生成參考圖或模型。
- 零點數候選：APHasen 檢查 GPU 與磁碟，若至少 24GB NVIDIA VRAM，考慮官方 MIT `microsoft/TRELLIS.2`（單圖生成複雜 PBR 模型）；需先確認授權與實際硬體，使用去光效乾淨參考，生成後仍須與鎖定設定四面核對。
- MIT `VAST-AI-Research/TripoSR` 官方預設單圖約 6GB VRAM，能試形體，但單張圖不得假稱多視角準確，後面毛流／背甲可能需手工修。
- 本次雲端無 CUDA 裝置、torch 等依賴均未安裝、磁碟只餘 3.8GB。無可信品質生成路徑可直接使用。
- 高品質免費保底為 Blender 手工雕刻、拓撲及貼圖，先由鎖定參考真正出無字無 VFX 正／左側／背／右側同尺度轉台。不得用 primitive 或平面剪影替代角色。確認四面後才雕模、減面紋理、單足反向 IK、頭鬃尾骨鏈及五段動作。代表樣未交；其他四隻未開工。

官方資料：
- https://github.com/VAST-AI-Research/TripoSR
- https://github.com/microsoft/TRELLIS.2

狀態：缺符合規格的原模與無付費可用高品質生成環境。0 點，0 模型，0 影片；未改 Git 或正式遊戲。
