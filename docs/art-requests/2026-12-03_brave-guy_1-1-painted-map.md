# AR-002｜勇氣超人 1-1 手繪地圖（方案 A 試做）

- 狀態：**已交付待檢查（第三版）**。請直接看文末「第三版需求」與「第三版交付紀錄」；第一、二版只供追溯。
- 附件（請先看）：`02_brave_guy/assets/source/pic/scene/brave_guy_scene02_1-1_corridor_concept.png`
- 交付資料夾：`02_brave_guy/assets/source/pic/scene/map_1-1/`
- 接進遊戲後只在 `?scene=painted` 預覽，正式場景不動。

## 目的
把整關直接畫成可以鋪在遊戲地面上的手繪地圖，取代程式拼的方塊場景。畫面品質要等同已認可的概念圖 `assets/source/pic/scene/brave_guy_scene02_1-1_corridor_concept.png`（風格、配色、材質、光源都沿用它）。

## 為什麼要拆成房間
遊戲鏡頭很近，手機一個畫面只看得到約 8×17 公尺。一整關畫成一張圖會被放大好幾倍，畫面變糊。所以每個房間各畫一張，再用通道連起來；房間組合起來就有迷宮感，也就是白貓 Project 那種「房間＋通道」的結構。這裡只學它的結構原則，不使用它的素材，也不模仿它的角色或 UI。

---

## 需求內容

為手機 3D 動作遊戲《勇氣超人》第 1-1 關「放學走廊」繪製 **4 張地圖圖塊**：3 個房間、1 段通道。畫風、配色、材質、光源全部沿用附件概念圖：溫暖、可愛、圓潤的手繪校園；奶油色石牆、紅陶屋瓦、木門、綠色置物櫃、紅色圓鐘、盆花、落葉與花瓣；午後暖陽從畫面左上方照入，陰影朝右下。

### 共同規格（4 張都要遵守，這是能接進遊戲的關鍵）
1. **視角**：約 45 度高角度俯視。用平行投影，不要有消失點。左右牆要垂直向下延伸，不能往中間收斂。上方是北。附上的概念圖兩側牆會往內收，這次不要這樣畫。
2. **尺寸**：每張 2048×2048 px，PNG。房間外圍畫面要畫滿：牆外露出一點草地或屋頂，不要透明，也不要留白邊。
3. **地板**：可走的地板保持乾淨、平整、亮度均勻，只放淡淡的落葉、花瓣、光斑、地磚紋。不要在地板中央放家具或障礙物，那裡是戰鬥區。
4. **物件都靠牆**：置物櫃、花盆、圓鐘、長椅、噴水池等，全部貼著牆或放在角落。每個物件底部都要畫柔和的接觸陰影，讓它站在地上，不是浮著。
5. **門口**：每張圖的門口位置照下表留開口，開口寬度約為圖寬的 20%，置中，兩側用門柱或花盆收邊。沒有門口的邊就是完整的牆。
6. **禁止**：文字、數字、招牌字、角色、人影、動物、UI、浮水印、邊框。圓鐘不要畫刻度數字。
7. **一致性**：4 張的地板磚尺寸、牆高、牆色、光源方向要完全一致，拼起來要像同一棟建築。

### 4 張圖的內容
| 檔名 | 房間 | 門口位置 | 內容 |
|---|---|---|---|
| `brave_guy_map_1-1_A_start.png` | A 中庭（起點，最南） | 北、東 | 右下角是概念圖中的小噴水池和荷花，左下角是圓形綠籬，北牆有兩盞壁燈、一扇窗。最開闊的房間。 |
| `brave_guy_map_1-1_B_lockers.png` | B 置物櫃走廊（中段） | 南、北、西 | 左右牆排滿綠色置物櫃，中間偏左右各有一排「矮置物櫃島」，把地板分成三條平行通道，形成小迷宮。兩條通道互通，一條是死路，盡頭放一盆發光的花當小獎勵點。 |
| `brave_guy_map_1-1_C_hall.png` | C 大門廳（終點與魔王區，最北） | 南、西 | 北牆中央是概念圖那座拱形大木門，門內透出暖金色光，是整關唯一的焦點。兩側掛紅色圓鐘、盆花、藤蔓。地板中央最寬，用來打魔王。 |
| `brave_guy_map_1-1_D_corridor.png` | D 側廊（連接 B 西門與 C 西門的繞路） | 東（接 B）、北（接 C） | L 形窄走廊，寬度約圖寬 35%，其他部分畫成牆外的花圃與屋頂。牆上掛布告欄（內容只畫色塊與圖釘，不要字）、窗戶灑進光斑。 |

