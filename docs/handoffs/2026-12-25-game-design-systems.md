# 2026-12-25｜Games 全作設計系統文件交接

## 工單與權限
使用者要求 games 與 cms 的 event 活動「每一款都建立一個設計系統文件」。本 repo 負責四款正式遊戲，另補遊戲中心入口與獨立候選巴哥星晶隊。中央／總監 → 介面部（game-ui）設計系統文件整理；工作分支 `work/design-system-games-20261225`；承辦 GPT。允許只更新 Markdown 指南、索引、交接，禁止程式、素材、玩法、機率、發獎、存檔與部署變更。此次是現況整理，不是新設計方案。
技能庫：已查 `2d29dd217622dbe9498f24c2c34e7d8aa095e77f` README/projects/games，以及 game-ui-art、mobile-viewport、threejs-game-ui-designer、systems。採用前三者的狀態清單、熱區及真實尺寸驗收描述；systems 新建色板方法不採用，因既有配色已定案。依 LIB-01～10 讀 AGENTS、game-library/README、GUIDE、USAGE、ADOPTION、catalog 及相關既有交接；本階段 GitHub connector 唯讀資料盤點，不執行需本機 checkout 的部門工具。沒有學到需新歸檔的通用技能，專案專用系統留在本 repo。

## 交付
來源提交 `9d5ef70659115dd57a69d485c0402c081815ec28`，在該提交核對根目錄四款及首頁10入口。依每款 index、現行 CSS、JS、玩法和既有專案規格建立各自文件，列明數字、來源、元件狀態、多語、視覺動效、原稿和未驗項。總索引連到六款 CMS 外部活動（活動方另交，不複製）。
- [總入口與中心](../DESIGN_SYSTEM.md)
- [記憶水晶](../../01_memory_crash/DESIGN_SYSTEM.md)
- [勇氣超人](../../02_brave_guy/DESIGN_SYSTEM.md)
- [無盡之戰](../../03_endless_war/DESIGN_SYSTEM.md)
- [星之旅途](../../04_idle_party/DESIGN_SYSTEM.md)
- [巴哥星晶隊獨立候選](../../01_memory_crash/crew/DESIGN_SYSTEM.md)
- 本交接 + HANDOFF 新入口

在 Star Journey 保留既有 DS-01/UI_GUIDELINE/VISUAL_SYSTEM；其他既有視覺文件一律保留且連回。巴哥候選、AR-066、AR-068 及鏡淵暫停項不重新啟動。CMS 的活動設計系統由其獨立工作單處理，不在本 repo 重建。

## 驗收
部門自檢只以來源程式、目錄、版本、元件及 token／引用對照，新增文件 6 份（4 正式+1候選+1總入口），搭配1份本交接、HANDOFF 增一條。原始 CSS、JS、HTML、素材未修改。遠端提交後需回讀並逐一比對 Markdown 內容、檔案差異與分支；中央另行獨立複核、整合。目前未重跑遊戲測試、實體手機、CDN、畫面／音效或用戶驗收，因此不宣稱每個既有畫面符合新 QA 清單。此為來源文件整理，不發版。

## 貼到新對話
> 接手 Games 的設計系統文件工作。先讀共用 skill-library README、projects/games、AGENTS、docs/HANDOFF 與 docs/DESIGN_SYSTEM.md，開對應遊戲的 DESIGN_SYSTEM.md 及現有 UI／VISUAL 方案、最後版本和實際 CSS/JS。四款正式遊戲規格獨立，巴哥星晶隊是九關候選、遊戲中心不是第5款遊戲，外部六活動以 CMS event 內各自規格為準。既有定案優先（特別星之旅途 DS-01）；新增設計先紀錄技能調用及代表樣，禁止未經同意重畫、扣點、改規則或直接發布。確認變更範圍、原稿／runtime 來源及實際入口；同尺寸、同狀態重驗後回報證據，不把文件視為實機驗收。新遊戲增對應文件及此索引，Git 確認後交接。