# AR-111 無盡之戰：5-1、5-2 其餘場景與景物，守護獸三隻設定圖

- 日期：2026-12-28。依據：使用者「無盡之戰ok。持續發出需求去製作」
- 狀態：**15/15 原稿已交；A、B 組使用者已認可並換上正式版（2026-12-28，退回用 `?scene=old`）；C 組 3D 已發 [AR-114](2026-12-28_endless-war_guardian-models.md)**
- 主責：Kevin（製圖）；接入：Claude；定案：使用者
- 付費：**0 點**。不生成 3D 模型、不綁骨、不做音效
- 交付分支：`claude/fervent-ride-4h0vjm`。先 fetch、合併最新版再推，不可 force push
- 規格來源：[AR-103](2026-12-26_endless-war_5-1-5-2.md)、[AR-076](2026-12-25_war-guardian-beasts.md)。內容不同時以這張為準

## 1. 已通過，可當風格基準
- 5-1、5-2 目標畫面三張：[中樞](../../03_endless_war/assets/source/pic/level5/ew5_target_5-1_core.png)、[影廊](../../03_endless_war/assets/source/pic/level5/ew5_target_5-1_shadowpath.png)、[首領場](../../03_endless_war/assets/source/pic/level5/ew5_target_5-2_boss.png)
- 燭龍、核心守衛、嚴烈、礦工設定圖。這四件不用再畫

## 2. 要做的 15 張
順序：A → B → C。做完一組就推，不用等回覆，直接接下一組。

### A. 目標畫面 6 張
在底圖上重畫，941 × 1672 PNG，無字。交 `03_endless_war/assets/source/pic/level5/`。

| 檔名 | 底圖 | 重點 |
|---|---|---|
| `ew5_target_5-1_observatory.png` | [觀測廳](refs/endless-war-5/plate_5-1_observatory.webp) | 白玉地與舊金飾，和中樞同一座遺跡 |
| `ew5_target_5-1_lightbridge.png` | [光橋](refs/endless-war-5/plate_5-1_lightbridge.webp) | 橋的範圍一眼看得清，兩側雲海有厚度 |
| `ew5_target_5-1_eyealtar.png` | [眼之祭壇](refs/endless-war-5/plate_5-1_eyealtar.webp) | 祭壇是全場焦點，雕紋清楚 |
| `ew5_target_5-2_midW.png` | [燭影迴廊](refs/endless-war-5/plate_5-2_midW.webp) | 和首領場同一套紫金天空 |
| `ew5_target_5-2_midE.png` | [共鳴台](refs/endless-war-5/plate_5-2_midE.webp) | 底圖裡的守衛與兩位歌者不要畫 |
| `ew5_target_5-2_secret.png` | [倒懸的城市](refs/endless-war-5/plate_5-2_secret.webp) | 倒懸的城市在遠景，不能蓋過地面 |

**不能動**：鏡頭角度、走道與房間邊界、柱子與祭壇的位置大小、光橋範圍、主角。不可多出看起來會擋路的東西。
**可以動**：材質、雕紋、磨損、光線、顏色、遠景、雲海。
紅色留給敵人預警圈，地面不要用大片紅色。

### B. 景物設定圖 6 件
每件一張 1536 × 1024：正面、側面、遊戲俯視角。無字、純淺灰底。交同一個資料夾。

| 檔名 | 內容 |
|---|---|
| `ew5_prop_armillary.png` | 渾天儀 |
| `ew5_prop_mirror-crystal.png` | 鏡晶 |
| `ew5_prop_winch.png` | 絞盤 |
| `ew5_prop_monorail-car.png` | 單軌車廂 |
| `ew5_prop_resonance-dais.png` | 共鳴台 |
| `ew5_prop_beast-stele.png` | 獸魂碑：五座同款，同一張附五種刻紋 |

動工前先看遊戲裡現在的樣子，大小比例與可走範圍照現況。

### C. 守護獸四視圖 3 張
每張 1536 × 1024：正、側、背、55° 俯視，同一條地面線。無字、無特效、純淺灰底。交 `docs/art-requests/refs/guardian/<獸名>/`。

