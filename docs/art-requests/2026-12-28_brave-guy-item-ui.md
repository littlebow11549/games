# AR-116 勇氣超人：道具介面 6 張

2026-12-28 使用者反映：角色道具不清楚怎麼用，道具介面也模糊。操作說明已由程式做好並上線，這張單把裡面的臨時圖形換成正式美術。

- 看現況：`02_brave_guy/?dev=all`
- 實機圖：[`docs/handoffs/brave-items/item-guide.jpg`](../handoffs/brave-items/item-guide.jpg)
- 對齊對象：AR-078 戰鬥按鍵（黑墨粗框、切角八邊、漫畫網點、斜角閃電）。道具用**青綠色 `#35E0CD`**，和綠色戰鬥鍵分開。紅色與橘色留給敵人攻擊預警，不使用。

| 編號 | 檔名 | 尺寸 | 內容 |
|---|---|---|---|
| I01 | `brave_guy_gui_item_button_ready_v1.png` | 384×384 | 手上有道具：青綠亮框、深青底。中央留空放道具圖，底部留 384×90 放用途字。 |
| I02 | `brave_guy_gui_item_button_pressed_v1.png` | 384×384 | 按下：同外形，框內縮、底色變亮。 |
| I03 | `brave_guy_gui_item_button_empty_v1.png` | 384×384 | 沒道具：同外形，灰青色，明顯不可用。 |
| I04 | `brave_guy_gui_item_glyph_empty_v1.png` | 192×192 | 空的圖示：灰青立體漫畫道具袋、粗黑描邊與扣環，縮到 34 px 仍看得懂。不使用禮物盒或鎖頭。 |
| I05 | `brave_guy_gui_item_card_v1.png` | 640×480 | 說明卡底框：深青底、青綠細框、黑墨外框。四角可九宮格拉伸，角區 64 px，中間不要花紋。不含指向箭頭。 |
| I06 | `brave_guy_gui_item_drop_tag_v1.png` | 384×192 | 地上道具的名牌：平行四邊形加向下箭頭，中央留空放字。 |

規則
- 真透明 PNG，四邊至少留 12 px 透明。I01～I03 同畫布、同外形、同位置。
- 圖裡不要有任何文字；中英日文字由程式放。
- 五種道具本身的圖不用畫，按鍵直接用遊戲裡的 3D 模型拍照。
- 附一張 390×844 的示意：有道具、沒道具、說明卡打開，日景與夜景各一。
- 0 點，不需生成 3D。原稿放 `02_brave_guy/assets/source/pic/gui_v2/components/ar116-item/`，不改正式檔、不動玩法。

## 2026-12-28 I05 已交
I05 640×480，14px 真透明邊、64px 九宮格、無字無指向箭頭，由對話框 V7 同批完成。PNG 在指定 ar116-item 目錄，[QA 與日夜示意](../../02_brave_guy/assets/source/pic/gui_v2/records/ar116-item/)；I01–I04、I06 五張仍待製作。

## I01–I04、I06 補齊（2026-12-28）
6/6 原稿完整，0 點；I05 已正式，其餘五張待接預覽。三態同 alpha、透明邊、尺寸與 SHA 均驗，附總覽、日夜 390×844、SVG。[完整交接](../handoffs/2026-12-28-brave-ar116-item-art.md)。

## 2026-12-28 使用者修正
I04 改為 `brave_guy_gui_item_glyph_empty_v2.png`，192×192 真透明，灰青道具袋圖示。原 V1 保留。三態按鍵、道具卡框、地上掉落名牌及其餘玩法不變。

## 2026-12-28 V3 美術一致性修訂
I04 V3 改為與 AR-078 漫畫控制鍵一致的立體灰青道具袋，192×192 真透明，原 V1/V2 保留。[新稿與34px QA](../handoffs/brave-danger-v3/item-glyph/README.md)。