### 整關拼法（供參考，不用畫出來）
```
（已更正，見文末第二版）
 [D2 上段] → [C 大門廳]
    ↑            ↑
 [D1 下段] → [B 置物櫃]
                 ↑
              [A 中庭] →（A 東門：之後接支線，目前畫開口即可）
```

---

## 交付與檢查
- 存放：`02_brave_guy/assets/source/pic/scene/map_1-1/`，檔名照上表。交付方式照 [README](README.md)。
- Claude 收到後會檢查：尺寸、無文字無角色、平行投影（兩側牆不收斂）、門口位置與寬度、4 張的光源和磚尺寸是否一致、地板中央是否淨空。檢查後在對話中逐張展示，待使用者驗收。
- 接進遊戲的方式：每張依鏡頭仰角約 46° 補償拉長後鋪在地面；牆與大型物件的範圍描成碰撞區；房間之間依門口對齊。

## 試稿交付紀錄（2026-12-03）

- 四張試稿原為 `_alternate/ar-002-painted-map/`；第三版起 A、B、C 試稿移入 `map_1-1/` 作為最終底圖，D 試稿退回刪除。
- 尚未達原生 2048×2048，地磚與門縫待校準。這一批未接遊戲，不是上表訂定的正式交付。

## 第二版修正（2026-12-03，Claude 依試稿檢查）

試稿的畫風、視角、配色、光源、物件配置都通過，**第二版沿用試稿的視角與畫法**，只修以下幾點。

### 1. 更正：側廊拆成兩張（原需求寫錯）
原需求讓 D 的北口接 C 的西門，兩個開口方向不同，接不起來。這是需求單的錯，不是試稿的問題。改成：
- 側廊在 B、C 的**西邊**，分上下兩段，各畫一張 **1024×2048**（直式），與房間同一比例尺。
- `brave_guy_map_1-1_D1_corridor_low.png`（下段）：門口在**東側正中**（接 B 的西門）和**北邊**（接 D2）。走廊從東門往西，再轉向北直通上緣。
- `brave_guy_map_1-1_D2_corridor_high.png`（上段）：門口在**南邊**（接 D1）和**東側正中**（接 C 的西門）。走廊從下緣往北，再轉向東接東門。
- D1 北口和 D2 南口位置必須完全相同：橫向 320～704 px（置中，寬 384 px）。
- 走廊寬度一律 384 px。走廊以外畫牆外的花圃、草地、屋頂，可以放布告欄（只畫色塊和圖釘）和窗戶光斑。

### 2. 鎖定尺寸，讓 5 張能無縫拼接
- 房間 A、B、C：**原生 2048×2048**。D1、D2：**原生 1024×2048**。不要放大舊圖充數；如果畫不到原生尺寸，請在交付紀錄說明實際尺寸。
- **地磚**：每塊 128×128 px，格線對齊畫布左上角，所以 2048 寬剛好 16 塊。5 張的地磚大小、顏色、紋理要一致。
- **門口**：每個門口寬 384 px（3 塊地磚），置中在該邊。房間的門口在 832～1216 px；D1、D2 東門在縱向 832～1216 px。門口的地板要一路鋪到畫布邊緣，兩側用門柱收邊。
- **牆的位置**：沒有門的邊，牆一律畫在離畫布邊緣 128～256 px 的範圍內；最外面 0～128 px 是草地、花或屋頂。這樣兩張圖並排時，門口剛好對上。

### 3. 其他內容照試稿
A、B、C 的物件、焦點、迷宮走道都照試稿，不必改動。

### 4. 交付位置（更正）
- 直接放在 `02_brave_guy/assets/source/pic/scene/map_1-1/`，推到 `claude/fervent-ride-4h0vjm`，不要另開分支，也不要放到 `_alternate/`。還沒驗收的狀態由清單表格標示，不靠資料夾區分。
- 檔名：`brave_guy_map_1-1_A_start.png`、`brave_guy_map_1-1_B_lockers.png`、`brave_guy_map_1-1_C_hall.png`、`brave_guy_map_1-1_D1_corridor_low.png`、`brave_guy_map_1-1_D2_corridor_high.png`。
- 交付紀錄請逐張寫實際尺寸，並自我檢查：地磚是否 128 px、門口是否在 832～1216 px。

