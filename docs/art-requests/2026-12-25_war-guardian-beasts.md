# AR-076 無盡之戰：守護獸 3D 模型 5 隻（共鳴技變身用）

- 狀態：**夔設定圖通過；九尾狐、文鰩、旋龜由 [AR-114](2026-12-28_endless-war_guardian-models.md) 完成，同日換正式版（`20261228n`）**，夔與燭龍沿用現有輕量模型，使用者認可後已換正式版（2026-12-28，版本 `20261228j`，[對照圖](../handoffs/guardian-preview/compare.jpg)）；`?guardian=old` 退回原畫附身
- 編號：原為 AR-074，因與「全角色動作與技能特效」總單撞號，改為 AR-076
- 製作：Kevin。收檔與套進遊戲：Claude
- 付費：不使用使用者的 Tripo 點數。需要任何付費服務時先停，由使用者決定
- 交付資料夾：`03_endless_war/assets/source/3d/guardian/<獸名>/`（遊戲用的壓縮檔由 Claude 產生，請不要直接放進 `runtime`）
- 交付分支：`claude/fervent-ride-4h0vjm`，推之前先合併最新版，不要強制推送

## 1. 目的
放共鳴技後，角色會變身成自己的山海守護獸 8 秒：每隻的普攻與技能依角色定位不同（見清單）。衛焰的畢方已經用現有模型 `model08.glb` 完成。其他五人目前以守護靈原畫附身，需要這五隻的正式模型。

## 2. 清單

| 編號 | 角色 | 守護獸 | 檔名 | 造型依據（`03_endless_war/assets/source/pic/sheet/`） | 必須認得出的特徵 | 普攻 `wave`／`heavy` | 技能 `sweep` |
|---|---|---|---|---|---|---|---|
| B1 | 沈霆 | 夔 | `guardian_kui.glb` | `endless_war_spirit02_shenting.png`、`endless_war_sheet13_kui_v2.png` | 雙彎角、一足、紫雷鬃毛 | 仰頭引雷，雷由獸角放出 | 抬起單足重踏地面 |
| B2 | 白芷 | 九尾狐 | `guardian_jiuwei.glb` | `endless_war_spirit03_baizhi.png` | 九條尾巴分得開、額頭紋、白毛青光 | 尾巴往前甩出狐火 | 九尾全部展開，低頭守護 |
| B3 | 月璃 | 燭龍 | `guardian_zhulong.glb` | `endless_war_spirit04_yueli_v2.png`、`endless_war_sheet15_zhulong_v2.png` | 紅鱗長蛇身盤起、人面、日月 | 張口吐日光束 | 閉眼、盤身，最後睜眼 |
| B4 | 海瀾 | 文鰩 | `guardian_wenyao.glb` | `endless_war_spirit05_hailan.png` | 大片翼狀胸鰭、尖吻、藍鱗，騰空姿勢 | 振翅揮出水波 | 雙翼往前拍，推出海嘯 |
| B5 | 石破 | 旋龜 | `guardian_xuangui.glb` | `endless_war_spirit06_shipo.png` | 鳥喙龜首、六角龜甲金色裂紋 | 前足交替踏地 | 縮入甲中再重重落地 |

檔名與路徑範例：`03_endless_war/assets/source/3d/guardian/kui/guardian_kui.glb`。可對照的現有成品：畢方 `03_endless_war/assets/runtime/models/model08.glb`。

## 3. 規格
- GLB，已綁骨架，單一 mesh，三角面 6,000 到 12,000，貼圖 1024 一張，檔案 2 MB 以內。
- 正面朝 +Z，腳底在 Y = 0，靜止姿勢置中。
- 動作五段，名稱固定：`idle`（循環 2 秒）、`run`（循環 0.7 秒）、`wave`（輕攻擊 0.4 秒）、`heavy`（重攻擊 0.6 秒）、`sweep`（技能 0.8 秒）。後三段的內容照清單，每隻不同。
- 動作原地進行，不要根位移。張口時嘴要朝正前方。
- 鏡頭是上方約 55 度俯視，場上高度約 4 公尺。**背面與頭頂要好看**，輪廓在手機 390 寬要認得出來。
- 不要把火焰、閃電、水花或光暈做進模型，特效由程式疊加。

## 4. 交付與檢查
- 附可編輯原稿（例如 `.blend`）與 `README.md`：用什麼工具做、已知問題。
- 每隻附正、側、背、俯視四張截圖，以及五段動作的預覽影片。
- **先交 B1**，套進遊戲給使用者看過，再做其餘四隻。
- Claude 收檔檢查：面數、朝向、腳底高度、動作名稱與長度、手機畫面辨識度、嘴部位置與光波是否對齊。


## B1 交付前參考盤點（2026-12-25）
查 latest Games 分支、AR-052/AR-039/AR-043 歷史資料、資產庫及既有 `model08.glb`，無夔符合規格的 3D 原模；原角色設定缺背面、左右完整正交圖且含雷電。使用一張原生 imagegen 依鎖定造型補無特效四視圖：雙彎角、紫銀鬃毛、單足、金屬蹄、靛紫布甲，保持同基線；背面為推定，尾巴前後投影仍需校正，先等造型認可，沒有假稱正式模型。`docs/art-requests/refs/guardian/kui/endless_war_guardian_kui_turnaround_v1.png`、提示詞、來源盤點、README 共四檔，提交 `0b221c38d23e52a9bffcb2b9500f5562731796b4` 遠端4檔核對。可考慮 APHASEN 本機 GPU 開源生模方案需評估商用許可、顯存和品質；目前無 Tripo 點數核准，未執行付費或模型生成。其餘四隻不開工直到 B1 實際接入確認。

**避免重複計費：** AR-052 `beast03` 夔（首領，20k 面/2048）與本單守護獸 B1（6–12k/1024）採同一已認可母模，分別減面、動作與用途；AR-052 `beast05` 燭龍同理。不同動作庫及 runtime 路徑，不為同一造型二次生模。


## AR-114 最新三款交付（2026-12-28）
九尾狐、文鰩、旋龜遊戲候選及各五段動作已交件；夔與燭龍已正式沿用。候選待 Claude 接入預覽。詳 [交接](../handoffs/2026-12-28-ar114-runtime-v1.md)。
