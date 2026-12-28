# AR-075 第三批：室內辦公場景與董事長室（7 關 × 2 鏡頭）

全數以既有實際遊戲底圖進行 ImageGen 編修，不新增物件、不更換動線、角色姿勢、鏡頭或玩法。每張保留 ImageGen 原生母檔與最終 941×1672 RGB PNG。母檔原尺寸 940×1672 或 940×1673，僅複製右末列 1px；若多一列高則去掉最末行，不拉伸。0 點。

## 來源與提示詞

底圖：`docs/art-requests/refs/brave-guy-atmosphere/plate_<關卡>_<entry|boss>.webp`，分支 `claude/fervent-ride-4h0vjm`；原底圖及母檔 SHA 記錄在 qa/manifest.json。

共通提示詞（每張同樣使用）：
> Edit the uploaded ACTUAL screenshot as a strict image-to-image ENVIRONMENT RELIGHT/texture paintover, premium polished stylized 3D handpainted JRPG material finish (not anime illustration, not new scene). SAME exact portrait crop, camera, perspective, vanishing point, ceiling grid, every existing object and its silhouette, original floor markings/rings/paths, arena outlines, stairs, distances, wall/window placements. Lock original orange-haired white-shirt avatar at exact same screen pixel position, height, feet, orientation and shadow placement; do not redesign him. Do not invent any furniture or change walkable routes. No HUD/text, no crop, no zoom, no combat or hazards. Maintain visual clarity of original floor. Only enrich surface textures, lighting and atmospheric subtlety. Keep original scene shot essentially identical, physically grounded lighting rather than cinematic excessive effects.

各關追加提示詞（進場及魔王各一張、各自使用原底圖）：

- **3-1 一樓大廳與打卡機**: Make this existing lobby feel like a premium hand-painted JRPG: diagonal restrained pale-gold dawn beam from the EXISTING high rear windows onto the existing timeclock, subtle polish and worn footpaths on existing stone, deep blue shadows, softly glowing dust. Do not add windows or raise ceiling.
- **3-2 開放式辦公室與茶水間**: Dusk office: subtle long horizontal blind shadows from existing rear windows, warm amber kitchenette pools, restrained sunset pink-orange and cool slate blue shades, chair scuff and faint paper/cup marks at periphery. Avoid the monochrome pink cast, preserve existing pink pathway.
- **3-3 會議室**: Dim conference room: cold white projector beam and restrained dust around existing far display/table, deep blue ambient shadows, small amber side light; carpet compression and scattered documents peripheral only. No new objects or rearrangement.
- **3-4 客服部與匿名留言板**: Cyan screen lights at EXISTING rear message-board and stations, a few muted ceiling lights, magenta sticky notes sparingly; subdued green-gray and blue material tones, cable detail and subtle sticky-residue and papers near periphery, center floor quiet.
- **3-5 頂樓老闆辦公室**: Golden sunset directly behind existing boss desk, long shadows from existing bookcases, muted emerald and burgundy shadows, realistic subtle wax sheen on existing floor planks, rug-edge detail and faint dust. Not overall bright orange/red; no additional objects.
- **3-7 跨部門與甩鍋會議**: Existing frosted glass office partitions with opposite cool blue white and warm yellow light colors; quieter blue central corridor. Gentle surface glass reflections, fine chair wheel scratches, tape residues and scattered documents only at edges.
- **4-1 董事長室**: Dark atmospheric final boss throne room, existing emerald cracks softly glow and converge toward existing throne, faint pale violet throne rim/backlight, deep blue black space, restrained crystalline microdetails, a few floating stone fragments at far periphery, muted glassy floor reflections. Preserve all existing green floor rings and emblem exactly.

Each prompt ends with: Return one full-frame portrait image only.

## 檢查與限制

- 14 張 941×1672 真實 RGB PNG，無新增 HUD 或文字、無縮放。
- 14 對原底圖與生成目標畫面並排目視比對；構圖、路徑/圓域、角色與主要物件一致，細節材質、影子、局部亮暗與顯示圖表可能有 AI 細微變動。不可把概念圖當作背景替換原遊戲模型、碰撞或走道。
- 3-1 主光為遠端打卡機；3-2 茶水間處暖色；3-3 投影焦點；3-4 留言板；3-5 老闆桌後夕陽；3-7 玻璃區冷暖交界；4-1 王座綠光與淡紫光。
- 目標畫面是材質、光線與環境氣氛指引，**尚非實機驗收**。正式遊戲需以真實 3D 材質、貼花、原始光源做同鏡頭實機比較，不能直接將概念圖當作背景。
- 未改程式、關卡、正式檔；由主負責人合併提交。
