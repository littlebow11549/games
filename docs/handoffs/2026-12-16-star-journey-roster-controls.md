# 《星之旅途》19e／15b｜調整編隊清理

- 來源：2026-12-16 11:27 玩家兩張手機實拍，移除「調整編隊」左上 × 與角色看板右下「看大圖」。不移除標題、角色插畫、隊員詳情、底部導覽或其他面板共用控制。
- 總監範圍核對與承辦：介面部 `game-ui`，部門工作線 roster-controls，kevin 中央代辦。已查 game-workflow、H5 Game Production；僅調整現有 DOM 可見性，不製作新素材。
- 基準 `929c5b6`；候選分支 `dot/g04-roster-controls`。在 `04_idle_party/css/design-system-gameplay.css` 用 `data-screen="roster"` 限定兩個控制，入口更新 CSS 快取版本 `20261216-roster15b`。未改共用看大圖、機制、存檔或抽率。
- 自檢及本機瀏覽器複測：320／390 px，測得兩個指定控制不可見、標題與資源仍在、四席可選、隊員養成兩控制仍在、退出可用底欄「遠征」及 Escape、無 JS pageerror。編隊推薦模型回歸通過。真機與公開站未驗；不宣稱獨立人工驗收。
- 發布：已加入下一版候選清單（本單 2／2 項移除已實作驗證，公開部署未做）；合併前以當下正式分支重對照，不覆蓋並行變更。

> 貼到新對話：接手 littlebow11549/games 的《星之旅途》04_idle_party、工單 19e／15b。候選在 dot/g04-roster-controls，從 docs/handoffs/2026-12-16-star-journey-roster-controls.md 接續。只移除調整編隊左上 × 和角色看板看大圖。320／390 px 瀏覽器通過；下一版合併及正式站讀回仍待辦。保留底欄遠征、編隊及其他視窗控制。
