# AR-067 衝啊小巴隊長：宇宙魔幻水晶篇｜Logo 與遊戲內藝術字

- 狀態：**三批原稿已交付（繁中 V2 已認可；英日及藝術字待驗收／接入）**
- 主責：④ 美術收檔。協作：⑤ 內容多語。承辦：GPT
- 用途：《記憶水晶》重製後的正式名稱（取代暫名「巴哥星晶隊」，舊名不要再出現）。[可玩樣本](https://littlebow11549.github.io/games/01_memory_crash/crew/)目前是暫用字
- 範圍外：介面框、按鈕、地圖、道具與首領

## 1. 名稱（逐字）

| 語系 | 主標 | 副標 | 排法 | 狀態 |
|---|---|---|---|---|
| 繁中 | 衝啊小巴隊長 | 宇宙魔幻水晶篇 | 衝啊／小巴隊長／副標，共三行 | **已定案** |
| 英文 | Captain Pug! | The Magic Space Crystals | CAPTAIN／PUG!／副標，PUG! 最大 | **主標已定案**；繁中樣本通過後做 |
| 日文 | 突撃！パグ隊長 | 宇宙の魔法クリスタル編 | 突撃！／パグ隊長／副標 | 暫定，先不要做 |

「小巴」是這隻太空巴哥的名字，不是小型巴士，不要畫車。

## 2. 系列規則

「衝啊小巴隊長」是**系列名**，之後會用同一位主角做更多題材；「宇宙魔幻水晶篇」是第一篇。

- 主標是固定的系列 Logo，不可放進只屬於這一篇的東西（水晶、星環、星球）。換成別的題材也要能直接用。
- 副標是獨立的一塊「篇名牌」，題材元素全放在這裡。以後新的一篇只換篇名牌。
- 篇名牌的寬度要能容納 4～8 個中文字，擺在主標下方的位置固定。

## 3. 造型方向

像週六早晨冒險卡通的片頭：熱血、好笑、有速度。

- **衝啊**：最有動作的一行。字身往右上斜約 8～10 度，筆畫尾端拉出短速度感，像火箭起飛。暖橘到金黃。
- **小巴隊長**：整個 Logo 最大、最厚的一行。胖圓厚實的立體字，字面奶油金，側面深藍。「小」或「巴」擇一字長出一對下垂的巴哥耳朵，只用這一個角色特徵，不貼整隻巴哥。
- **宇宙魔幻水晶篇**：放在下方的弧形飾帶或水晶橫牌上，藍紫水晶切面，像影集的篇名牌。字高約為「小巴隊長」的四分之一，仍要清楚可讀。
- 裝飾：主標只能有一顆隊長星徽；篇名牌可以有一小段星環和一到兩顆水晶。不要整排碎晶堆在外圍。
- 主標自己有完整的深藍外框，單獨使用也成立；篇名牌疊在主標下緣，合起來像同一個標誌。光源固定左上，材質參考[現有字標](../../01_memory_crash/assets/runtime/pic/branding/memory_crash_branding05_logo_01.webp)的厚度，不沿用它的文字。
- 中文筆畫要正確：「衝」中間是「重」，「啊」左邊是「口」，「隊」「長」「篇」不可缺筆或寫成簡體。

## 4. 交付

| 批次 | 檔案 | 規格 |
|---|---|---|
| 1 代表樣 | `pug_captain_series_zh-Hant.png` | 系列主標，只有「衝啊小巴隊長」。1536×1024，真透明，四邊留白至少 60px |
| 1 代表樣 | `pug_captain_ep_crystal_zh-Hant.png` | 篇名牌，只有「宇宙魔幻水晶篇」。1536×512，真透明 |
| 1 代表樣 | `pug_captain_logo_crystal_zh-Hant.png` | 上面兩件組合好的完整版。1536×1024，真透明 |
| 2 | 英文、日文各三張，檔名尾碼 `_en`、`_ja` | 名稱確認後再做 |
| 3 | 藝術字，三語各一張：開始 START／スタート、過關 CLEAR／クリア、差一點 SO CLOSE／おしい、水晶狂熱 CRYSTAL FRENZY／フィーバー、答對 PERFECT／正解 | 每張 1200×480，真透明，檔名 `pug_captain_word_{start,clear,close,frenzy,right}_{zh-Hant,en,ja}.png` |

- 原稿放 `01_memory_crash/assets/source/pic/branding/pug-captain/`，不壓縮、不改舊檔。
- 不烘焙背景、光暈底板或陰影方塊。另附深色底、亮色底各一張檢查圖。

## 5. 驗收

- 13 個字逐字核對。
- 完整版縮到寬 280px 時，副標每個字仍讀得出來；系列主標縮到 160px 仍讀得出來。附這兩張縮圖。
- 真透明：放在深藍與白底上，邊緣沒有白邊或灰底。
- 使用者看過代表樣才算定案，GPT 自評不算。

## 貼給 GPT 的提示

> 請讀 games 倉庫的 `docs/art-requests/2026-12-24_pug-crystal-crew-lettering.md`（AR-067）。先只做第 1 批繁中三張：系列主標、篇名牌、組合版。這是系列作品，主標之後每一篇都會重複使用，不可放水晶或星球。主標「衝啊小巴隊長」，副標「宇宙魔幻水晶篇」。完成後推上 Git，並在對話附上預覽圖和縮小檢查圖，等使用者確認再做第 2、3 批。

## 6. 第 1 批交付紀錄（2026-12-25）

主責④美術收檔，⑤內容多語，中央交付；使用者驗收尚未完成。技能庫 `2d29dd217622dbe9498f24c2c34e7d8aa095e77f`：N01 精確文字／用途／尺寸，N15 黑／白／主題底透明邊檢查，game-ui-art §1/3 厚輪廓、統一左上受光與小圖辨識。9-slice 不適用固定字標，T-pose 不適用。現有 Memory Crash 字標僅參考立體厚度；不沿用水晶或舊字。

以 ImageGen 生成主標與篇名牌（1536×1024、2172×724 原生 RGBA），保留真 alpha，清除 alpha<8 的微弱孤立背景殘留，等比向下取樣置中，不插值放大。組合版由同一兩件原畫等比排版，篇名牌疊在星徽下緣，不重生文字。

| 原稿 | 尺寸 | alpha 非零邊界（左、上、右、下）｜SHA256 |
|---|---|---|
| `pug_captain_series_zh-Hant.png` | 1536×1024 RGBA | (80, 120, 1456, 904)；`8085492264f195c9becbff97e3ec25987e689e35c1c5c32753ca442364fd2437` |
| `pug_captain_ep_crystal_zh-Hant.png` | 1536×512 RGBA | (70, 95, 1466, 417)；`94c710ceac750cc3b73aaceb4c54b6fdca588a3befe20849a869437ebc99907e` |
| `pug_captain_logo_crystal_zh-Hant.png` | 1536×1024 RGBA | (133, 34, 1403, 990)；`1f0d24555075e2cfb9082d5671f5179266dabc9cb17cba6292ae3f4f31e9fc25` |

自檢：13 字逐字目視「衝啊小巴隊長」「宇宙魔幻水晶篇」，主標不含水晶、星環或星球；一對耳、一枚星徽，篇名牌兩顆晶體與短環。主標四邊至少 80px，篇名牌至少 70px；所有檔案無不透明背景、alpha 0–255。白底／深藍底（#142139）自檢，縮到主標 160px 與組合版 280px 仍可辨；檢查圖在對話交付，不新增預覽資料夾。未修改遊戲程式、舊素材、正式入口或其他需求。未做遊戲內接入或實機驗證。待使用者認可，再做英日三件及三語藝術字。

### 貼到新對話的交接提示詞
請接手 littlebow11549/games 的 claude/fervent-ride-4h0vjm 分支 AR-067。先讀本單與上面第 1 批交付紀錄，三個 PNG 位於 `01_memory_crash/assets/source/pic/branding/pug-captain/`。這批尚待使用者認可，不改正式入口、不覆蓋原稿；收到方向核准後依第 4 節開始第 2 批，並照第 5 節逐字／縮圖／透明自檢。


### 2026-12-25 14:18 使用者修正：巴字短折耳 V2
使用者：「巴字不夠巴哥 耳朵要再短一點」。以 V1 主標為參考，只修巴字的耳朵，改成短小、深棕黑、三角圓尖的向前折耳；原字形、配色、厚度、星徽、字樣及動勢依 V1 保留，未重設篇名牌。ImageGen 局部修訂後 alpha 低值清理與等比排版，重新組合原篇名牌；V1 保留不覆蓋。

- `pug_captain_series_zh-Hant_v2.png`：1536×1024 RGBA，四邊至少 80px，SHA256 `f2b8444889dddacc373acb93c7e5f35c6238ebbe71b429fd5653392bd8157616`。
- `pug_captain_logo_crystal_zh-Hant_v2.png`：1536×1024 RGBA，SHA256 `a1f4755387261ad4f0fd628611fd2491ef8fac347d82f8ee9980c266220e6bce`。
- `pug_captain_ep_crystal_zh-Hant.png` 保持原件與 SHA 不變。

深／淺底、160px 主標及 280px 組合版重新自檢，13 字目視可辨；待使用者確認短耳方向，仍未接入正式遊戲、未開始後續語系及藝術字。若核准 V2，後續語系沿用此短耳母題，非 V1 長耳。


## 7. 第 2 批交付紀錄（2026-12-25）
14:22 使用者確認「可以」，繁中 V2 短折耳及原篇名牌定案。第 2 批依同樣獨立兩件套出英、日各三張；日文沿用第 1 節暫定名稱，尚待使用者確認文字。英語 THE MAGIC / SPACE CRYSTALS 拆成兩行以保留小尺寸可讀；日本語パ的半濁點、グ的濁點完整，短折耳落在グ。主標只含金星徽與短耳，沒有水晶、行星或星環。篇名牌才包含短金環與兩晶體。生成母件後等比縮放、alpha<8 清理、組合使用各自兩件，不重生字。採用先前 N01/N15/game-ui-art，見第 6 節。

| 原稿 | 尺寸 | alpha 邊界 | SHA256 |
|---|---|---|---|
| `pug_captain_series_en.png` | 1536×1024 RGBA | 154,90,1382,933 | `59f08df6def252b00c3edf11e099e59d59586278986113a0854638959201a175` |
| `pug_captain_ep_crystal_en.png` | 1536×512 RGBA | 70,93,1466,419 | `e2c114773ed2f9c30d4b528e2087f85ef6c94ae7cfc68a962b0dac75f33a6c53` |
| `pug_captain_logo_crystal_en.png` | 1536×1024 RGBA | 208,43,1328,980 | `acd85677fa7baf1deeadd4751213c1b42a8a40c448c7648109b32050334887ca` |
| `pug_captain_series_ja.png` | 1536×1024 RGBA | 80,125,1456,898 | `f89ca7affa8aa01059d356a86b4a9aad61f9c1a7dc705cd5216ba047de70f5da` |
| `pug_captain_ep_crystal_ja.png` | 1536×512 RGBA | 70,94,1466,418 | `7a75173232c48ca6cfa768c5b21e4d918f23b2a47af6a1d58501de4befb83e7f` |
| `pug_captain_logo_crystal_ja.png` | 1536×1024 RGBA | 137,42,1398,982 | `57e1e1dbcb6c88c43c9128abd017a1c57385ed88ce63edf4ff60e49806dba2e2` |

主標留白≥80px；深藍／白底檢查及主標160px、組合280px 縮圖逐字目視通過。英日尚待使用者審稿、日文名稱未宣稱定案；未改正式遊戲。第三批依第 4 節 15 張藝術字另交。


## 8. 第 3 批交付紀錄（2026-12-25）
原稿 15 張，每張 1200×480 RGBA 真透明，不含背景或其他文字。每個用途先生成繁中，再針對相同母圖局部語系轉換，保持粗圓 3D 字、深藍邊、左上亮光：開始橘黃、過關金黃、差一點冰藍淡紫、水晶狂熱藍紫晶面與金邊、答對黃綠。採 N01/N15/game-ui-art，原生 1980×792 預期以實際輸出為準，僅等比下取樣到指定畫布、清理 alpha<8；不是程式字加框。300px 每張深藍／白底並排檢視，逐字目視核對 5×3；無硬底、白邊或裁切。

| 檔名 | 尺寸 | alpha 非零範圍 | SHA256 |
|---|---|---|---|
| `pug_captain_word_start_zh-Hant.png` | 1200×480 RGBA | 212,48,987,432 | `bd5162652e12d224ce229b595ee6a34c8c2bc229abea72978d659602dc469c51` |
| `pug_captain_word_start_en.png` | 1200×480 RGBA | 50,76,1150,404 | `1630c22146fca24e33878cc3f16f14e9bf947aba7b85194744c254c8beba98f0` |
| `pug_captain_word_start_ja.png` | 1200×480 RGBA | 50,55,1150,425 | `78643c71913dcfee508daf331e68f9f51b18549747e74047e915af19b2ac272f` |
| `pug_captain_word_clear_zh-Hant.png` | 1200×480 RGBA | 199,48,1000,432 | `7f83748a0c756f1a86353b68e12650b2f31b543ee33dd44c7de57c3da3051a8c` |
| `pug_captain_word_clear_en.png` | 1200×480 RGBA | 50,80,1150,399 | `ae7c84efba7e2a28c5fb06013bb97df33e8f72ff52f7cf87a653b633cf93ab51` |
| `pug_captain_word_clear_ja.png` | 1200×480 RGBA | 120,48,1079,432 | `2c67cfa6155774411bd9ce158c226b887715e7771ee2a3cd0f30b01f2dcd60a0` |
| `pug_captain_word_close_zh-Hant.png` | 1200×480 RGBA | 83,48,1116,432 | `ee3f207a1c644ac2238514cb34d6a6c1b92a1e14530f80550240211b5d382e5e` |
| `pug_captain_word_close_en.png` | 1200×480 RGBA | 50,114,1150,366 | `22c0a72b3a50d700df8bbaf7e6637d5b65be29d2d51ef630d769bd24e712b241` |
| `pug_captain_word_close_ja.png` | 1200×480 RGBA | 88,48,1111,432 | `b0da5f14af933a9de3bb8b7acefff51ece13ca8d2eb9eb9161abdcb9c93a7453` |
| `pug_captain_word_frenzy_zh-Hant.png` | 1200×480 RGBA | 50,70,1150,409 | `4d70adad4d32b3617bff1296edb62197b79f45a8205b09c46fb8c3efd5248db5` |
| `pug_captain_word_frenzy_en.png` | 1200×480 RGBA | 51,152,1150,327 | `bf65860b4066f37d849317da1b35f3e10af471218e5b276de9db4bc4a04c39cb` |
| `pug_captain_word_frenzy_ja.png` | 1200×480 RGBA | 50,70,1150,409 | `4eb1db0aa250b24831e676dc37f32f42ebbccaa9382ca3d21fe9f55a7a87cbd3` |
| `pug_captain_word_right_zh-Hant.png` | 1200×480 RGBA | 231,48,969,432 | `942b982bc99fef145ea312956d0353df68cd977126d3564ff00f1667a5832d90` |
| `pug_captain_word_right_en.png` | 1200×480 RGBA | 50,110,1150,370 | `4cd71e025659f0ff4ffb06ed4ae8029651d8e565c02d5c4a4dc667560258edec` |
| `pug_captain_word_right_ja.png` | 1200×480 RGBA | 235,48,965,432 | `9e98ab3cac922a9105affd806ca28fc2d2827030de231bf3088867f03bc3ac36` |

本單共 24 個交付槽（3 繁中、6 英日、15 藝術字），另保留 2 個 V1 長耳舊檔，現行繁中主標及組合版以 `_v2` 為準，篇名牌不變。尚未接入程式、未真機測試、未發布；日文暫定名稱需內容多語校對。使用者 14:31 回覆 Ok，後續藝術字仍以審稿為準。

### 最新交接提示詞
接手 AR-067：先讀本需求單全部交付紀錄及 AGENTS.md，取得分支最新版本。原稿已在 `01_memory_crash/assets/source/pic/branding/pug-captain/`，使用繁中短耳 `_v2` 主標與組合版、原篇名牌及英日獨立三件；遊戲藝術字以 `pug_captain_word_{start,clear,close,frenzy,right}_{zh-Hant,en,ja}.png` 對應用途及語系。先確認日文名稱和文字、遊戲實際掛載尺吋，保持等比無損原稿，按既有 runtime 規格產生交付檔，保持獨立篇名牌可替換。只在使用者授權後接入，保持原遊戲規則與正式入口；縮圖、三語、遊戲授權流程與手機實際畫面驗收後再發布。
