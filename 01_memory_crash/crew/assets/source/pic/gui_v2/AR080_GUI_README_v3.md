# AR-080 V3｜十二關各自設計、水晶道具補件
2026-12-26。依熊隊長指出「中間的每一關都要設計過」「該補上的道具設計就要補上」重作。
- 地圖 01：12 座不同外形的立體水晶星地標，路線 1–12、每關三星、三玩法辨識色不變。1 時間門、2 觸控晶石台、3 雙向橋、4 星空觀測站、5 水晶反應爐、6 雙柱大門、7 記憶水晶殿、8 飛船停機坪、9 粉晶傳送門、10 記憶塔、11 水晶信標、12 終點晶門。
- 道具：水晶星寶箱（暖金、深靛、青色晶石鎖）及危險水晶（紅色多面晶體、清楚白 X）。兩張 1024×1024 PNG 具真透明 Alpha；原生 1254×1254 母圖留 ar080-native-v3/。
- 全套六頁 780×1688；01_gui V3、02/03/04/05/06 prop V3，寶箱在兩種棋盤各四格與 HUD 同步更新，危險水晶各兩格。僅視覺代表樣，原遊戲座標、棋盤資料、操作、正式角色及官方 Logo 不可變更。props review 有 40px、72px 對照；實機尚未套用及測試。
- 工具：GPT ImageGen，輸入 V2 退回截圖；地圖提示詞：premium space-crystal diorama, twelve distinct individually sculpted landmarks, coherent logical serpentine 1/2/3–6/5/4–7/8/9–12/11/10 path, preserve 3 stars each, purple/blue/pink mode glyph, squat pug, original logo. Treasure prompt: closed compact navy gold crystal chest, cyan inset lock, unmistakable at 40px, transparent. Hazard prompt: red faceted fantasy hazard crystal, ivory X, no realistic mechanism, transparent. GDI+ 調整到指定尺寸並在前次審稿圖原有道具格合成。生圖的角色/Logo 僅供參考，不能當正式資產。
- V2、原圖皆保留、不修改程式、不覆蓋正式檔。十二關獨立透明圖尚未拆件，使用者確認方向後依 AR-080 第2步製作。新背景沿用 V2 獨立無字母圖，其他章背景仍待後續。
- 原生素材 commit 2d47f0297afb4775b57759779d2adddda9d4a73e。