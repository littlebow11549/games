# AR-111 C｜三隻守護獸四視設定圖

## 原稿與規格

後續 AR-076 守護獸建模設定單：九尾狐、文鰩、旋龜，三張各 1536×1024 RGB PNG，原始像素保留、不裁切、不縮放。正面、側面、背面、向下約55度遊戲視角，灰底、無文字、無技能特效；同一造型與材質。文鰩採展鰭懸浮形體。

1. jiuwei/endless_war_guardian_jiuwei_turnaround_v1.png
2. wenyao/endless_war_guardian_wenyao_turnaround_v1.png
3. xuangui/endless_war_guardian_xuangui_turnaround_v1.png

## 工具、提示詞、參考

- GPT ImageGen，參考遊戲既有已定案的 spirit03 白芷、spirit05 海瀾、spirit06 石破守護靈圖。旋龜甲材質額外對照已核准石破 V4 盾牌原畫（03_endless_war/assets/source/model/characters/endless_war_model06_shipo_input_shield_v4.png）。
- 依共用 E14 建模參考規範整理無特效四視，不把閃電、光暈、水花或技能圖案做成實體。
- 生成實際提示詞與參考圖見 AR111_C_root_prompts.md。Pillow 製作總覽和尺寸 SHA-256 校驗，不修改母圖。
- 九尾狐：纖長白狐、玉綠紋、九條實體尾巴。
- 文鰩：藍白魚鱗、紅尖喙、翼形鰭與叉尾。
- 旋龜：鳥首、四肢、長尾、黑岩金縫的龜甲；不能把盾牌握把及機械零件做進獸體。

## QA/限制

- AR111_C_dimensions.json：各原稿原生尺寸、PNG 格式、SHA-256/既有參考 SHA-256。
- AR111_C_overview.png：三獸全圖審稿。四視是造型提案而非由同一三維網格投影的正交量測圖；確切多視角骨骼、尾巴和鰭的連接、比例以及55度俯視必須於建模時驗證。不能直接當作已驗收 3D 原模。
- AR-111 本組未建模、綁骨、做動作、生成音效或使用 Tripo，0 點。
- 已有夔、燭龍及 AR-112 另案資產不重做；未變更任何 runtime、正式版、玩法、程式或既有資料。
- 先等熊隊長確認原稿；後續建模須再按照單項費用與核准條件執行。
