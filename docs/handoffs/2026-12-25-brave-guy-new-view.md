# 勇氣超人 1-1 新視角樣本：未完成進度（2026-12-25）

**狀態：約三成，還不能玩。** 遊戲沒有引用這些檔案，一般入口不受影響。`?view=new` 尚未接上。

## 目標
使用者指示：場景重做，參考喵來神掌的第三人稱視角，遊戲性保持原來，特效重新設計。1-1 先做樣本，用 `?view=new` 開啟、新舊並排給使用者看；通過才改成預設，舊視角先留在設定，之後再做其餘 13 關。

## 已完成
| 內容 | 位置 |
|---|---|
| Blender 程式建模與烘焙：鐘塔、校舍、溫室、校園小物（校門、佈告欄、鐘、路燈、置物櫃、圍牆等） | `02_brave_guy/assets/source/3d/campus-view/*.py`，GLB 與貼圖在 `out/` |
| 植物貼片、地面貼圖、遠景天際線 | 同上 `out/`，天際線在 `assets/runtime/stage-art/campus-view/horizon.webp` |
| 共用材質：手繪感光照、霧、遮擋主角時透明 | `02_brave_guy/js/new-view/campus-material.js` |
| 場景擺放（沿用原關卡的可走範圍、房間與遭遇） | `02_brave_guy/js/new-view/campus-stage.js`，出口 `prepareCampusView` |

## 還沒做
1. 把 `out/` 的 GLB 與貼圖壓縮後放進 `assets/runtime/stage-art/campus-view/`，檔名對照 `campus-stage.js` 的載入清單。
2. 第三人稱跟隨鏡頭、避開建築、鏡頭與搖桿方向一致。原本的碰撞、攻擊距離與數值不改。
3. `?view=new` 入口；特效重做（攻擊、命中、預警）。
4. 單元測試、draw call 與三角形、390×844／844×390／1440×900 截圖、整關流程；新舊並排短片。
5. `campus-stage.js` 只做過語法檢查，沒有實際執行過。

`js/stage-art/campus-route-layout.js` 多了兩個 `export`，沒有改數值。
