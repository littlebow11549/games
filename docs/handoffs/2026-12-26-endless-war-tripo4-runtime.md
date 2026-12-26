# 無盡之戰｜EW-TRIPO-4 R1　四獸遊戲版

熊隊長已核准高模造型。本批只開評測，保留正式入口與前版。未啟用正式模型，未新增付費任務。原始 Studio 10 件共 700 點，本次本機處理追加 0 點。

[迷宮前後對照](../../03_endless_war/assets/review/ew-tripo4-r1/EW-maze.jpg) · [決戰前後對照](../../03_endless_war/assets/review/ew-tripo4-r1/EW-arena.jpg) · [雙機位六動作影片](../../game-library/records/ew-tripo4-r1-motion/asset.mp4) · [8 份 GLB](../../03_endless_war/assets/runtime/models/tripo4/) · [骨架與各動作數值](../../03_endless_war/tools/tripo4/checkrig/README.md)

## 怎麼看

比對左欄為前次 EW-FOUR 3D 評測，右欄為本次 Tripo。兩邊均在本機 Chromium 執行遊戲，以相同路線、HUD 與視窗尺寸拍攝。迷宮 390 × 844，決戰 846 × 390，裝置像素比 1.25。取樣時間各自獨立，姿勢、特效與背景可能有些微差異。4-2 迷宮確認已切成獸型。另以遠版跑過 3-2。未量測實體手機的載入耗時、幀率或記憶體。

無聲 MP4 使用同一批近景 GLB，24 fps，1280 × 720，共 964 幀。依序為待機、移動、攻擊、技能、受擊、死亡。00:00 小型巨獸與夔，00:10 狍鴞與帝江，00:20 與 00:30 轉至背側。各自取景，用來看蒙皮與配件。實際戰鬥由遊戲時鐘取樣，原有攻擊命中、過場及結算可縮短片段。遊戲相對尺寸依上方關卡截圖判讀。

## 角色與掛件

| 角色 | 骨數 | 近景三角面 | 遠景三角面 | 調整 |
|---|---:|---:|---:|---|
| 小型巨獸 | 23 | 18,836 | 8,100 | 岩甲、四指、雙側戰旗。紅晶提高飽和與光澤，仍為不透明材質 |
| 夔 | 21 | 19,300 | 8,476 | AR-052 與 AR-076 共用，單蹄、深色鬃毛、背部 V 形金邊及雙吊墜。雷槍只在戰鬥以效果呈現 |
| 狍鴞 | 36 | 19,632 | 8,470 | 加深明暗與紫紅材質分界。保留腋眼、雙角、四蹄、腰瓶和活動下顎 |
| 帝江 | 43 | 19,602 | 8,414 | 加厚身體，四翼、六足、無面無嘴。破碎時輪保留缺口，六鈴腰帶與浮晶獨立 |

每隻兩組精度。近景本體 2048 貼圖，遠景 1024，顏色、法線與金屬粗糙度內嵌。三隻有口部的模型以骨骼帶動真實網格，帝江無下顎。配件為獨立節點，原始檔案未覆蓋。[原始高模任務帳](../../03_endless_war/assets/source/model/beasts/ew-tripo4-highpoly-v1/README.md) · [核准造型](../../03_endless_war/assets/source/model/beasts/ew-tripo4-v1/) · [重建程式](../../03_endless_war/tools/tripo4/README.md)

## 評測與限制

由倉庫根目錄啟動本機 HTTP 伺服器，使用下列路徑。改成 beasts=tripo-far 看遠景或 beasts=3d 看前版。評測入口先讀入選定精度，開啟失敗則記錄警告並使用前版。一般遊戲不載入本批模型。未更動 UI、存檔、關卡尺寸、碰撞或傷害。

```text
/03_endless_war/?quickpass=1&terrain=atelier&beasts=tripo&show=skills&vista=boss&stage=1-1
/03_endless_war/?quickpass=1&terrain=atelier&beasts=tripo&show=skills&vista=boss&stage=4-2
/03_endless_war/?quickpass=1&terrain=atelier&beasts=tripo&show=arena&chapter=3-2
/03_endless_war/?quickpass=1&terrain=atelier&beasts=tripo&show=arena&chapter=4-2
/03_endless_war/?quickpass=1&terrain=atelier&beasts=tripo&show=arena&chapter=6-1
```

- 8 份 GLB 共檢查 3,856 個姿勢。Khronos 驗證 0 錯誤，34 個生成切線警告。各裝置的法線光照可能略異。最低點在夔死亡動作兩幀之間，Y 約 −0.000617 模型單位。所有關鍵幀均在容差內。
- 建議特別看小型巨獸擺臂時的肩部，以及狍鴞倒地時軀幹與四肢交界，少數短邊有局部拉伸。狍鴞口腔內壁開合時的高比值另列。影片有正側與背側，無法保證每個角度都無穿插。
- 四獸、新模型、預載、版本與評測入口 25 項測試全通過。整套 593 項，570 通過，23 失敗。與前版測試紀錄比對，失敗項目名稱相同，含音效、在地化、巨獸決戰規則及既有媒體測試。
- [影片驗證紀錄](../../03_endless_war/tools/tripo4/film/verification.txt) 對應原畫質母片。於 [master](../../03_endless_war/assets/review/ew-tripo4-r1/master/) 執行以下命令還原，網頁播放版另作壓縮。
```sh
sha256sum -c SHA256SUMS
cat demo.mp4.part00{1,2,3,4} > demo.mp4
echo '44d3dc9d93c9689fd9c9edcc61f55105cf3dd0dbf53afe9d4d640736a9752f31  demo.mp4' | sha256sum -c -
```

## 貼到新對話

先更新 littlebow11549/games 預設分支，查閱 AGENTS.md、game-library/README.md、GUIDE.md、E14 與本單。四獸造型已核准，遊戲版 R1 僅在評測。請依熊隊長看過比對與影片後的意見處理，不重生、不追加點數、不覆蓋原檔，正式套用需另獲確認。延續 LIB-01 與 QA52。
