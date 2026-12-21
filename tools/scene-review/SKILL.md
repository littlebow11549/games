---
name: scene-review
description: 製作、修改或驗收遊戲的場景、鏡頭、光照、動態、角色站位與操作介面時使用。適用現有及新遊戲，包含 2D、Canvas、2.5D、WebGL 和原生引擎。Use for game scene development and visual QA.
---

# 遊戲場景製作與複測

每次製作先找一個可操作的代表場景，寫下玩家當下要看清楚的事物與動作。修改前先保留基準，沿用原專案的角色、美術與效能預算。這套方法改編自 [Astra 3D Studio](https://github.com/0xCodez/astra-3d-studio/tree/b1f6e03f1998638f107052914a944d4f29623158/docs)，無須把遊戲換成其他引擎。

## 從取景到取捨

1. 記下版本、入口、語系、畫面方向、視窗、像素倍率、鏡頭、關卡、隊伍、動作時間與亂數種子。用測試存檔，等貼圖解碼與實際遊戲狀態就緒。檢查讀到的像素尺寸。開場、讀取、方向提示、全黑圖都不能代替遊玩畫面。
2. 先看原畫面，指明最影響操作的一個問題。看角色輪廓、視線引導、字與底色、遮擋、手指熱區與留白。抽查窄螢幕。動態至少看動作前、接觸與收尾，核對腳底、重心、慣性、陰影、特效與命中時點。
3. **2D 與介面** 分開查提示、可操作、結算狀態，核對圖集邊界、點擊框和文字。**2.5D** 固定距離及時間，確認遠中近景的速度、遮擋排序、腳下接地與血條。**3D** 同鏡頭同時間輸出成品、灰模、線框，檢查輪廓、法線、穿插和細分，之後才調光源方向、材質粗糙度、明暗與曝光。半透明與粒子另看成品。聲音單獨核對節拍。
4. 每輪只改一項，重跑原狀態，並排看原尺寸圖。記錄改動與副作用。有改善才保留，仍有問題就標明位置與下一步。測試注入不會進入正式檔。依專案流程再做全關、輸入、效能及真機驗收。
5. 新作在第一個可玩版本即建立取景入口。非瀏覽器專案以引擎測試場景、固定幀和原生匯出替代下列工具，保留同樣的狀態紀錄。未實測的平台需明列。

## 瀏覽器實作

在可信任的本機專案根目錄執行。使用 Python 3.10+、Pillow、Playwright 1.48+ 和 Chromium。環境缺少套件時可用獨立虛擬環境執行 `python -m pip install Pillow "playwright>=1.48"` 與 `python -m playwright install chromium`。以下 S 是本技能所在目錄。每次指定新的輸出路徑。

```sh
S=tools/scene-review
python "$S/review.py" --game all --dpr 2 --out /tmp/all-before
python "$S/review.py" --game 04 --region 10 --time 3 --dpr 2 --study --out /tmp/gap-test
python "$S/compare.py" /tmp/gap-test --base /tmp/all-before --out /tmp/gap.html
python "$S/compare.py" /tmp/all-before --out /tmp/gallery.html
```

| 入口 | 取景 | 限制 |
|---|---|---|
| 01 記憶水晶 | 固定種子 19，提示亮起與接受輸入 | 外部字型會被阻擋，動畫依狀態取樣 |
| 02 勇氣超人 | 1-0，測試傳送至場內，含操控介面及三種 WebGL 畫面 | 三種材質同步輸出，介面另拍。灰模和線框只測不透明網格 |
| 03 無盡之戰 | 遊戲內框，巨獸戰 1，種子 5，橫向對拼 | 略過全章背景預載，保留當場資產要求。有兩個點擊圈時暫停測試戰鬥迴圈，等待瀏覽器繪製。影片依狀態取樣 |
| 04 星之旅途 | 真實場景模組搭配隔離隊伍，行軍、前進四公尺及副本首領 | 只取野外畫布。指定秒數與區域 1–10。可選的 --study 只在記憶體改排距 |

如需縮短迭代，用 `--game 01` 等單一入口。1 倍內部檢查，2 倍檢視細節。比較前確認狀態與構圖相符，只有能鎖定時間的場景才適合逐像素比對。

## 其他遊戲與新作

```sh
python "$S/review.py" --game custom --root ./my-game \
  --path 'play.html?review=1&t=3' --ready '#game[data-ready="1"]' \
  --size 390 844 --dpr 2 --out /tmp/new-before
```

替換成本機相對路徑與可見的遊玩就緒元素。時間參數須由遊戲自行支援。自訂入口只擷取就緒畫面，需操作的遊戲可依 run 函式新增步驟，再將路徑、名稱與畫面登錄到 GAMES、TITLES 和 LABELS。Three.js 可由測試入口提供 window.review3D 的 THREE、scene、renderer、camera，再呼叫 passes.js。

僅用隔離 Chromium，攔截外站請求及 WebSocket，阻擋 Service Worker。不要傳入私人存檔或帶憑證的網址。report.json 保存狀態、像素尺寸、雜湊、灰階平均值與標準差、缺檔、阻擋網域、例外與可用的幾何資料。失敗時看 debug.png 及清單，不可用佔位圖掩蓋缺檔。成功只代表取景檢查通過。亮度不能判斷美術品質，軟體渲染及同步讀回耗時不能當手機幀率。
