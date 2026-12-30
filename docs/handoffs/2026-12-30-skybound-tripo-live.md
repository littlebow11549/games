# 天際行者 R5.2｜AR-122／SR-14 五名飛行者替換

[遊戲中心](https://littlebow11549.github.io/games/?game=skybound-riders&lang=zh-Hant&v=r52-f523a85) · [直接選角](https://littlebow11549.github.io/games/05_skybound_riders/?stage=riders&map=streets&lang=zh-Hant&v=r52-ar122b) · [3D 角色檢視](https://littlebow11549.github.io/games/05_skybound_riders/?stage=studio&rider=blade&lang=zh-Hant&v=r52-ar122b) · [製作紀錄](../../05_skybound_riders/PLAN.md)

2026-12-30，遊戲內版本 v0.5.2。熊隊長已在私人候選後指示「替換上去」與「模型如果有問題就修到好再上」。已經過部門自檢、總監檢查、獨立 QA release_review 兩輪及中央修復複查。發行目標為預設分支 `claude/fervent-ride-4h0vjm`，由 `codex/skybound-scenery-r52` 整合，納入 9791741 的 GC-13.2。保留新版輪播縮圖、交錯收藏卡及首頁六個核准槽位、其餘遊戲與原有存檔。[f9f6c3a](https://github.com/littlebow11549/games/tree/f9f6c3a/05_skybound_riders) 已完成[正式部署](https://github.com/littlebow11549/games/actions/runs/52687303893)及兩條入口的試飛。[f523a85](https://github.com/littlebow11549/games/tree/f523a85/05_skybound_riders) 的窄螢幕標題修訂也已[發布成功](https://github.com/littlebow11549/games/actions/runs/52688883669)。

## 工單和分工

- SR-14.1～7　Kevin 已交[五份 Tripo 原始收件](2026-12-30-skybound-tripo-raw-v1.md)。依 [manifest-v1](../art-requests/deliveries/AR-122/manifest-v1.json) 逐一核對 SHA-256，女天使先驗 ZIP 再驗其中的 GLB。原件不動。原核准 350 點已扣，後製、減面、綁骨、裝備、試飛與替換合計追加 0 點。
- 角色部／中央執行離線三檔減面、關節及蒙皮。以單一比例、Y 向上、−Z 正前、腹部原點校正。頭骨下有雙眼中點。每頂點最多四個權重，分開髮束、衣襬、腿內襯、羽片及翼根。遊戲保留獨立飛劍、飛行器及噴口，另有 15 個特效掛點。每次僅載入選中角色和畫質的本體。遊戲裝備與 GLB 本體分別提交，組裝檔供外部檢視。
- SR-14.8～10　中央工程與 QA 檢查三種鏡頭、五人選角、3D 檢視、技能和旋轉。第三人稱與頭後近景用實際蒙皮，第一人稱保留角色配色與可動手指的專用近景手臂，依眼位、傾身和拉起控制入鏡。動作有待機、起飛、滑翔、左右傾身、爬升、俯衝、衝刺、受擊。九段可獨立播放。實飛使用同一骨架按操控和接觸點連續調整，技能另算。
- SR-09.1、12.1、13　場景部 taipei、characters、desert 與中央視效／介面更新四城七區的遠山、光色、天空、水面、沙地、林地、風與介面。保留 104,827 棟台北圖資、碰撞和反射。用視錐及倒影聯集排除畫面外道路與護欄，調節繪圖像素密度，維持 90 Hz 物理。按原片觀察低空速度、逆光植被和地形層次，沒有重用片中素材。以交付畫面供玩家比較，無實體手機畫質或幀率結論。

|編號與角色|骨數|低／中／高本體三角面|低檔 MB|專屬技能|
|---|---:|---:|---:|---|
|01 凌霄劍仙|36|20,422／30,956／46,262|2.51|御劍破空，加速與快速轉向|
|02 曦光聖翼|36|27,990／41,544／57,156|2.94|曦光守護，回復能量並擋一次撞擊|
|03 逐風駕駛|21|14,192／21,808／34,346|1.87|雙渦超頻，免能量衝刺，可煞車取消|
|04 超能力者|20|16,298／25,554／39,592|1.76|念力引潮，吸引拾取物及減緩威脅|
|05 極光戰神|20|17,854／28,058／40,998|1.98|極光震盪，清除附近空中威脅|

低、中、高的內嵌基色 1536、2048、4096，另有法線及金屬粗糙度圖。原始 4K PBR 另存。高檔天使保留羽翼分片，面數比原先建議預算高，未把高檔指定為手機預設。全部 15 份合計 60,263,792 bytes。[製程](../../05_skybound_riders/tools/actors/README.md) · [逐檔校驗、裝備與接觸數值](../../05_skybound_riders/assets/records/skybound_riders_record03_ar122.json) · [模型、圖片和聲音清冊](../../05_skybound_riders/assets/manifest.json)

## 驗收和返工

1. 獨立複核指出劍仙抬膝時腿部斷開及新模仍讀取舊臉圖集。分離內腿、補有權重的內襯與靴筒，修正膝下接縫，停用多餘圖集。重看仰角及技能。調整駕駛雙腕與車把，再把天使頭後近景移向展翼空隙，保留中央準星和前方視野。翼面在急轉近景仍可能進入側邊視野。
2. Khronos 驗證器與 Three.js GLTFLoader 載入 15 份本體及 5 份組裝版，0 錯誤、0 警告。每段 4 時刻，540 次本體、360 次組裝網格檢查。三檔九動作與技能另量測 150 組，靴底與劍面間隙低於 0.5 mm，手與把距離約 1 mm，翼根未偏離，戰甲噴口與對應裝備頂點最大距離 9.32 mm。上述為採樣結果，非所有混合姿勢的全域保證。
3. 16 組 Node 測試、兩份離線重建校驗、過期載入及重試、三語桌機與手機首頁、工作室、25 組人物／場景、四模式、跟隨鏡頭、多指技能、直橫直、掠水與 24 方位巡檢。Chromium 和 WebKit 手機尺寸各五人 × 三鏡位 × 兩方向，回直後狀態保留。新模檢查每位只讀一份 GLB，WebGL 無錯誤。
4. 390×844 固定尺寸、軟體 llvmpipe、低畫質劍仙，101 俯衝／高空／橋下三段單幀三角面中位數由 102,606／123,288／115,340 到 86,446／102,892／74,212。R5.2 同步讀像素測得中位時間 384／412／310 ms，未見穩定計時提升。這是軟體繪製負載對照。尚未在實體 iOS 或 Android 長測。手機可用[幀時入口](https://littlebow11549.github.io/games/05_skybound_riders/?stage=riders&map=streets&timings=1&lang=zh-Hant&v=r52-ar122b)飛行後暫停看 FPS、P95 毫秒與實際畫布尺寸，資料留在本機。
5. 交付後如需對照，`?dev=all&models=classic` 使用舊程式人物及獨立紀錄。正式回退請從最新預設分支另提交針對本作的修正，保留其他部門更新，不可強推。

## 正式站驗證與 SR-14.10a

2026-12-30 05:33:50 UTC，f9f6c3a 部署成功。以 HTTPS 下載主站及本作檔案共 156 份，逐一比對 SHA-256 均相符，含全部 15 份 GLB。實際從三語正式首頁驗主按鈕和卡片。手機尺寸觸控模擬由主按鈕選女天使，桌面由收藏卡選駕駛。兩者均進 3D 檢視播左傾、回選角、台北起飛、施放專屬技能、切換人稱、暫停和繼續，觸控另驗直橫直。兩次檢視到起飛均命中 GLB 快取。其餘三位從快速連結驗右傾、近看與返回，戰甲另驗技能及暫停效能顯示。沒有開發者全開開關，沒有實體手機測試。

- 舊 R5.1 站外測試只列三份地圖。R5.2 另讀取當前檔次的裝備光照檔，已改按四個確切檔名重測通過。新人物不請求舊臉部圖集。糾正工作目錄 sparse checkout 的 GLB 排除後，13 個場景對照已完整重跑，起點、油門、位置、方向、速度及高度相同。
- 公開版日文戰甲長音在 390×844 換行。補測發現日文駕駛、英文劍仙也有斷行。調整檢視區標題欄，維持兩側按鈕及名稱。新增 [studio-layout.cjs](../../05_skybound_riders/tests/studio-layout.cjs)，15 種尺寸、三語、五角色、近看及全身共 450 組，Chromium 從 38 組異常修至 0，WebKit 複測亦 0。品質部 release_review 獨立複查無阻擋。樣式及入口快取版 r52-ar122b。遊戲邏輯、本體、裝備和材質位元不變。
- Pages 此次成功，但 Actions 提示全站 artifact 達 1,549,180,176 bytes，超出 1 GB 建議／限制，後續部署有容量風險。另有 Actions 的 Node 20 棄用提示。未改其他作品、Pages 工作流程和發行範圍。

### f523a85 發布後複查

- 正式站重新下載 156 份檔案，逐件符合 f523a85。相較首次發布，只有兩個入口 HTML、首頁導向程式和 `css/panels.css` 改變。全部 15 份本體、遊戲程式和場景一致。
- 依公開網址重跑手機模擬主按鈕和桌機收藏卡。兩條路均通過語系、名單、動作、起飛、專屬技能、視角、暫停及繼續，手機另驗直橫直。實際 3D 頁逐項確認日文戰甲 390×844、英文劍仙 351×720、日文駕駛 360×800 使用新版樣式，三個名稱都保持單行，返回時保留角色。
- 平台部署與模擬測試已完成。實體手機長時錄影、幀率與溫度、玩家對人物及場景的最終主觀評價仍待確認。預設分支併入 1eaabe8 的其他遊戲交接，未移除既有資源。

## LIB-01

M58、M59 只採原片研究結果。M65 手機基準、M67 三視、M68 高模與 M69 [五份組裝檔及驗證](../../game-library/records/skybound-r52-actors/asset.zip) 分別留存。M70 [五段原片與逐格紀錄](../../game-library/records/skybound-r52-films/asset.zip) 是 540×960、24 格／秒固定步進的遊戲畫面，非實體手機計時。M71 [五人合輯、13 條航線對照及正式站紀錄](../../game-library/records/skybound-r52-live/asset.zip) 包含兩次回讀、行動版旋轉、影像比對資料與 SHA-256。共用方法已推送至 skill-library [E50、E55](https://github.com/littlebow11549/skill-library/commit/0d9ccc7)、[E56](https://github.com/littlebow11549/skill-library/commit/9119247) 和 [E59](https://github.com/littlebow11549/skill-library/commit/a5e99b9)。© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，ODbL 1.0，Geofabrik Taiwan。地形採 Mapzen Terrain Tiles／USGS SRTM。[圖資及授權](https://littlebow11549.github.io/games/05_skybound_riders/flight/data.html?lang=zh-Hant)。

## 貼到新對話

接手 littlebow11549/games《天際行者》R5.2，AR-122／SR-14。先 fetch 預設分支 claude/fervent-ride-4h0vjm，讀 AGENTS.md、game-library/README.md、docs/HANDOFF.md 和 docs/handoffs/2026-12-30-skybound-tripo-live.md。遵守 LIB-01，保留五份原件，勿重送 Tripo、勿強推。五人三檔、九動作及窄版標題 f523a85 已上線。查 M69～71，優先實體手機直式測 101 俯衝、橋下掠水、雙指技能與旋轉，再依熊隊長的實玩結果調整。
