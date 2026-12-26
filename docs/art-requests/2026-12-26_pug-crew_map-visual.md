# AR-109 衝啊小巴隊長：關卡地圖主視覺

- 狀態：**結案。A 合成圖 2026-12-26 由使用者通過並放進遊戲。底邊與右邊的漸層由程式端處理，B、C 分層不需要再交**
- 承辦：GPT 製圖，Claude 收圖、壓縮、套用。不扣點
- repo `littlebow11549/games`，分支 `claude/fervent-ride-4h0vjm`，不可 force push
- 使用者 2026-12-26 附上地圖上方小巴的截圖，指示「改成一張精美視覺圖」。
- 這張取代地圖頁上方的即時 3D 小巴。關卡裡會做表情與動作的 3D 小巴不在本單，維持不變。

## 1. 現況與版位
![現況](refs/pug-map-header-now.webp)

截圖是 390 寬手機，兩倍解析。**黃框**是主視覺範圍，**粉框**是小巴，**藍框**是 Logo（程式另外疊上，圖上不要畫）。

| 螢幕 | 主視覺範圍 | 小巴 | Logo |
|---|---|---|---|
| 390×844 | 390×268 | 137×196 | 210×158 |
| 320×568 | 320×156 | 67×96 | 128×96 |
| 844×390 橫式 | 左半 378×294 | 143×204 | 128×96 |

## 2. 參考
- 角色造型：`01_memory_crash/assets/runtime/pic/character/pug_captain_3d_still.webp`
- 場景與色調：`01_memory_crash/crew/assets/source/pic/gui_v2/pug-crew_crystal_planet_background_v2.png`
- 十二座地標的水晶質感：`01_memory_crash/crew/assets/source/pic/gui_v2/components/stations/`
- Logo（確認不會互搶）：`01_memory_crash/assets/runtime/pic/branding/pug-captain/pug_captain_logo_zh-Hant.webp`
- 精緻度基準：`assets/runtime/pic/stage/meow-palm_desktop.webp`

## 3. 畫面
小巴隊長是帶隊出發的艦長：站在水晶岩台上，身體微側、朝向右邊的 Logo，一手叉腰，一手向前指，神情自信帶笑。頭罩有清楚的玻璃反光與青色光邊，太空衣有布料縫線與金屬亮面，腳邊幾顆發光水晶往上打光。背後是水晶星球、紫色星雲與細星。

- 光源：左上暖金主光，右後方青藍輪廓光。角色要從深藍背景裡跳出來。
- 縮到小巴只有 96 px 高時，臉、眼睛、金星、手勢仍要看得清楚。細節集中在臉與胸口，不要靠小裝飾撐精緻度。
- 畫面下緣要自然融進現有地圖背景，不能看到一條切線。

## 4. 交付
| 代號 | 檔名 | 尺寸 | 內容 |
|---|---|---|---|
| A | `pug-crew_map_visual_v1.png` | 1560×1072 | 小巴加場景的完整主視覺，不含 Logo |
| B | `pug-crew_map_pug_v1.png` | 1096×1568 真透明 | 只有小巴與岩台，姿勢與 A 相同，四邊留 4% |
| C | `pug-crew_map_scene_v1.png` | 1560×1072，下緣 20% 漸層到全透明 | 沒有小巴的場景 |

- A 的版位：小巴臉中心在寬 23%±4%、高 45%±5%，角色含手不超過寬 41%；寬 42%–96%、高 30%–92% 留給 Logo，只放暗色星空，不放亮星球或水晶；上方 20% 左右角有按鈕，不放重點。
- 另附一張檢查圖：A 疊上繁中 Logo，縮到 390 寬與 320 寬各一張。
- 位置：`01_memory_crash/crew/assets/source/pic/gui_v2/map-visual/`，附提示詞。

## 5. 必守
- 造型不改：深棕垂耳、粗眉、棕色大眼、透明圓頭罩、金色項圈、深藍連身衣、胸前金星、棕色腰帶、金色手套與靴子、掌心肉球。
- 圖上不可有文字、Logo、數字、浮水印、介面按鈕。
- 角色不可被切到，不可多一隻手或手指。
- 只交圖，不改程式，不覆蓋 `runtime` 檔案。

與 [AR-108 遊戲中心封面](2026-12-26_game-center_pug-captain.md) 是同一個角色，兩張要看得出是同一位畫師的作品；AR-108 是跳起來的動作，本單是站姿指揮，不要重複。

## 6. 交付紀錄（2026-12-26，A 代表樣）

- 位置：01_memory_crash/crew/assets/source/pic/gui_v2/map-visual/
- pug-crew_map_visual_v1.png：1560×1072，無字 RGB PNG。
- pug-crew_map_visual_v1_logo_390.png：390×268，正式繁中 Logo 210×158。
- pug-crew_map_visual_v1_logo_320.png：320×156，正式繁中 Logo 128×96。
- 目視估測小巴臉中心 x21%、y40%；含頭罩與伸手輪廓寬約39%。完整雙腳，左手叉腰，右手指向前方；右側深藍低對比區域與 Logo 無明顯重疊，水晶星球在上方，地平線在下方。320 寬靜態檢查延伸右側背景，不拉伸角色。
- 工具、參考與提示詞見同目錄 README.md。未使用 Tripo、未扣點、未改程式或 runtime。靜態疊圖不是實機驗收；待 A 認可，再做 B、C。