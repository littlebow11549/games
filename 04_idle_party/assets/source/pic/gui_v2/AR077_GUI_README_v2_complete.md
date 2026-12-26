# AR-077 星之旅途 GUI 全十二頁 V2 交件
2026-12-26 13:01，使用者指定先完成星之旅途 GUI 優化；角色模型 AR-101 延後。本批僅美術審稿，未改程式、未上線、未扣 Tripo 點數。

## 檔案與頁碼
- 01 登入：star-journey_gui_01_current.png，保留現況（遮蔽示意遊玩編號）。
- 02 戰鬥：原有 star-journey_gui_02_v6.png，不覆蓋或重交。
- 03 編隊：star-journey_gui_03_v2.png
- 04 招募：star-journey_gui_04_nav_v6.png，既有 04 V2、僅五導覽更新。
- 05 限定招募、06 商店、07 武裝、08 養成、09 圖鑑：03/05–09_v2。
- 10 驛站：star-journey_gui_10_nav_v6.png，既有10 V2、僅五導覽更新。
- 11 遠征／獨立副本、12 每日補給：11/12_v2。
- 全 12 頁依原順序；每頁 780×1688，總覽 star-journey_gui_board_v2.png 2720×2076。
- components/nav-v6/：從 V5 真透明原稿切出五個 192×192 PNG（羅盤、角色名冊、冒險書、星印券、商店），圖示不含文字；其餘正式 GUI 元件需總覽認可後再拆件。
- 原生八張圖在 ar077-native-v2/（d0c591f1bc7830722d5a535fa1e1d9273a54e9e8），保留原尺寸、不壓縮；原 03/08 935×1683、09 977×1610、其餘 853×1844，調整至統一審稿尺寸。未覆蓋 V1 或早期資產。

## 工具與提示詞
GPT ImageGen 以每個實際原參考截圖（docs/art-requests/gui-2026/refs/star-journey/03、05–09、11、12.webp）及先前 02 V6、04 V2、10 V2 作為參考，重新生圖而非僅程式換框：
"True tall 780:1688 mobile UI mockup; redesign ONLY GUI in established antique fantasy star atlas travel journal. Rich dark plum real leather, stitched edges, fine muted brass star-track engraving, purpose-specific cream parchment inner pages, warm golden dusk ambience. Preserve official character/card art and exact functionality, labels/values and order; no extra features. Mint primary, pale lavender secondary, deep purple quiet controls. Preserve irregular wedge five navigation buttons with approved new icons. Clean premium design, no gaudy over-gold ornamentation." 
03 full-width hero, original four team card portraits / party power 933 / 5 of 36; 05 limited RAINBOW / 0.7% / 200 guarantee & existing costs; 06 star coin exchange and two products / current price; 07 six meaningful equipment slot icons / auto-equip & bag; 08 full-width hero, next level values / three actions; 09 original rarity order and card images; 11 existing stag-boss artwork, free entry, sweep status and existing dungeon list; 12 daily supply bag, 20 coins, parchment diary decorative compass/luggage empty state. No new interactions.

## 官方資產保護與製作
以原始 780×1688 WebP 本地解碼並貼回原圖區域，不把生成的肖像當正式卡圖：03 主角、四隊員/卡冊可見卡圖；05 招募橫幅及目標縮圖；06 旅行袋及商品；07 隊員縮圖；08 主角大圖；09 RAINBOW/UR 可見卡面；11 首領橫幅；12 旅行袋。保留各頁新生圖 GUI，位置比例為視覺參考。部分原藝術裁切依版型適配，非逐像素一致；圖片內示意文字不是正式文案，以實際 DOM 規則為準。02 V6 未改；01 只遮識別碼；04/10 原代表樣除導航外不改。以原 V5 圖示母稿、原 V4 楔形座標、V6 按鈕風格，組合相應選中狀態；五入口與順序不改。 
## 下一步
12 頁整體視覺審閱通過後，再依 AR-077/091 完成 DS 更新與無字 GUI 元件、含狀態及九切規格。Claude 依原 DS、原官方素材接成可玩預覽，320px/390px/橫式響應、繁中英日、多語長字、按鈕互動、主圖與各數值校驗；不可把整頁設計圖當實機。現僅靜態目標圖與圖示；實機驗收及正式上線尚未做。 