# 無盡之戰 EW-AUDIT.4 特效檢視

由上層檢視頁載入。請透過 HTTP 提供整個遊戲目錄，保留相對路徑。播放器只讀遊戲模組、資料和媒體，不啟動遊戲存檔或音效。

## 盤點方式

本版 400 列依**可單獨審查的畫面層或觸發情境**分列。同一招的接觸、能量、字卡、舊圖集、影片可個別判定。不同敵招可能共用相同的光效函式，列數不等於獨立原畫數。

- 216 列以 WebGL 播放戰鬥與機關。使用遊戲中的 InkFx、InkArts、KaijuInk、Fx、BeastForm、RockGuard 等，補上固定靶位與鏡頭。專看範圍、配色、軌跡、預警。角色動作、音效、鏡頭震動及戰鬥傷害沒有重演。衝刺招檢查預警，複數落點和投射物用模擬路徑。
- 81 列以原遊戲繪製函式、CSS 關鍵影格或註明的原圖模擬播放。包含標題火、衝擊格、接觸、巨靈戰軌跡及切入字卡。切入保留繁中圖稿，縮到檢視框。
- 36 列為逐格圖集，18 列為原始靜音影片。備用檔和審稿檔可能未在正式版啟用。
- 帝江「鏡像複製」與「逆熵」在招式表中，迷宮實際由 js/world/mirror-depths.js 的 mirrorSentinel 排除。兩列均標「跨模式對照」，分別展示鏡像階段司鏡大招、逆熵階段時鐘演出，勿當成迷宮招式通過。混沌歸一也未列入該守衛的輪替。

- 14 列單獨載入原生場景著色器與粒子，涵蓋風暴城的雷雲、風雨、落雷與列車氣流，雷塔的漩渦與雲層，潮汐水面及淺水漣漪，以及熔爐坩堝。以示範的時間、風向和靶位檢視。
- 35 列為浮動文字與轉場示例。數字使用 NumberArt.paint 的四排圖集，擬聲字包含九個繁中原稿及共用文字版，另含無效、極限閃避兩種提示。選單與劇情重播 19 種關鍵影格示例，使用審查框中的獨立元素，未連動遊戲邏輯。

## 仍須連同關卡實測的缺項

下表列出目前未逐項隔離的範圍。相同效果的緩動、顏色、語言和所有排列組合並未各占一列。角色與物件遮擋、實際戰鬥鏡頭、不同裝置效能都須回到遊戲驗收。

| 來源 | 尚未單列或需另外實測 |
| --- | --- |
| js/world/city-layer.js、stage11-art.js | 城區日照、燈光與月台機件的實際遮擋 |
| js/world/tide-art.js、tide-ruins.js | 水面與遺跡材質疊合、實際走位及跨房間水跡 |
| js/world/mine-art.js、forge-art.js | 礦區 Dust、MinerRays、LavaPools，熔爐 CoreFurnace 核心閃光及噴口機件 |
| js/world/eye-art.js、rings-art.js、kunlun-finish.js | 崑崙天空日夜切換、光橋、光束與暗核，地面和環境聯動 |
| js/world/mirror-depths.js、mirror-fragments.js、mirror-bell.js | 鏡面反射、記憶碎片與鐘體響應 |
| js/world/four-*.js、tripo4.js | 綁定模型、材質及動畫節點的特效。獨立招式光效之外的局部亮度、裝備連動需在模型上查驗 |
| js/ui/embers.js | 舊版火星由 EMBERS_ON 關閉，不當作正式效果重播 |
| js/ui/presentation.js、impact-letter.js、css/game.css | 語系替換、連擊浮字避讓、受擊反色與同屏限流，多人聲效及音畫同步 |
| js/kaiju/view.js、css/arena.css、css/duel.css | 角色支援印記、對決多層速度線與鏡頭、操控回饋及部分表單按壓轉場 |
| js/ui/story.js、ending.js、mirror.js、harbour.js | 分鏡銜接、對話與影片同步。專用劇情影片及結局不逐鏡當成戰鬥特效 |

## 更新與驗證

在本目錄執行 `node build.mjs`（Node 22 以上），重建 catalog.json、keyframes.js、cut-style.js 和 extra-style.js。更新時保持識別碼穩定。戰鬥模組在 stage.js，環境在 environment.js，切入與文字使用 overlay.js 及 extras.js。新招式、新樣式與新場景觸發點需同步核對。

Chromium 驗證包括首批原生戰鬥預覽的逐時像素變化，介面與圖集的畫面，37 張角色與巨靈戰切入，以及分批測試 18 支影片的解碼、靜音和循環設定。另已檢視 14 個原生環境渲染結果，並驗證 5 個合力切入、16 組浮字、19 組選單及轉場的暫停、重播與卸載。這些測試用於檢查播放功能，美術判定由審稿者填寫。