| 檔名 | 守護獸 | 依據（`03_endless_war/assets/source/pic/sheet/`） | 必須認得出 |
|---|---|---|---|
| `jiuwei/endless_war_guardian_jiuwei_turnaround_v1.png` | 九尾狐 | `endless_war_spirit03_baizhi.png` | 九條尾巴分得開、額頭紋、白毛 |
| `wenyao/endless_war_guardian_wenyao_turnaround_v1.png` | 文鰩 | `endless_war_spirit05_hailan.png` | 大片翼狀胸鰭、尖吻、藍鱗，騰空姿勢 |
| `xuangui/endless_war_guardian_xuangui_turnaround_v1.png` | 旋龜 | `endless_war_spirit06_shipo.png` | 鳥喙龜首、六角龜甲金色裂紋 |

- 遊戲從上往下看，**背面和頭頂要好看**，縮到 390 寬仍認得出輪廓。
- 火焰、水花、光暈不要畫進去，特效由程式加。
- 旋龜設定圖和石破現有的旋龜背盾要像同一隻。

## 3. 不要做
- 材質貼圖 8 張：已有 EW-TEX-01，不重畫。
- 夔、燭龍守護獸設定圖：已有，不重做。
- 守護獸 3D 模型、綁骨：尚未核准點數（[估價](2026-12-27_points-quote.md)）。燭龍等四個已核准的模型看 [AR-112](2026-12-28_endless-war_four-models.md)。
- 音效：使用者指示排後。
- 無盡之戰 GUI（AR-079）：已廢案。
- 魔法陣、招式與預警特效：由特效組處理。

## 4. 每組交件附
原稿、README（工具、提示詞、已知問題）、總覽圖、尺寸檢查；A 組另附與底圖的疊圖比對、390 寬前後並排。不覆蓋舊檔，改版另存新版號。不得出現模仿其他作品的識別元素。

## 5. 收件後
Claude 檢查後接成預覽版，拍實機圖給使用者看，使用者同意才上正式版。

## 設計調用紀錄
讀了 AR-103、AR-076、AR-052、AR-107 第 2 批與點數估價。沒有生成圖，沒有扣點。


## A 組交付｜2026-12-28
六個目標畫面 6/6 已交原稿，全部原生 941×1672 PNG、無 UI/字、零點，未改 runtime 或正式遊戲。共鳴台原程式六支錐晶，原底圖受遮擋；依要求移除守衛及歌者。六張同鏡底圖疊圖及 390px 並排可對照走道、柱、光橋和主角位置；材質重繪有局部像素差，Claude 不可依圖重定碰撞。詳 [A 組 README／工具提示詞](../../03_endless_war/assets/source/pic/level5/README_AR111_A.md)、[總覽](../../03_endless_war/assets/source/pic/level5/AR111_A_overview.png)、[疊圖](../../03_endless_war/assets/source/pic/level5/AR111_A_overlay_390.png)。B/C 照序另批，待各組接入預覽、使用者認可。


## B 組交付｜2026-12-28
六個景物三視設定圖（渾天儀、鏡晶、絞盤、單軌車廂、共鳴台、獸魂碑） 6/6 原稿已交，全部原生 1536×1024 PNG，0點。詳 [B README/提示詞](../../03_endless_war/assets/source/pic/level5/README_AR111_B.md)、[總覽](../../03_endless_war/assets/source/pic/level5/AR111_B_overview.png)、[規格與 SHA](../../03_endless_war/assets/source/pic/level5/AR111_B_dimensions.json)。不做模型、綁骨或正式程式，待 Claude 接入預覽後熊隊長驗收。


## C 組交付｜2026-12-28
三隻守護獸四視設定圖（九尾狐、文鰩、旋龜） 3/3 原稿已交，全部原生 1536×1024 PNG，0點。詳 [C README/提示詞](refs/guardian/README_AR111_C.md)、[總覽](refs/guardian/AR111_C_overview.png)、[規格與 SHA](refs/guardian/AR111_C_dimensions.json)。不做模型、綁骨或正式程式，待 Claude 接入預覽後熊隊長驗收。
