# AR-066 三位主角的 3D 角色：太空巴哥、兔比、聖誕女孩

> 2026-12-25 補充：太空巴哥定名「小巴隊長」，是系列主角，之後會出現在不同題材。身體與基本隊長裝要和太空頭罩、背包分開成可拆部件，方便換裝；頭、臉、體型和隊長星徽各篇固定不變。

- 狀態：**小巴隊長三段全身重製代表樣已交影片待認可；兔比、聖誕女孩兩段骨架候選已交影片待檢查。2026-12-25 21:02 使用者指定後續 Tripo 綁骨、嘴巴必須能動；新扣點待核准。**
- 主責：④ 美術收檔。協作：⑥ 角色動作。承辦：GPT 製圖、整理模型與動作；Tripo 生成由使用者決定是否扣點
- 用途：巴哥是重製後記憶水晶的主角。兔比、聖誕女孩用在抽獎活動的舞台與大獎演出，取代逐張播放的圖片
- 品質對照：喵來神掌的喵喵（同樣是手機網頁即時 3D）。毛髮、布料、眼睛要達到同級

## 1. 造型依據（已定案，不重新設計）

| 角色 | 依據 | 保留 |
|---|---|---|
| 太空巴哥 | [全身動作圖](../../01_memory_crash/assets/source/pic/character/)、遊戲選單大頭 | 黃褐短毛、黑臉、皺紋、透明頭罩、藍金太空裝、胸口金色星徽、腳掌 |
| 兔比 | [五視圖](https://github.com/mootech-asia/cms_system/blob/main/event/20261111_lucky_wheel/source/images/lucky_wheel_SRC005_reference/rabbit-turnaround.png) | 1:3 身形、白色細毛、漸層墨鏡、藍橘耳機、海軍藍羽絨背心（胸前素面）、粉色掌墊 |
| 聖誕女孩 | [設定圖](https://github.com/mootech-asia/cms_system/blob/main/event/20261204_christmas_star/source/images/christmas_star_SRC001_locked_art/character-setting.png) | 約三頭身成年偶像、栗色長捲髮、金星髮飾、酒紅絲絨斗篷裙、白毛邊、金色繡星、酒紅短靴 |

## 2. 每位角色的交付順序

1. **多視圖設定圖**：正、左側、背、右側，同一比例、同一雙臂張開姿勢（T 字），嘴微開。每一視圖註明臉朝哪邊。另附六個表情、材質特寫、色票。
   - 兔比、聖誕女孩已有五視圖，只補 T 字姿勢四視圖與張嘴表情。
   - 巴哥目前只有正面，需補整張設定圖。頭罩另畫一份，不和頭黏在一起。
2. **模型原稿**：身體、頭髮或耳朵、配件分件。使用者看過 360 度轉台影片才往下。
3. **骨架與動作**：先交「待機」與「大開心」兩段，看過再做其餘。
4. **網頁交付檔**：依第 3 節規格壓縮，附遠看版本。

## 3. 規格

| 項目 | 要求 |
|---|---|
| 格式 | `.glb`，單位公尺，腳底中心為原點，臉朝 +Z |
| 高度 | 巴哥 1.0、兔比 1.5（不含耳）、聖誕女孩 1.5 |
| 近看版 | 25,000 三角面內，顏色貼圖 2048，法線與粗糙度合併 1024，壓縮後 2 MB 內 |
| 遠看版 | 6,000 三角面內，貼圖 1024，壓縮後 500 KB 內 |
| 骨架 | 變形骨 50 根內，每頂點最多 4 根影響；手指每手最多 4 根 |
| 附加骨 | 巴哥：雙耳、尾巴、下巴。兔比：雙耳各 2、下巴。聖誕女孩：頭髮 6、裙襬 4、斗篷 2、下巴 |
| 表情 | 變形目標：`blink`、`smile`、`mouthOpen`、`surprise`、`sad`。兔比戴墨鏡，不做 `blink`，改交鏡片亮度變化用的獨立材質 |
| 材質 | 頭罩、墨鏡鏡片、金屬扣各自獨立材質；不把光影畫進顏色貼圖 |
| 原稿 | `.blend`、未壓縮 `.glb`、4K 貼圖另存，不與交付檔混放 |

面數達不到毛髮品質時，先交品質合格的版本並註明實際面數，不要為了數字交糊掉的模型。

## 4. 動作

全部原地播放，24 fps。循環動作首尾同一姿勢；單次動作從待機開始、回到待機。每段名稱照表，程式直接用名稱呼叫。

### 共用（三位都要）

| 名稱 | 秒數 | 內容 | 播放 |
|---|---|---|---|
| `idle` | 4 | 呼吸、重心左右移、偶爾眨眼 | 循環 |
| `idle_look` | 3 | 往旁邊看、好奇，再看回鏡頭 | 單次 |
| `anticipate` | 2 | 身體前傾、雙手握緊、期待 | 循環 |
| `joy_small` | 1.5 | 點頭、小跳一下 | 單次 |
| `joy_big` | 3 | 蓄力、跳起、落地、雙手高舉 | 單次 |
| `sad` | 2 | 肩膀垂下、嘆氣，再打起精神 | 單次 |
| `wave` | 2 | 對鏡頭揮手 | 單次 |

### 各自專屬

| 角色 | 名稱 | 秒數 | 內容 |
|---|---|---|---|
| 巴哥 | `point` | 1 | 伸手指向盤面 |
| 巴哥 | `think` | 3 | 抓頭思考，循環 |
| 巴哥 | `tap` | 0.6 | 往前敲一下水晶，接觸點在 0.25 秒 |
| 巴哥 | `slash` | 1 | 揮出能量劍，接觸點在 0.45 秒；劍為獨立物件，掛在右手 |
| 巴哥 | `panic` | 1.5 | 看到炸彈慌張跺腳，循環 |
| 巴哥 | `hit` | 0.8 | 被爆炸震退，頭罩晃動 |
| 兔比 | `spin` | 1.2 | 雙手抓住轉盤邊緣往下拉，放手點在 0.55 秒 |
| 兔比 | `thumbs` | 1.8 | 推墨鏡、比讚 |
| 兔比 | `dance` | 4 | 跟著節奏擺動，循環 |
| 聖誕女孩 | `wish` | 2.5 | 雙手合十許願，循環 |
| 聖誕女孩 | `star` | 1.6 | 雙手把星光往上送出，放手點在 0.8 秒 |
| 聖誕女孩 | `heart` | 2 | 眨眼比愛心 |

標了接觸點或放手點的動作，誤差不超過一格；音效和特效會對這個時間。

## 5. 驗收

- 手機 390×844 的實際畫面大小截圖：表情看得懂，邊緣沒有雜點。
- 每段動作正面、側面各一支原速影片。檢查肩膀、手腕、裙襬、耳朵沒有穿插，腳不滑。
- `idle` 接每一段再接回 `idle`，不跳格。
- 近看版與遠看版同位置切換，輪廓一致。

## 6. 存放

| 角色 | 原稿 | 交付檔 |
|---|---|---|
| 巴哥 | `01_memory_crash/assets/source/3d/pug/` | `01_memory_crash/assets/runtime/models/pug.glb`、`pug-far.glb` |
| 兔比 | cms_system `event/shared/hosts/source/rabbit/` | cms_system `event/shared/hosts/rabbit.glb`、`rabbit-far.glb` |
| 聖誕女孩 | cms_system `event/shared/hosts/source/christmas/` | cms_system `event/shared/hosts/christmas.glb`、`christmas-far.glb` |

單檔超過 50 MB 先切片並附還原清單。推到工作分支後回報，不直接改正式頁面。


## 7. 小巴隊長設定圖代表樣交付（2026-12-25）

先查共用技能庫 `2d29dd217622dbe9498f24c2c34e7d8aa095e77f`（E14 T 字、E42 法線參考、N01/N14），Game Library 美術鐵則與幻想角色提示詞工坊 A 型設定方法。本單已鎖定造型，未使用隨機角色或另造故事、技能；E42 是建模後的法線/材質驗收，不將視角圖直接當 UV。現有太空巴哥 `memory_crash_charactor01_太空巴哥_idle_full.png` 為正面主基準，`happy.png` 補服裝材質；角色保留胖短腿大頭、黃褐短毛、深棕黑短吻、棕眼與原藍金隊長裝，固定單一金星胸章及捲尾。生成同一姿勢四方向母圖、同一臉的六表情及配件材質母圖，四張單視圖僅原生裁切，不放大、不重生。頭罩和背包是獨立參考，套裝示意不是合體建模；身體固定金色領圈，模型頭罩另做獨立玻璃及可拆配合領環，不能重疊兩圈。背包新背部設計還待驗收，避開尾巴。

| 檔名（原稿路徑依第 6 節） | 原生尺寸 | SHA256 |
|---|---|---|
| `pug_captain_detachable_equipment_materials.png` | 1774×887 RGB | `1f1d85b9f949d2b71cd9fa5fa18416bf05e72a27a518b3ac61443f8df97b019f` |
| `pug_captain_expressions.png` | 1536×1024 RGB | `1af49bdc9f8fcd04c0ac02b00e73c1586595211cc397f674ddced9463dc4eec2` |
| `pug_captain_tpose_back.png` | 625×642 RGB | `80a8bbeaf723e79f738f11013d073caa0f16905aac943083317f13ca1b07ee90` |
| `pug_captain_tpose_front.png` | 625×642 RGB | `3e4be49e9bdbf6aa185cbdbd6a7ad63db72e3918a7759fe17a0ce0de4a7c8813` |
| `pug_captain_tpose_left.png` | 420×642 RGB | `72c8abc1d5a9b0a27c70a34fb6f950de904ed2af14f8c4df730f81e1975ed5e0` |
| `pug_captain_tpose_right.png` | 420×642 RGB | `37ada39877385a758734078b9ce2c098a42729efe96812b3c99bde18ecf4c882` |
| `pug_captain_turnaround_tpose.png` | 2172×724 RGB | `cf534f834c406cd7a7bc231b1ddddf349f90462f96d05fabd787eae2106d7702` |

自檢：四視圖腳底約 y622px、頭頂約 y45–51px；前後雙臂水平、掌爪與身體分開，左右為嚴格側視示意且鼻尖方向明確，腳掌完整，嘴微開，胸口金星，背部捲尾；畫面為生成參考，非真正同一網格轉台，實際模型仍要量測。六表情依序上列自然、開心、閉眼，下列驚訝、悲傷、決心；可拆配件另圖兼材質樣本。原母圖有方向標籤，四拆圖同一縱座標範圍 y0–642，無文字；側視原生較窄。此批只交 7 張 RGB 設定原稿，未扣 Tripo 點，未產出 .glb/.blend、骨架或動作，未修改程式也未部署。待使用者認可設定方向，才確認模型製作方式與點數並交 360 度轉台樣本。兔比、聖誕女孩保持等待。

### 貼到新對話
接手 AR-066 小巴隊長，先讀本單及第 7 節原稿，Git `01_memory_crash/assets/source/3d/pug/`。先取得使用者對四視圖、六表情、可拆頭罩及背包的認可。建模依 E14 T 字，身體 1.0m，腳底原點、臉 +Z；保持星徽及原角色，玻璃頭罩與背包獨立物件／材質，別跟身體黏合。未授權不使用 Tripo 點數；模型 360 轉台通過才綁骨，待機及大開心兩動作先驗，接著依本單第 3–5 節完整交付。不可改正式頁面。


### 2026-12-25 15:13 使用者認可
使用者回覆「可」，第 7 節四視圖、六表情、頭罩及背包設定代表樣認可。模型階段可準備，Tripo 付費生成仍須明確核對點數並得到同意；未生成或扣點。建議僅高品質本體用少量點數，頭罩玻璃與背包採獨立 Blender 建模以節省點數且保證分件；實際費用與帳戶以提交前畫面為準。

## 8. 小巴隊長模型代表樣（2026-12-25）

- 15:26 使用者核准本體上限 80 點；Tripo H3.5 Ultra、4K PBR、私有、四視圖及去光照。實扣 70 點（3880→3810），沒有再扣點或綁骨。
- 原始 `Pug_Captain_Body_H35_4K.glb`：187,205,172 bytes，4,999,134 三角面、2,544,694 頂點、3 組內嵌 4K 貼圖（base color、RM、normal），身高 1.0m、腳底原點、正面 +Z，無 skin/animation。SHA256 `a167c77e58750ec302269f3197257ef78ddd49cad4e54e58caa02bb5ba5a46b9`。
- 模型正、左、右、背面實際檢視：大頭短腿、黑短吻、棕眼、金星胸章、掌墊以及捲尾保留；捲尾位置較原背面設定略偏右。頭罩、背包以獨立 Blender 物件建模；頭罩外殼檢查 1,544,033 個頭部頂點，無頂點超出外殼，最小估算間隙約 9mm。背包與四肢動作的穿插仍待綁骨驗收。
- 360°審查：實際模型轉台 48 個角度、24fps 4 秒，預覽渲染使用薄玻璃透明混合方便看臉（正式配件 GLB 使用 transmission）；非動畫，非手機效能驗收。預覽本體簡化至 224,956 三角面以渲染用，不是正式 25k/6k LOD。
- Git 原稿目錄：`01_memory_crash/assets/source/3d/pug/`。附件如下；187MB 完整高模已於 APHASEN 完成 Git 歸檔（提交 `282b7896e39e58f217254c79a10d3fc659f5522c`）。原始 GLB 分為 4 個分片，位於 `body-h35-4k/`，含 `manifest.json` 和還原說明。遠端分支已讀回且清單 SHA256 與原稿相符；四分片推送前逐一校驗。依 manifest 順序二進位串接，再核對原始 187,205,172 bytes 與 SHA256，才可減面。

| 檔名 | 內容 | SHA256 |
|---|---|---|
| `Pug_Captain_Accessories.blend` | 可編輯獨立頭罩、背包 | `02b52851e18bb141dcfe3d0861e947c6b03769794d3bab16a6529bf4b30a4ac4` |
| `Pug_Captain_Accessories.glb` | 獨立 `Helmet_Detachable`、`Backpack_Detachable` | `4e455e85a6914b2a6fb47a1014e05d04cbd96930cf70f4620271f82cc6d209ce` |
| `make_pug_accessories.py` | 配件 Blender 程式化建模原稿 | 見 Git |
| `Pug_Captain_360_Review.mp4` | 頭罩及背包組合 360° 環拍 | `fd56c738f01fcd634f2b3c74eeda653cfcc38e14ade29d2dd7f8290f29150808` |

**停止點**：使用者 360°造型認可前不綁骨、不製作動作、不做兔比及聖誕女孩、不改遊戲。認可後先依 manifest 還原及驗證原始高模，再依第 3–5 節進行近／遠模型減面、保留貼圖及星徽、配件可拆、骨架、先 idle 與 joy_big；動作通過才製作其他動作。不得使用新付費點數。未驗收的動作不宣稱已通過。

## 9. 17:37 造型認可；骨架與兩動作代表樣（2026-12-25）

使用者回覆「可以」，360° 造型通過。以已核准原始 4K 本體直接減面，不用上一階段轉台代理；不新增 Tripo 點數。技能庫查閱 main `aa4c7d87d360a26862b64ca69dba1808d4b87e7f` 的 character-rig、character-clips、character-factory、E44、LIB-02～10。依真實 T 字 mesh 實測骨點、自訂短肢及分區權重、獨立配件、同機位逐格檢驗；不套用 Unity/Rigify 專案腳本或更改引擎。來源與驗收原稿在 `01_memory_crash/assets/source/3d/pug/rig-sample-v1/`（APHASEN 提交 `ca2c29bb09644ac296304ef07cfdcb3c864d5fd7`）。

- 近看本體 22,471 三角面；含獨立配件 36,759 面。24 根骨（含非變形 socket/root），每頂點 ≤4 影響。GLB 17,030,276 bytes，含 `idle` 4 秒、`joy_big` 3 秒，24fps key、五個 morph target；完整可編輯 BLEND 23,703,113 bytes。兩者仍是原稿候選，非最終 2MB/500KB runtime。
- 實際 GLB 重匯入及 Three.js / 軟體 WebGL 播放；`review/` 中待機、歡呼各正面、側面、雙角度 MP4（96/72 真實取樣幀，24fps 原速）及 390×844 正面待機與跳躍截圖。未做實體手機效能測試。玻璃材質依實際渲染從較霧的效果調整至粗糙度 0.022、IOR 1.10、transmission .99，臉部清楚。
- 逐格量測：97+73 幀的頭罩 profile 近似體積檢查，手進入／頭部超出均為 0；待機與落地最低點約 0.031 mm，原地跳躍約 14 cm，腳底橫向範圍變化 <0.001 mm，兩動作首尾 bounds 完全重合，兩動作起始 bounds 亦相同。不是所有網格逐三角碰撞證明。局部最大邊伸長約 28.0/30.6 mm，待機閉眼是單網格貼圖形變，需後續深化真正眼瞼；不宣稱全部表情達正式驗收。
- 4K 原貼圖與高模保留。遠看本體已試減面至 4,996 三角但尚未綁骨或驗收，未交 runtime。可拆頭罩、背包需後續減面和壓縮，不為達數字犧牲臉部。

**此代表樣待使用者核可。** 然後製作其餘 11 段動作、完善表情、壓縮 near/far（含配件）、重驗轉接與行動裝置。原要求兔比及聖誕女孩保持等待，AR-070／071 已收到但不插單。未改任何遊戲程式、未部署。

## 10. 骨架與兩段動作：美術收檔意見（2026-12-25）

對象：`rig-sample-v1/Pug_Captain_Rig_TwoClips.glb`（SHA256 `efb8c5db…`）。在網頁 three.js 實際播放，兩段動作逐格輸出正面、斜側、側面。建議：**骨架通過，表情與大開心退回修改**，最終由使用者決定。修好前先不做其他 11 段動作。

| 項目 | 結果 |
|---|---|
| 骨架、比例、肩膀、星徽、配件可拆 | 通過。逐格沒看到肩膀破面，手和頭罩沒有穿插 |
| 腳底、循環 | 通過。腳不滑，頭尾同姿勢 |
| 眨眼 | **退回**。[眼球被壓扁，沒有眼皮蓋下來](refs/pug-rig-review/expressions.webp)，待機第 41、79 格起會看到 |
| 微笑、張嘴、驚訝、難過 | **退回**。開到 100% 仍幾乎跟平常一樣。難過時還在吐舌笑 |
| 臉頰 | **退回**。表情一動，左臉頰下方出現深色小三角，是網格裂縫 |
| `joy_big` | **退回**。[手只舉到肩膀高，軀幹幾乎不動](refs/pug-rig-review/joy_big.webp)：脊椎最多轉 3.7°、耳朵 3°，看起來像展開雙臂 |
| `idle` | 小修。[重心和耳朵幾乎看不出在動](refs/pug-rig-review/idle.webp)：脊椎 1.2°、耳朵 1.1° |
| 尾巴 | 小修。設定圖在正中，模型偏一側 |

修改方式：
1. **眼睛**：眼球拆成獨立網格，加同膚色的上下眼皮蓋過眼球。眨眼全閉要看不到眼白。
2. **表情幅度**：以已認可的 `pug_captain_expressions.png` 為準。難過要收舌頭、嘴角向下、眉頭內側抬高；驚訝要睜大眼、嘴變圓、眉毛抬高。390×844 畫面、角色高約 180 像素時，五種表情要能一眼分辨。
3. **大開心**：蓄力時蹲低並壓扁身體，跳起時拉長，落地再壓一次。雙手受頭罩限制時，往外斜上舉到頭罩兩側，腳掌離地時收腿。耳朵和尾巴晚身體 2 到 4 格跟上。落地後加兩下小跳或搖擺，不要停住。
4. **待機**：呼吸讓胸口和肩膀看得到起伏，左右換重心，耳朵和尾巴跟著晃。

正式交付時一併處理：
- 目前 17 MB，規格是近看版 2 MB 內。減面貼圖試算過可以做到：25,000 面、2048 貼圖約 2.17 MB，再壓縮即可。
- 頭罩和背包 15 個物件請合併成「玻璃」「其餘」兩個，目前每個都要多畫一次。4,608 面的玻璃和背包也要減面。
- 頭罩玻璃不要用 `KHR_materials_transmission`，手機要多畫整個畫面一次，臉也會變糊。改用一般透明材質加反光。

## 11. 小巴隊長完整動作交付（2026-12-25 18:20 使用者指示繼續）

原始高模 SHA256 `a167c77e58750ec302269f3197257ef78ddd49cad4e54e58caa02bb5ba5a46b9`，不重新生成，追加 Tripo 0 點。依第 10 節收檔意見先修基礎造型動畫：以原網格及 4K 貼圖製作近／遠版本、UV split cheek 幾何焊接、獨立上下眼瞼與閉眼線、sad 收舌與暗色口部遮片、眉嘴形變加強、歡呼跳高至 16 cm、延遲耳尾與增加待機呼吸幅度、頭罩/背包同材質子件合併。保持原比例及獨立可拆根節點，不穿過頭罩伸手。近看仍使用較清晰的低粗糙度 transmission，**遠看改一般透明+clearcoat**；近看成本仍需實體手機確認。表情近拍口鼻及閉眼邊緣尚有局部不自然，不冒稱完整藝品質驗收。尾巴原核准造型保留偏側；思索手勢在頭罩帽緣，不穿罩；掌爪指向為卡通手掌非獨立手指。

### 交付檔及驗收

| 版本 | 路徑 | 三角面（含配件） | 容量 | 貼圖 | 動作 |
|---|---|---:|---:|---|---:|
| 近看 | `01_memory_crash/assets/runtime/models/pug.glb` | 23,238 | 1,581,812 bytes | 2048 base / 1024 normal+RM | 13 |
| 遠看 | `01_memory_crash/assets/runtime/models/pug-far.glb` | 5,652 | 472,980 bytes | 1024 base / 512 normal+RM | 13 |
| 獨立光劍 | `01_memory_crash/assets/runtime/models/pug-energy-blade.glb` | 道具獨立 | 18,484 bytes | 簡易 PBR | 掛於 Sword_Socket.R，只在 slash 使用 |

兩版 25 根骨（含 root及配件 sockets）、每頂點≤4 影響、11 個 mesh。GLB 含第 4 節完整 13 段；tap 第6格 .25s，slash 第11格 .45833s（允許一格）；tap/hit 動畫長度為 .60/.80s。正式檔使用 EXT_meshopt_compression 與 KHR_mesh_quantization，接入方需配置 MeshoptDecoder。原稿 BLEND、未壓縮 GLB、原 4K 三貼圖、量測資料及製作腳本位於 `01_memory_crash/assets/source/3d/pug/full-rig-v1/`。本體與頭罩、背包獨立根，光劍也獨立。

APHASEN 推送 `63dd2f2c7de552bbd62e3f9740518e0de394e9c9`，59 個新增素材。由 GitHub 讀回三個 runtime 檔案的 byte 數與兩份 manifest，近/遠 SHA256 見 delivery-manifest。兩套源 GLB 每版622幀 re-import QA：起末及 idle start bounds 完全同位，最低腳底 0.031/0.467 mm，頭罩近似體積手越界 0，joy_big 最高 1 個頭部點越界（近似體積並非全部網格穿插證明）。局部最大邊伸長 41.3／49.0 mm，完整資料見 QA。逐格播放遠看手機 GLB 的13段正反側面已錄，26支各正／側原速片（24fps、短片長度四捨五入為整幀）、609幀／25.375s 總片、390×844 近拍與約180px 遠近同鏡位比較，含配件關閉檢視。用 Three.js 本地軟體 WebGL 重播，並非實機 FPS 驗收。沒有修改任何遊戲程式，沒有直接部署或宣告上線。

技能查庫 `aa4c7d87d360a26862b64ca69dba1808d4b87e7f`：character-rig / character-clips / character-factory、E44、LIB-02～10，實際量測原始 T pose、只調局部權重／輪廓、分開權重骨與配件、先 motion 後 LOD、同鏡頭實 GLB 驗證。下載或接手先讀 full-rig-v1/README.md 及兩份 manifest；待使用者對完整動作及實機質感認可後再安排兔比及聖誕女孩，不自行扣新點數。

## 12. 19:53 嘴部張合修正 V2 與兔比設定樣（2026-12-25）

使用者要求「嘴巴也要能動 請參考波特」「然後繼續完成美術需求」。已實查 CMS 波特 [porter-details.js](https://github.com/mootech-asia/cms_system/blob/main/event/20261222_porters_surprise/assets/js/porter-details.js) 的 barkOpening 音訊包絡以及 [index.html](https://github.com/mootech-asia/cms_system/blob/main/event/20261222_porters_surprise/index.html) porterJaw 在真實下吻／舌頭 rest-space mesh 的局部形變；依小巴本身面部幾何重做，不抄相異角色座標、不換嘴部貼圖。移除 V1 sad 遮片、保留原 UV/25 骨/配件/13 clips，重新寫入 mouthOpen 0～1，所有動作首末 0.05、joy_big 最高 0.92，並可供未來音訊同步接入。近版 249、遠版 61 頂點局部位移。未另做獨立口腔拓撲；近拍閉嘴仍有少量原舌尖、遠版原口角貼圖小瑕疵，待美術驗收。

| V2 候選（保留 V1 檔案） | bytes | 三角面 | SHA256 |
|---|---:|---:|---|
| `01_memory_crash/assets/runtime/models/pug-mouth-v2.glb` | 1,576,656 | 23,126 | dd19acd411bfe03f1158086f81756dbeab2c27063e8c8363ab996f750379989a |
| `01_memory_crash/assets/runtime/models/pug-far-mouth-v2.glb` | 470,528 | 5,620 | 5ef4c4326fabc3e31035703f68acd0335697fee9f3b44df9c4e3f7cd70bc66af |

完整近／遠 BLEND、未壓 GLB、製作腳本、QA、嘴部三段比較和實際 GLB 24fps 歡呼正側近遠影片在 `01_memory_crash/assets/source/3d/pug/mouth-v2/`。兩版各 13 段均在 Three.js 軟體 WebGL 實際載入及中段／接回待機測試，非實體手機驗收；動畫起末口部數值一致。保留 V1 交付及高模，不改正式遊戲程式、不部署、沒有新 Tripo 扣點。

兔比依既有 CMS 鎖定五視圖，已補四視圖原稿＋四拆圖＋張嘴正/斜側特寫，共 6 PNG，另 README；原稿候選歸檔在 `docs/art-requests/refs/ar066-rabbit-tpose/`，待設定認可後再依第 6 節正式 CMS 模型路徑工作，尚未生成或扣點。先讀 character-design / character-rig / character-clips / character-factory 與 CMS character-motion-rabbit；真 3D 骨架與既有 2D 光流方式分開，不混稱。APHASEN 推送素材提交 `b88b632aaaba38d95861e5e55fc01aedda13a975`，30 個新增檔案。兔比／聖誕女孩模型仍需逐角色費用批准，先看 360° 再綁骨，嘴部真實張合為共同驗收條件。


## 13. 聖誕女孩設定代表樣（2026-12-25 20:07）

完成原鎖定設定的 T 字四視圖（正、左側、背、右側）＋四張無文字裁切原生圖＋張嘴正/斜側特寫，共 6 PNG 和 README。位置 `docs/art-requests/refs/ar066-christmas-tpose/`。依 CMS character-setting.png 既有定案，保留栗色長捲髮、金星髮飾及耳飾、酒紅絲絨、金繡星、白毛邊、短靴；修正右側視圖誤出現髮夾，髮夾僅角色左側。頭手腳完整，手臂水平且與軀幹分開，嘴微開。生成參考非同一網格轉台，實際建模需驗頭身、髮、裙襬、斗篷分件、可動下巴及真實嘴部張合。APHASEN 新增 7 個檔，提交 `593fd5a0e3ffaebf7b45ed03836c10280b5af21d`；已讀回兩張主圖。未生成付費模型、不扣點、不改遊戲、未部署。兔比／聖誕女孩兩份設定候選均待認可與點數上限確認；後續各自 360°、待機／大開心代表段及完整近遠版照原流程交付。

## 14. 13 段動作版（`full-rig-v1`，63dd2f2）：全部重做（2026-12-25）

使用者決定：表情退回修改，動作全部重做。以下是 `pug.glb` 在網頁 three.js 實際播放與逐段量測的結果（[對照圖](refs/pug-rig-review/full-v1.webp)）。

**可以留用**：骨架、造型、腳底、可拆頭罩與背包、檔案大小（近看 1.58 MB、遠看 0.47 MB）、難過會收舌頭。

**動作為什麼要重做**
| 量到的 | 結果 | 新標準 |
|---|---|---|
| 脊椎轉角，13 段裡最大 | 5° | 出力動作 20° 以上，胸與腰方向相反 |
| 頭 | 最大 7° | 出力動作 15° 以上，並比身體晚 2 格 |
| 耳朵 | 最大 3° | 跳躍、受擊 25° 以上，甩過頭再回來 |
| `hit` 身體位移 | 1 公分 | 後退 15 公分以上，單腳離地再站穩 |
| `slash` 胸口轉動 | 11° | 40° 以上，劍從左肩後方劃到右下 |
| `joy_big` 跳高 | 16 公分 | 25 公分以上，蹲低與落地各壓扁身體一次 |

目前每段都是「身體直立、只張開雙手」，慌張、受擊、開心的剪影幾乎一樣。請先交 `idle`、`joy_big`、`slash` 三段影片，通過後再做其餘。清單與新增的出招動作見 AR-074 第 4.1 節。

**表情與材質**
- 眨眼：眼皮已會蓋下來，但像兩片平的圓片，下緣有破洞。請讓眼皮順著眼球弧度，邊緣接到臉上。
- 微笑、驚訝跟平常差別仍小。難過的嘴是另貼一塊，看得到方格與接縫。
- 配件仍是 7 個分開的物件，請合併成「玻璃」「其餘」兩個。近看版仍用 `KHR_materials_transmission`，請改一般透明。

第 12 節的嘴部 V2 是在這次檢查之後才交，尚未在網頁檢查；動作仍照本節標準重做。


## 15. 20:11 兔比與聖誕女孩高模扣點核准（2026-12-25）

使用者核准兩款各上限 80 點，總上限 160 點。APHASEN 已核對原同一 Tripo 帳戶初始 3810 點，四視圖、H3.5 Ultra 高精度、4K、PBR、去光照、私有、5M 面控制，8K 與分部件付費選項不啟用。一次各 70 點，兔比提交後 3740，兩款提交後 3670，共實扣 140 點；目前生成中，未提交第二輪，不重扣。任務：[兔比](https://studio.tripo3d.ai/zh/workspace/generate/4bea5b1f-f287-4795-ac87-4bed87dfe015) ・ [聖誕女孩](https://studio.tripo3d.ai/zh/workspace/generate/ae5a4396-d2f6-4f29-962c-f3e716da793a)。完成後下載原模、驗證四面及 360° 代表樣供使用者認可；骨架、動作先停至造型驗收。原稿依第 6 節於 CMS 工作分支歸檔，不改正式。已查 AR-074、AR-073；依 AR-074 第 2、3 節與本單第 14 節的新動作標準，勿把小巴舊 13 段當已通過；小巴先重交 idle / joy_big / slash，兩位新角色也依新標準。無額外付費授權。


## 16. 兔比與聖誕女孩原生高模、360° 代表樣交付（2026-12-25 20:37）

兩個第 15 節既有任務均成功，未重生成或再扣點（70＋70 實扣 140，餘 3670）。APHASEN 下載兩份原生 GLB，GLB v2 header 宣告長度與實檔一致；雲端讀出三張內嵌貼圖各 4096×4096（basecolor、RM、normal）。原稿 SHA256 及九個分片逐片校驗，串接後重新算 SHA256／bytes 與原下載相符。未轉換或覆蓋原模。

| 原模名稱 | bytes | 三角面 | 位置頂點 | SHA256 |
|---|---:|---:|---:|---|
| `Rabbit_Body_H35_4K.glb` | 192,500,996 | 4,997,004 | 2,637,753 | a51beaedd6991ab12f05ba188f0a1272cde6f469eaa02c1ac0bc4cad5e68347a |
| `Christmas_Jiyoon_Body_H35_4K.glb` | 188,176,700 | 4,924,594 | 2,558,463 | ddef545503c02459d51211778943fa5abd741c48477adac3ea035edfd3e06032 |

原稿在 CMS 獨立工作分支 [art/ar066-rabbit-christmas](https://github.com/mootech-asia/cms_system/tree/art/ar066-rabbit-christmas/event/shared/hosts/source)，APHASEN 原模提交 `070718ca7a16fefa9e14c93536ba337717b7e9fc`，13 個新增檔（兔比 5 分片、女孩 4 分片、兩份 manifest 和還原 README）。另提交 `a8182cd99a88b49545d406d376a5918e792d629f` 8 個新增證據檔、兩組 360° 及四視面；遠端已回讀兩份 manifest 與 review.json（48/48 個不同渲染影格，影片 SHA256）。沒有 force push 或改正式頁面。

- [兔比原稿＋360°](https://github.com/mootech-asia/cms_system/tree/art/ar066-rabbit-christmas/event/shared/hosts/source/rabbit)
- [聖誕女孩原稿＋360°](https://github.com/mootech-asia/cms_system/tree/art/ar066-rabbit-christmas/event/shared/hosts/source/christmas)

使用原模 4K 材質及約 6% 三角面的審查代理（兔比 299,788、女孩 295,464 三角面），Blender Cycles 16 samples 實際繞模 48 個角度、每 7.5°、12 個不同影格/秒、4 秒、編成 24 fps MP4；沒有重生圖，不代表正式 runtime LOD。兔比保留白毛、漸層鏡片、耳機麥克風、背心、掌墊、短尾及微張嘴；女孩左側髮飾及刺繡、裙和髮輪廓、腳完整，背髮有小暗點待分件時查修。兩份 raw 各一 mesh、一材質、無 skin/animation，約 1m 高（兔比含耳），後續需分材質／配件、口腔真正張合、身高正規化、減面與骨架動畫。先交造型給使用者認可。本次未認可骨架／動作、不部署、不改正式頁面。小巴仍以第14節／[動作 AR-074](2026-12-25_motion-and-skill-fx.md) 的 idle / joy_big / slash 三支代表樣門檻為準，slash 新接觸點 0.20s；[守護獸 AR-074](2026-12-25_war-guardian-beasts.md) 為另一單，點數不得挪用。


## 17. 三位角色代表樣暨 Tripo 後續指定（2026-12-25 晚間）

- 兔比、聖誕女孩：使用者 20:42 要求繼續。已交兩位各 `idle` 4秒、`joy_big` 3秒的正側原速實際 GLB 影片與嘴部張合、遊戲大小截圖。CMS 工作分支 `art/ar066-rabbit-christmas` 提交 `d716c7869acfcd4a6b4f0767bb793413212e1755`，遠端58個新增檔：兔比32檔 [`rig-sample-v5`](https://github.com/mootech-asia/cms_system/tree/art/ar066-rabbit-christmas/event/shared/hosts/source/rabbit/rig-sample-v5)，聖誕女孩26檔 [`rig-sample-v1`](https://github.com/mootech-asia/cms_system/tree/art/ar066-rabbit-christmas/event/shared/hosts/source/christmas/rig-sample-v1)。原模無重生、零額外點數，未改正式、未交全套或遠看 runtime。
- 兔比 24,597三角面／23骨／每頂點最多4影響，雙耳各2骨、獨立鏡片，實際腳底跳高30.61cm。聖誕女孩22,936三角面／32變形骨（33關節）／每頂點最多4影響，跳高36.1cm，嘴部與下頜真實幾何張合，保留金星、頭髮及裙襬。兩者有近看面部、衣襬拉伸瑕疵，非完整碰撞證明，待使用者審。
- 小巴 AR-074 三段新全身動作候選 `755f5ce9d9f26bde03086a2c1bef9e93e79290b9`，`01_memory_crash/assets/source/3d/motion-v2/pug/`，眼皮仍需局部拓撲精修。
- 使用者 21:02：「綁好骨架 在tripo做 記得要做嘴巴」。已查 Tripo 既有原模自動綁骨費每隻20點、目前餘額3670，預設人形 Mixamo/ActorCore/UE5/VRM/Unity；畫面未有嘴部控制，匯出後必須檢查並補真實嘴部變形。尚未確認數量與新扣點，**未按自動綁骨、未扣點**，不重生原模。前列 Blender 候選保留比較，不是正式版。