### 5. 場景動態用素材（使用者要求：保持美術品質之外，還要有風吹、花瓣、樹葉、刮風、水流）
底圖是靜態圖，動態由遊戲程式疊上去。程式需要知道哪裡是水、哪裡是植物，所以每張底圖（A、B、C、D1、D2）都要另外交下面兩張**遮罩圖**，加上全關共用一張**飄落物圖集**。

| 檔名 | 尺寸 | 內容 |
|---|---|---|
| `…_A_start_mask_water.png` 等，每張底圖一份 | 與底圖相同 | 黑白圖：水面和瀑布塗**純白**，其他全部**純黑**。沒有水的房間交一張全黑圖。邊緣可以有 1～2 px 柔邊 |
| `…_A_start_mask_foliage.png` 等，每張底圖一份 | 與底圖相同 | 黑白圖：會隨風擺動的部分塗**純白**，包括樹冠、花叢、綠籬、藤蔓、盆花的花和葉、草叢；花盆、樹幹、牆、地板塗**純黑** |
| `brave_guy_map_1-1_fx_particles.png` | 1024×512，透明背景 | 8 格（4×2，每格 256×256）：上排 4 種粉色花瓣（含櫻花瓣），下排 4 種樹葉（綠 2、黃綠 1、橘黃 1）。畫風、光源與底圖一致，單片置中、不重疊、不要陰影 |

- 遮罩檔名規則：底圖檔名去掉 `.png`，加上 `_mask_water.png` 或 `_mask_foliage.png`。例如 `brave_guy_map_1-1_B_lockers_mask_foliage.png`。
- 遮罩必須和底圖逐像素對齊，同尺寸，不能裁切或位移。
- 遮罩只用純黑和純白，不要灰階漸層（柔邊除外），也不要畫任何其他東西。

## 第二版交付紀錄（2026-12-03）

本次只交美術素材，未改遊戲程式、載入清單或正式場景。下表共 15 張，另有 1 張飄落物圖集，總共 16 張 PNG。所有底圖依共用座標原生重建，不是把 1254 px 試稿等比放大；試稿中已通過的噴水池、圓籬、窗、拱門、圓鐘和盆花部分以原尺寸或縮小的元素合成，牆、地磚、走道與草地在新畫布重製。

| 底圖 | 實際尺寸 | 水遮罩 | 植被遮罩 |
|---|---|---|---|
| [brave_guy_map_1-1_A_start.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_A_start.png) | 2048×2048 | [brave_guy_map_1-1_A_start_mask_water.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_A_start_mask_water.png) | [brave_guy_map_1-1_A_start_mask_foliage.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_A_start_mask_foliage.png) |
| [brave_guy_map_1-1_B_lockers.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_B_lockers.png) | 2048×2048 | [brave_guy_map_1-1_B_lockers_mask_water.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_B_lockers_mask_water.png) | [brave_guy_map_1-1_B_lockers_mask_foliage.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_B_lockers_mask_foliage.png) |
| [brave_guy_map_1-1_C_hall.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_C_hall.png) | 2048×2048 | [brave_guy_map_1-1_C_hall_mask_water.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_C_hall_mask_water.png) | [brave_guy_map_1-1_C_hall_mask_foliage.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_C_hall_mask_foliage.png) |
| [brave_guy_map_1-1_D1_corridor_low.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_D1_corridor_low.png) | 1024×2048 | [brave_guy_map_1-1_D1_corridor_low_mask_water.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_D1_corridor_low_mask_water.png) | [brave_guy_map_1-1_D1_corridor_low_mask_foliage.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_D1_corridor_low_mask_foliage.png) |
| [brave_guy_map_1-1_D2_corridor_high.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_D2_corridor_high.png) | 1024×2048 | [brave_guy_map_1-1_D2_corridor_high_mask_water.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_D2_corridor_high_mask_water.png) | [brave_guy_map_1-1_D2_corridor_high_mask_foliage.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_D2_corridor_high_mask_foliage.png) |

