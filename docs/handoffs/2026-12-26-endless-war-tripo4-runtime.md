# 無盡之戰｜EW-TRIPO-4 R1　四獸遊戲版

2026-12-27　EW-TRIPO-4R.1。熊隊長指示「直接上正式」。[一般入口](https://littlebow11549.github.io/games/03_endless_war/?v=20261227t4live) 使用 R1 近景，無需評測參數。[舊版回退](https://littlebow11549.github.io/games/03_endless_war/?beasts=old) 停用新模型。前一輪程式造型及遠景仍可用評測網址查看。原始 Studio 10 件共 700 點，本次本機處理追加 0 點。

[迷宮前後對照](../../03_endless_war/assets/review/ew-tripo4-r1/EW-maze.jpg) · [決戰前後對照](../../03_endless_war/assets/review/ew-tripo4-r1/EW-arena.jpg) · [雙機位六動作影片](../../game-library/records/ew-tripo4-r1-motion/asset.mp4) · [8 份 GLB](../../03_endless_war/assets/runtime/models/tripo4/) · [骨架與各動作數值](../../03_endless_war/tools/tripo4/checkrig/README.md)

## 正式版本 20261227t4live

2026-12-27　[正式提交 70f3d93](https://github.com/littlebow11549/games/commit/70f3d93c19830f2f78a18b3b5224f55b2c2b2d25) 包含 [273a314](https://github.com/littlebow11549/games/commit/273a314ef3a2a0c04847a2a14fbc0d9b500918ae) 四獸預設和入口快取更新。[Pages 部署 52121390737](https://github.com/littlebow11549/games/actions/runs/52121390737) 成功。正式站回讀入口、版本、七個模組、資源清單及四份近景 GLB，14 份 SHA-256 均與本機版本一致。正式網址含 lang=zh-Hant 時也讀取正確版本。

- 以 e9aa034 的 AR-107 V2 為基準，保留場景、GUI 開關、橫直式尺寸、戰鬥與存檔。補齊既有 59 份 AR-079 預覽資產的清單雜湊，一般入口不預載這批預覽圖。選定精度的四獸由預載器先下載，按關卡優先排序，讀關時只解碼該關所需模型，失敗使用 EW-FOUR 後備。
- 本機 Chromium 無參數啟動，透過遊戲模組測試掛載五個位置與決戰動作。正式模式只收近景，回退模式沒有四獸 GLB 請求。[入口結果](../../03_endless_war/assets/records/ew-tripo4-release/entry.jsonl) · [五處出場畫面](../../03_endless_war/assets/records/ew-tripo4-release/)。拍攝使用評測捷徑跳關，未指定 beasts。無實體手機效能測量。
- 27 項目標測試通過，包含入口快取版本一致性。全套 595 項中 572 通過，23 個失敗名稱和前輪相同。模型沿用 bcf57b0，舊有蒙皮及切線限制見下。未重生或扣點。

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

由倉庫根目錄啟動本機 HTTP 伺服器，使用下列路徑。改成 beasts=tripo-far 看遠景或 beasts=3d 看前版。正式與評測入口共用同一套模型載入流程。未更動 UI、存檔、關卡尺寸、碰撞或傷害。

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

先更新 littlebow11549/games 預設分支，查閱 AGENTS.md、game-library/README.md、GUIDE.md、E14 與本單。四獸 R1 已核准作為正式預設。勿重生、追加點數或覆蓋原檔。後續依實際裝置回報處理，保留 beasts=old 回退。延續 LIB-01 與 QA52。
