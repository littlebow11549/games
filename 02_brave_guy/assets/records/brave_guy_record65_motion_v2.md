# AR-074-BG1 動作優化候選

既有GLB維持原檔。來源與逐狀態對應：`../source/3d/motion-v2/recipe.json`。28套模型、31型態、281執行狀態，包含重用／別名，非281段新原作。

程式配方：`js/motion-polish.js`局部骨架姿勢；`js/motion-transition.js`可重用顯示姿勢過渡；`js/visuals.js`接入與快取。每實際骨架關節採原鍵＋49規則時間點及接觸點取樣，SLERP／平滑曲線疊加；不是影像放大或2D逐格新畫。影片24fps取景與骨架key數分開計數。沒有新模型／新貼圖／新音樂／付費生成／Blender原稿。

原腳／根骨軌道、原秒數及已知出力姿勢保留，生成的玩家walk/run另加上身細節而保留stride及offset。候選URL motion=new，不寫入正式設定；新舊片段快取分開。讀docs/handoffs/2026-12-26-brave-guy-motion-v2.md的驗證及未驗界線。
