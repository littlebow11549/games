# AR-114 九尾狐 — 九尾修補與 runtime 候選

零點數、局部修復，未送任何新模型；Tripo 高模母檔保持原樣，不覆蓋。

## 檔案
- `guardian_jiuwei.glb`：遊戲用候選，11716 tris，1,036,988 bytes，單一 mesh / primitive / material / skin，單張 1024×1024 JPEG，48 skin joints（九尾各三骨，共27）。
- `guardian_jiuwei.blend`：可編輯 Blender 4.3 原稿、五段動作、同一張原母模縮小色圖；`guardian_jiuwei_basecolor_1024.jpg` 是原始色圖縮版。
- `fox_40k.blend`、`fox_repaired40k.blend`：母模的衍生中模及手術後九尾中模，並非原始高模。原始高模 SHA-256：df677900937f59153554d6db28d0ec1be6c86a778309520c2a144a27a7105d57。
- `nine_tail_proof.png`：原10尾與實際 GLB 9尾的相同截面拓撲證明，附實際重匯背面及55°畫面。
- `stills_final/`：實際重匯 GLB 正、背、右、俯及遊戲鏡頭。
- `motion_proof/`：實際 GLB 五段動作峰值的後視，及靜止/重擊的嘴部近照；非新生成圖。
- `videos/`：實際重新匯入 GLB 的五段動畫，12fps採樣、24fps輸出。GLB 的時間為確切規格；展示影片因幀量化相差不到一幀。
- `qa_manifest.json`、`pose_qa.json`：GLB 結構、全權重、動畫取樣、尺寸、腳支撐、邊長變形量化。GLB checksum 3fdc40f991db0ff8305ac45da8747c8c3c200ea2a1b7d561b63758798b38866d。
- 製作腳本：reduce_fox.py → repair.py → rig_fox.py → retime_glb.py；匯入重驗 preview_exported.py → sections.py/verify_final.py/proof_board.py。qa_pose.py 逐幀評估原始 Blender 動作網格；render_motion_proof.py 顯示 GLB 峰值。

## 結果
原10尾於源座標 Y=.275 的截面，共10互不相連分枝；斷面法精確挑出中央偏低的第十尾，保留其他九尾截面，修復切口（116面）。九尾中模降面後，實際 GLB 再驗仍精確9個尾枝，所有尾各3支骨頭，9個支鏈頂端均有權重。嘴切實體上下唇縫，真下顎骨旋轉，不使用貼圖換表情。四隻腳各自骨鏈，對角跑步。

GLTF +Z朝前、Y向上，世界 rest bbox [-2.030111,-.000893,-3.309066] 到 [2.038587,3.902612,3.304499] m。嘴 pivot [0.145494,2.499828,+2.737928]；mouth anchor 建議 [Y=2.40,Z=3.20]。run原地步態0.7s，每周期實測等效前進0.867m，速度1.239m/s，root水平位移0。五段傳輸時長：idle 2.0s、run .7s、wave .4s、heavy .6s、sweep .8s；兩個循環首尾同姿勢，攻擊從靜止回靜止。

## 已知限制
1. 原畫4左尾尖較短的不對稱造型，照原模保留。短白毛簇上有原色圖小綠斑，但沒有第十尾分枝；所有五段峰值後視沒有肉眼可見尾根裂縫。
2. 原始 Tripo 造型沒有真口腔。局部切開黏合嘴並補暗色口腔後，重擊極近距離可見不規則三角嘴內緣，正常遠/55°視角較不明顯。用1e-6m座標焊接後的拓撲統計，5 boundary edges 和21 nonmanifold edges 全部落在嘴縫（原座標 Y=-.488～-.428、Z=.365～.376），不在尾根。不可宣稱全模型完全 manifold。嘴緣單邊最大伸長比4.40，整體99.9百分位 ≤1.654；這是待實機驗收的候選而非臉部近拍品質定案。
3. 腳底靜止最低 -0.893 mm；跑步各足實測支撐期最低多半 -1～+7mm，切換時短暫約+22mm。無水平 root drift。
4. 為遵守一張1024貼圖規格，僅保留原始 albedo，未含原始4K正常/粗糙度圖。
5. 未改遊戲程式、未上線與未做手機實機測試。原母檔與既有正式檔保持不動，請整合候選後再驗收。

工具：Blender 4.3.2、Python NumPy/SciPy、FFmpeg、Pillow；本次無外部付費服務或生成提示詞。