- [brave_guy_map_1-1_fx_particles.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_fx_particles.png)：1024×512 RGBA；四列寬、兩排高，每格 256×256。上排四種粉色花瓣，下排兩種綠葉、黃綠葉和橘黃葉，各自置中且保留透明間距。
- 自檢：五張底圖尺寸正確且不透明，128 px 地磚同一格原點，所有開口為 384 px，房間及側廊東門位於 `[832,1216)`，D1 北口、D2 南口位於 `[320,704)`。A 北↔B 南、B 北↔C 南、B 西↔D1 東、D1 北↔D2 南、D2 東↔C 西五個接縫已按半開像素座標驗證。A 東口保留給支線。接縫 12 px 不帶裝飾或動態遮罩，保留同一套原生地表。
- 自檢：10 張遮罩與各自底圖同尺寸、僅含 0／255；A 有池面與瀑布，另外四張水遮罩全黑。檢視 A 的水與植物疊圖確認取樣位置；目視檢查無文字、角色或浮水印，A 中庭及 C 王廳中央未擺大型物件。
- 待驗收：重新繪製的牆與草地筆觸比第一輪試稿整齊，未宣稱與試稿像素相同；請先驗收畫風與動態邊緣，再由現行 H5 預覽接入水流、植被擺動、飄落物及碰撞。本次沒有 H5 實機驗收。


---

# 第三版需求（2026-12-03，目前要做的就是這一版）

## 為什麼有第三版
- 第一版試稿（A、B、C）的畫風、光影、物件豐富度，使用者認可，**定為最終底圖**，已放進交付資料夾，檔名是 `brave_guy_map_1-1_A_start.png`、`brave_guy_map_1-1_B_lockers.png`、`brave_guy_map_1-1_C_hall.png`（1254×1254）。
- 第二版為了湊精準像素改用拼貼合成，牆變平、地板變空、樹和花幾乎消失，品質退步，**退回不用**（第二版底圖與遮罩已從資料夾移除，Git 歷史可查）。第二版的飄落物圖集 `brave_guy_map_1-1_fx_particles.png` 品質好，**保留採用**。
- 問題出在第二版需求把像素鎖得太死，是需求單的錯。第三版**不鎖像素**，門口和接縫由 Claude 在遊戲程式裡對齊。

## 最高原則
1. **品質第一，一律手繪生成，禁止拼貼合成**：不要把舊圖元素剪下來貼到新畫布，也不要用程式畫牆和地磚。品質基準就是第一版試稿 A、B、C：厚實的紅陶屋瓦牆、牆上藤蔓與壁燈、牆外茂密的花叢、樹和櫻花、地上的樹影光斑和落花。
2. **用原生尺寸**：圖像工具能直接產出多大就交多大，不要放大或縮小，也不要硬湊 2048。

## 要交的東西
### A. 側廊兩張（新畫）
側廊在 B、C 的西邊，分上下兩段，各畫一張**直式**圖，比例約 1:2（例如 768×1536 或工具的原生直式尺寸）。畫風、視角、光源（左上暖陽）、牆、地磚大小都和 A、B、C 一致。

| 檔名 | 門口 | 內容 |
|---|---|---|
| `brave_guy_map_1-1_D1_corridor_low.png` | 東側中間（接 B 的西門）、北邊（接 D2） | 走廊寬度和 A、B、C 的門口一樣寬。從東門往西，再轉向北直通上緣 |
| `brave_guy_map_1-1_D2_corridor_high.png` | 南邊（接 D1）、東側中間（接 C 的西門） | 從下緣往北，再轉向東接東門 |

- D1 北口和 D2 南口要在同一個橫向位置，兩張上下拼起來要接得上。門口大概在中間即可，不必精準到像素。
- 走廊以外畫牆外的花圃、草地、樹、櫻花，要和第一版 A 的牆外一樣茂密。牆上可放布告欄（只畫色塊和圖釘，不要字）、窗戶、壁燈，地上要有窗戶光斑和落花。

### B. 遮罩（A、B、C、D1、D2 每張各一套）
遮罩要照著**實際交付的那張底圖**塗：同尺寸、逐像素對齊、純黑白，邊緣可以有 1～2 px 柔邊。A、B、C 是照第一版試稿塗。

| 檔名後綴 | 白色區域 | 用途 |
|---|---|---|
| `_mask_water.png` | 水面、瀑布（A 有，其他沒有水的交全黑） | 水流與反光 |
| `_mask_foliage.png` | 會隨風擺動的：樹冠、櫻花、花叢、綠籬、藤蔓、盆花的花和葉、草叢。花盆、樹幹、牆、屋瓦、地板塗黑 | 風吹擺動 |
| `_mask_light.png` | 發光處：壁燈燈罩、亮著的窗、C 大門的門內暖光 | 燈光輕微呼吸閃爍 |

檔名規則：底圖檔名去掉 `.png`，加上後綴。例如 `brave_guy_map_1-1_A_start_mask_foliage.png`。

### C. 飄落物圖集
沿用第二版的 `brave_guy_map_1-1_fx_particles.png`，不用重畫。

