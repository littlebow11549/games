# AR-058｜無盡之戰・技能圖示

以玩家提供的 RPG 圖示方向重繪原創動作插畫。深底、集中高光、角色元素色、清楚輪廓，原金框和按鈕位置保留。不得挪用參考圖、文字、邊框、其他角色或舊圖改色。使用 game-art 及 create-game-assets 盤點與收件。

交付兩張正方形 4 × 4 母稿至 03_endless_war/assets/source/pic/icons/，以 endless_war_heroes_v6.png 及 endless_war_bonds_v6.png 命名。遊戲使用 assets/runtime/icons/ 下同名 WebP 圖集，每格至少 128 px。檢查 54 px 及實際觸控鈕，冷卻和鎖定可讀。

- 第一張按衛焰、沈霆、白芷、月璃逐排，欄位為普攻、主技、閃避派生、共鳴。
- 第二張前兩排為海瀾、石破，同樣四欄。第三排雷火同心、雷狐淨天、焰狐並肩、晝焰鎮魂。末排潮岩共陣、神炎畢方、閃避、切換。
- 只在 artReview=1 啟用。未開放的角色招式保留原畫格，禁止更動操作或戰鬥規則。

## 交付紀錄　2026-12-14

兩張全新原創圖集使用 OpenAI ImageGen 依技能表與玩家的風格參考生成，無文字、無語系綁定。劇情、影片及原圖示皆保留。原畫位於上述母稿目錄，兩張均為 1254 × 1254 PNG。主畫面使用自繪的青銅雙層框 `skill_rim_v6.svg`。原稿逐張在對話中展示，另附白芷與月璃遊戲截圖，待玩家驗收。

執行檔保留完整解析度。受 2 MiB 單圖限制，每張在第 627 列分上下兩片。遊戲以同一檔名前綴加 `-0.webp` 和 `-1.webp` 載入，每片 1254 × 627，各 4 欄 2 列，無損編碼。依上下順序還原後，兩張與原稿的 ImageMagick AE 差異皆為 0。格位見 js/ui/hud.js 的 rows。重製時沿用相同列序，更新版號並複核 32 格與各語系按鍵。

### 雜湊紀錄

```
3ad78833bfd4cc6fa3f6e652ddbf365682cbfc59174a3062a1ab0ab1c9e41590  assets/source/pic/icons/endless_war_bonds_v6.png
d901d0ae696001a16d1c931245a277433fd24581fcf2ea1010ba309fc316c83c  assets/source/pic/icons/endless_war_heroes_v6.png
bfc3bce41ee14d820b6c141d10be9a52e1b72dcd7764ce3f8498948d8fc30f5d  assets/runtime/icons/endless_war_bonds_v6-0.webp
25a8a48e91f54e7fff1a2377020a38f678b639b632641c2e7b39b5226af52abc  assets/runtime/icons/endless_war_bonds_v6-1.webp
e6601d8babb6d97fe5b295a476b850531d13cd2a7a596c379124741231561ea6  assets/runtime/icons/endless_war_heroes_v6-0.webp
4b7ad09dae7a8ea6f08d37be8d9fe344d398e785e361a43b574436d7f11bdf2c  assets/runtime/icons/endless_war_heroes_v6-1.webp
2f4f8f03c2737876d578661b70a2c08afcb861be7bb956a9fe11cf35a97e95ff  assets/runtime/icons/skill_rim_v6.svg
```
