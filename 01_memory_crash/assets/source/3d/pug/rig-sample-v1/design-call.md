AR-066 小巴隊長造型確認後（17:37）骨架代表樣
目標：以核准 T 字高模還原＋原貼圖，在實際 T pose 與待機／歡呼連續幀確認角色臉部、星徽、肩部、掌爪、耳尾、腳底完整；配件拆分。
採用：共用技能庫 main 的 character-rig、character-clips、character-factory、E44、LIB-02～10。按真實 mesh 切面量測骨點，再分區權重／配件各自骨骼、每點≤4；固定同機位逐幀取姿勢、測腳點與扭曲，先 idle / joy_big；先保持原核准造型、再比較 LOD。GLB 重讀測動畫輸出。 
不用：Rigify/Factory 專案腳本沒有對應 Unity 依賴及 live MCP，不換引擎；用 Blender 自訂短肢骨架與區域權重。也不再使用 Tripo 點數。E42 不把法線三視當 UV。
正式交付檔壓縮與物理手機驗收之後再做，這階段為代表樣。