## 交付
- 檔案放 `02_brave_guy/assets/source/pic/scene/map_1-1/`，推到 `claude/fervent-ride-4h0vjm`。不要另開分支，不要覆蓋 A、B、C 底圖和飄落物圖集。
- 共 17 張新檔：側廊 2 張，加上 5 張底圖各 3 張遮罩。
- 在本文件最下方寫「第三版交付紀錄」：逐張檔名與實際尺寸；自我檢查遮罩有沒有對齊底圖（請附上自己疊圖看過的結果）、D1 和 D2 能不能上下接上；和需求不同的地方。
- 把 `docs/art-requests/README.md` 清單的狀態改成「已交付待檢查（第三版）」。

## 第三版交付紀錄（2026-12-03）

- 17 張新 PNG：D1、D2 兩張全幅新生成的手繪風地圖，沒有剪貼舊圖或以程式畫牆／地磚；直接交原生 887×1774，沒有改尺寸。A、B、C 的第一版原圖與既有粒子圖集完全不改（逐檔 Git blob 校驗）。
- 以下底圖前三張為既有檔；每格遮罩皆為本次新檔。底圖與三張遮罩同尺寸。

| 底圖 | 實際尺寸 | 水流遮罩 | 植被遮罩 | 燈光遮罩 |
|---|---|---|---|---|
| [brave_guy_map_1-1_A_start.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_A_start.png) | 1254×1254（既有） | [brave_guy_map_1-1_A_start_mask_water.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_A_start_mask_water.png) | [brave_guy_map_1-1_A_start_mask_foliage.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_A_start_mask_foliage.png) | [brave_guy_map_1-1_A_start_mask_light.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_A_start_mask_light.png) |
| [brave_guy_map_1-1_B_lockers.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_B_lockers.png) | 1254×1254（既有） | [brave_guy_map_1-1_B_lockers_mask_water.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_B_lockers_mask_water.png) | [brave_guy_map_1-1_B_lockers_mask_foliage.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_B_lockers_mask_foliage.png) | [brave_guy_map_1-1_B_lockers_mask_light.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_B_lockers_mask_light.png) |
| [brave_guy_map_1-1_C_hall.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_C_hall.png) | 1254×1254（既有） | [brave_guy_map_1-1_C_hall_mask_water.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_C_hall_mask_water.png) | [brave_guy_map_1-1_C_hall_mask_foliage.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_C_hall_mask_foliage.png) | [brave_guy_map_1-1_C_hall_mask_light.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_C_hall_mask_light.png) |
| [brave_guy_map_1-1_D1_corridor_low.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_D1_corridor_low.png) | 887×1774（新） | [brave_guy_map_1-1_D1_corridor_low_mask_water.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_D1_corridor_low_mask_water.png) | [brave_guy_map_1-1_D1_corridor_low_mask_foliage.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_D1_corridor_low_mask_foliage.png) | [brave_guy_map_1-1_D1_corridor_low_mask_light.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_D1_corridor_low_mask_light.png) |
| [brave_guy_map_1-1_D2_corridor_high.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_D2_corridor_high.png) | 887×1774（新） | [brave_guy_map_1-1_D2_corridor_high_mask_water.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_D2_corridor_high_mask_water.png) | [brave_guy_map_1-1_D2_corridor_high_mask_foliage.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_D2_corridor_high_mask_foliage.png) | [brave_guy_map_1-1_D2_corridor_high_mask_light.png](../../02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_D2_corridor_high_mask_light.png) |

### 自檢與待接項目
- 逐張確認 15 個遮罩都由實際底圖座標描繪，像素值只含 0／255，三層互不重疊。A 池面／瀑布有白色，其他 4 張水遮罩均全黑。逐張看過顏色疊圖：A 的水、綠籬與壁燈；B 的盆花與狹長壁燈；C 的拱門透光窗格、牆燈與藤蔓；D1、D2 的花木、窗格與燈罩。未把整面牆、路面或窗口光斑當燈光取樣區。
- 側廊的原圖接縫自檢（未對底圖縮放、平移）：D1 北口約 x=309–569、D2 南口約 x=244–571，實際共同通路約 260 px。兩段往右開口，北上／南下能形成共同通路；D2 南口左邊較寬、中心約偏左 32 px，由 Claude 在場景中對位，不宣稱原圖已無縫。已在驗收對話附接縫截面及五張遮罩疊圖。
- 監看動態時建議先試水流、植被與燈光三層，再試過門和碰撞。未接進 H5、未改遊戲程式或正式地圖，等待 Claude 檢查與使用者驗收。
