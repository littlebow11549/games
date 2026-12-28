# AR-072 第三批：室內其餘關卡（26 張）

本批依 `spec/AR072.md` 逐張清單做 T02、T03、T04、T05、T06、T09、T12、T14、T18–T21、T27–T29、T38、T47–T51、T54、T58、T76、T78、T79。原檔應放 `02_brave_guy/assets/source/pic/eye-view/`。本包僅素材與 QA；0 Tripo/付費點數，未改程式、遊戲正式檔或關卡。

## 工具、提示詞
ImageGen 原創遊戲貼圖。共同提示詞：premium handpainted animated RPG office, flat orthographic albedo, texture fills the entire canvas, large-medium-small hierarchy, soft rounded edges, painterly wear, no camera perspective, room furniture or directional light, no cast shadows, no readable text/numbers/logos/watermarks. Floors: restrained contrast so combat warning markers remain clear. Neutral trim/ceiling/general materials: 70–82% brightness, near-zero saturation. Tailored detail prompts:
- T02 #6d7fb4 dark blue-grey painted timber wall, inset bevel squares, tiny screws, edge wear.
- T03 #e3d5bf cream limestone wall, large blocks, few veins, shallow bevels, thin gold line.
- T04 #e6c9cc pink-grey hand-troweled plaster, smooth patches, shallow horizontal upper moulding.
- T05 #5f7fc8 vertical blue acoustic fabric panels, fine pores and shallow grooves.
- T06 #4f9a98 teal padded acoustic panels, straight seams, stitches, pinholes, tape residue, no upholstery tufting.
- T09 #a9cfdc pale blue painted metal and frosted glass band, fine seams.
- T12 modern office window skyline, contemporary office/apartment buildings, blue hour indigo-violet sky, muted pink-lilac narrow horizon, sparse warm rectangles, no moon.
- T14 modern office window skyline, deep midnight indigo, pale full moon upper left, sparse warm/cool lit rectangular windows.
- T18 square atmospheric handpainted mountain landscape in a gold frame.
- T19 white dry-erase board, bar graph and line chart, magnetic dots, erased traces, no axis letters/numbers.
- T20 whiteboard, blank flowchart rectangles/arrows, pie chart, sticky notes, no text.
- T21 corkboard, pastel sticky notes, curled corners, thumbtacks, abstract scribbles only.
- T27 gray painted wood/metal pilaster with plinth, shaft and capital.
- T28/T29 combined landscape mother: top painted wood/metal wainscot with straight raised panels, lower gray painted wood/metal cornice with layered relief; each band horizontally repeatable.
- T38 square square mineral fiber suspended ceiling grid rails, wash marks, low contrast vent.
- T47 dark navy short pile office carpet squares, alternating weave orientations, no tufting.
- T48 polished pale cream stone broad floor tiles with restrained veins.
- T49 quiet pale pink-gray terrazzo and subtle cream/gray/pink chips.
- T50 muted slate blue meeting room carpet, fine weave.
- T51 muted teal carpet tile and minor wear.
- T54 cool gray epoxy, slight trowel microvariation and shallow scratches.
- T58 neutral pale-gray threshold carpet with restrained diamond weave.
- T76 neutral pale-gray hand-troweled plaster, broad patches and small grains.
- T78 frosted glass, pale cool gray-blue, subtle diffuse diagonal reflection.
- T79 front-facing abstract screen content, cool-blue and teal windows, graph blocks, no readable labels or monitor bezel.

## 後製
Pillow/NumPy：原生圖保持 `native/`；只下採樣到規格，T27 依狹柱 UV 比例壓縮寬度保留整體造型，T28/T29 按實際圖中分界切開、各別下採樣。中性圖去飽和/少量提亮，地面對比收斂 22%。必要拼接材質在邊界局部對向餘弦融合，對接像素完全一致；水平可接的圖以 2×2 預覽呈現（上下可見但不要求無縫）。原始母圖、尺寸、SHA256、色值、接邊數值見 `manifest.json`。輸出全部 RGB、sRGB ICC、無 alpha。

## QA / 已知限制
- `qa/overview.jpg` 為完整審稿圖；各 `*_tiled.png` 為可接材質 2×2 1024px 內預覽。
- 這是素材級 QA，尚未在真實場景或手機驗證。仍需用同鏡頭與 390×844 畫面檢查材質 UV、燈光及戰鬥預警對比。反光為適度固有材質，不是遊戲定向燈光；遊戲另控制燈光。
- 3-6 四面無窗，不應使用 T12；其餘亮度以遊戲燈光調整。

- T12、T14 先前的童話建物草稿已改為現代辦公大樓都市；採用版本見 manifest，未採用母稿保留在 native 目錄作歷史紀錄。
