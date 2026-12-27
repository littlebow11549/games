# AR-110 第 4 項／AR-101 陶阿圓建模設定圖 v1

- 基準分支 claude/fervent-ride-4h0vjm，開工基準 b01f0caaf99a441e6febf330c96caf7c10458023。④ 美術 Kevin／GPT，Claude 後續接入，使用者定案。
- [無字四視圖 2172×724](../art-requests/refs/ar101-star-heroes/pot_turnaround_v1.png)、[鍋三視圖 1774×887](../art-requests/refs/ar101-star-heroes/pot_pan_v1.png)、[原畫比對總覽](../art-requests/refs/ar101-star-heroes/AR101_review_board_v1.png)、[尺寸與自檢](../art-requests/refs/ar101-star-heroes/AR101_QA_v1.json)、[README／來源與已知限制](../art-requests/refs/ar101-star-heroes/README.md)。[完整提示詞、原生過程稿與設計調用](../../04_idle_party/assets/source/3d/heroes/pot/reference-v1/)。兩張指定圖稿和最終原生 PNG 完全一致，沒有裁切或縮放。
- 角色輪廓高差 ≤3px，腳底差 ≤1px，可觀測視角 2.66–2.68 頭身；鍋輪廓高差 ≤5px、柄底共線，正背同一修補位置鏡射。人工比對黑髮白髮束、赤陶圍裙與腰帶、白袖、紅巾、短靴、大鍋的銅片；仍是靜態生圖，美術比例與手掌／腰具細節不代表實際 3D 精度。
- 未生成模型、未扣點、未改程式、玩法／現役素材；未部署。不宣稱玩家或物理手機驗收。等待使用者認可後才做另外三人六張設定圖；模型扣點全等新核准。直接續 AR-110 第 5 項，只估價、不生成。

## 貼到新對話

先 fetch 並合併 littlebow11549/games 分支 claude/fervent-ride-4h0vjm（不可 force push），查 AR-110 §2.4/3、AR-101、AR-070 B v2、E14。陶阿圓兩張建模參考已交在 docs/art-requests/refs/ar101-star-heroes/；看 README 和 QA。使用者明確認可前不得做其他三人或生成模型。角色原畫不改；四視圖不得當真正同一 mesh 的證據；鍋為獨立部件，其銅修補正背鏡像對照。後續核准點數後，才依 AR-101 做 1.2m 身高、腳底中心原點、臉 +Z、含武器 12000 面內／色彩1024、法線粗糙度512、runtime 900 KB，先360°真實轉台；造型認可再骨架與 idle、atk，確認後做七段完整動作。不要改玩法、正式檔或直接發佈。
