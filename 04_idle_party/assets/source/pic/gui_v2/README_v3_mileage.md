# AR-077｜02戰鬥 V3 行進里程 HUD 局部設計

使用者僅指定 02 戰鬥頁里程欄。新檔 `star-journey_gui_02_v3.png`（780×1688），不覆蓋 V2、04 或 10，也不修改程式。目標目錄 `04_idle_party/assets/source/pic/gui_v2/`。只修改原稿 x=0–779、y=1082–1201 的120px高橫帶（390px顯示為60px），不抬高區塊、不遮腳點、隊員卡或場景。

## 材質與製作
原生 OpenAI ImageGen 一次（無外部付費服務、無Tripo），產出 2172×724 無字圖 `exec-4f73e551-df3d-4151-9319-141b79ddc350.png`。引用 V2 里程帶截圖與 04 招募／10 驛站 V2 為旅行手冊母材質。使用生成圖的真皮革、金箔角、縫線、星徽、狹長星軌及深紫金屬雙框安靜鍵。裁出中央原生面板與其局部，再用 Pillow 把原文案及數字精確貼回，維持原熱區，非重新生成戰鬥場景。輸出仍為完整單頁原稿與單獨前後對照圖。

原生完整提示詞：
> Create one exquisitely crafted narrow horizontal in-game travel-journal battle HUD surface, NOT an entire screen. Exact design geometry from first screenshot, intended to occupy a 780x118 pixel viewport strip (aspect 6.61:1). Generate a high resolution landscape canvas showing ONLY the narrow complete HUD panel across almost the entire width, centered vertically, with solid unobtrusive dark background above and below so it can be cropped. Panel itself is exactly 6.61:1, flat front orthographic. Use matching material from reference 2 and 3: rich midnight deep aubergine leather, bevel and tiny gold foil astronomic trails, hand stitched margin, layered shadow, restrained brass-gold detail. In upper-left region a calm flat purple area for progress mileage numeric text, in second row an elegant integrated slim recessed star-track progress bar beneath it, long enough for a tiny gold star and dark unfilled rail. In center-right zone thin elegant small gold folio reward medallion, and room beside it for two lines of exact Chinese labels later. At far right one dark purple DS-01 pill button with subtle metallic double rim, 24% panel width and 75% panel height; keep its face blank to overlay '暫停' manually. Reserve bottom slim 24% of panel for the one-line explanatory small text. No words, no numbers, no letters, no image-based text, no weird symbols; no extra icons, no overlarge decorations or new actions. Truly refined tactile game UI craftsmanship, cohesive simple one-piece HUD, legible calm surfaces, low-profile integrated arrangement. No top-level title, no separate objects.

## 自檢
- 23 m、下個小關 29 m、首通獎勵、里程碑才給里程券、首通 200 m 解鎖自動；現可選留招或手動、暫停皆仍在原區塊。只增加視覺層次，不改功能或數值。最小文字 12 CSS px（24 原稿字級），里程數字18 CSS、暫停16 CSS，暫停示意熱區 97×44 CSS（194×88 原稿）。
- 比較原 V2 與 V3 PNG 全像素，區域外 1,223,040 像素中有 **0** 個 RGB 像素變動；場景、隊員卡、底五鍵原圖、其他所有資訊原樣。區域內變動 92,438 像素。
- 原圖、局部比較圖、390×844 靜態視覺確認；非遊戲運行、物理手機、互動或正式上線驗證。見 `qa_v3.json`。
- 下一步等待使用者認可，不開始後續頁／其他需求或元件。
