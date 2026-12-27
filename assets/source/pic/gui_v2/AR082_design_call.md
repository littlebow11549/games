# AR-082 ／ AR-110 第 2 項設計調用紀錄
- 日期：2026-12-27。主責：④ 美術 Kevin / Codex；總監方向／交件：root；獨立接入及實機：Claude；審稿：熊隊長。
- 基準：Games `30b50d2164cf3ec16c0777d9f9b7157b1fcabc80`，AR-110 §2.2、AR-091 §3–6、AR-082、docs/DESIGN_SYSTEM.md；第 3 頁之外維持現狀。已讀共用技能庫 main README、projects/games、threejs-game-ui-designer、game-ui-art、mobile-viewport、學習筆記 N01/N02/N15/N16/N19 及本庫 AGENTS、LIB-01/02~10、VIS-01。技能庫版本採 APHASEN 核對 main 遠端 2715f7953127ff34da598fc8322bbc2ec8d7cb6d。
- 目標：找遊戲時先看清楚主視覺；8 類別與 2 種愛心以同一潔淨白／珊瑚紅圓角線條語言，24px 真實縮圖辨識；空狀態用中性卡片＋心形插畫、無角色/品牌文字。現役Pug素材直接合成，保持 03 其餘卡片與 V1 01/02 不變。
- 調用 game-ui-art 視覺語言、圖示形狀與對比/狀態：不再為 CSS 框重出圖，採 SVG 幾何母稿、PNG 真 alpha、同一心形輪廓；驗收 24px 與亮/深背景。
- N15 四邊透明、安全區：驗 PNG 192×192 或 720×480，四邊 ≥8px，無不透明底；N16 真實尺寸 390px 靜態對照；N02 拿掉非必要裝飾、文字交由程式。
- VIS-01 採同尺寸像素證據：03 只改 Pug 卡片局部、board 01/02 逐像素維持；本單不接入，互動與真機未驗。N19 按壓、mobile-viewport 實車狀態/安全區、多語及點擊熱區不是本次靜態資產驗收，Claude 接入後測。
- 工具：Inkscape 可編輯向量原稿與無損輸出、ImageGen 透明空狀態母圖（root 生成，保留原圖/提示詞）、Pillow 像素級原件合成與量測。無 3D、付費 API 或扣點。
