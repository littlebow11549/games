# E41　20 個開源遊戲工具與選型順序

來源為玩家提供的社群文章，列出 20 個 GitHub 專案與一段製作提示詞。本篇只做查證與歸類，**未安裝、未執行、未接入任何一款遊戲**。版本查自 npm 登錄（2026-12-23），標「原檔」者讀過該專案的 LICENSE 或 README，其餘依 npm 登錄的授權欄位。安裝前再核對一次。

## 開工時怎麼用

1. 先執行 `task.py start` 或 `department-skills.mjs`，讀符合的技能，再看[逐作紀錄](../../game-library/USAGE.md)與交接筆記，最後才看本篇。
2. 庫內已有做法就沿用。確定缺的是引擎能力，才從下表選一項。
3. 先在評測入口做一段可玩的代表場景，比較畫面、手機幀率、載入量和失敗回退，再決定是否接入正式版。
4. 缺的若是玩法深度、關卡或數值，裝工具解決不了，回到製作流程的規劃階段。

## 對照現有四款

記憶水晶是 DOM，星之旅途是 Canvas 2D，勇氣超人與無盡之戰是 Three.js r170 並自行放置檔案。正式站是 GitHub Pages，只能放靜態檔案。

| 工具 | 版本／授權 | 判斷 | 限制或觸發時機 |
|---|---|---|---|
| Three.js | 0.188.0，MIT | 已在用 | 兩款停在 r170。升級要整款重驗材質、光影與骨架。 |
| Phaser | 4.3.0，MIT | 庫內已有 28 份技能 | 現有四款都沒用。新的 2D 遊戲再選。 |
| Recast Navigation | 0.44.0，MIT | 庫內已有技能 S02 | 怪物會卡障礙或地圖變複雜時再試。 |
| Playwright | 1.66.1，Apache-2.0 | 已在用 | 沿用現有自動驗收與場景複測。 |
| Yuka | 0.7.8，MIT（原檔） | 可小試 | 不綁引擎，適合敵人追擊、包圍與狀態切換。npm 最後一版是 2022-09，視為不再更新。 |
| Rapier | 0.21.0，Apache-2.0 | 可小試 | 套件解開約 15 MB，實際載入量待量測。需要推擠、擊飛、破壞時才值得。 |
| EZ-Tree | 1.1.0，MIT | 適合離線產樹 | 要求 three 0.167 以上，r170 可用。套件約 24 MB，建議匯出 GLB 再壓縮，不放進遊戲。 |
| FastNoiseLite | 1.1.1，MIT | 可小試 | 約 0.1 MB。用於隨機地形或環境變化，現有手工關卡不需要。 |
| Mesh2Motion | MIT，內附素材 CC0（README） | 可小試 | 可匯出 GLB。另有報導稱部分模型授權不同，逐件核對。自家角色要先有合適的站姿，見 E14。 |
| three.quarks | 0.18.0，MIT | 暫緩 | 要求 three 0.182 以上，r170 不能直接用。先沿用現有特效與 S01。 |
| three-vrm | 3.7.0，MIT | 暫緩 | 現有角色不是 VRM。程式可商用不代表模型可商用，每個 VRM 的條款要分開看。 |
| Tone.js | 15.1.22，MIT | 暫緩 | 適合隨戰況變化的音樂。目前用現成音檔即可。 |
| Jolt Physics | 1.1.2，MIT | 不優先 | 網頁套件約 47 MB。網頁遊戲先評估 Rapier。 |
| Colyseus | 0.18.12，MIT | 要玩家決定 | 需要持續運作的 Node.js 主機，GitHub Pages 不能跑。官方代管每月 15 美元起。 |
| Godot | MIT（原檔） | 新作才考慮 | 現有四款改用等於重做。 |
| Claude Code Game Studios | MIT（原檔） | 只借方法 | 49 個代理、75 份技能，和本專案的部門制度重疊，不整包安裝。 |
| Godogen | MIT（原檔） | 只借方法 | 生圖與部分 3D 需付費金鑰，免費 3D 要 NVIDIA 顯示卡。圖仍交 GPT。 |
| MCP for Blender（原 Blender MCP） | 2.4.0 起 GPLv3，2.3.4 以前 MIT（原檔） | 見 E01 | 需要玩家電腦上的 Blender，可執行任意 Python。內容蒐集預設關閉，另有匿名使用紀錄可關。 |
| ACE-Step 1.5 | MIT（原檔） | 要玩家決定 | 需要顯示卡。訓練資料合法是官方說法，沒有查到獨立稽核。 |
| butler | MIT（原檔） | 發布到 itch.io 才用 | 需要 itch.io 帳號。網頁版要在後台設定可在瀏覽器遊玩。 |

## 不照抄原文的地方

- 不同時派多個代理平行開發。沿用本專案的分階段派工與玩家的用量限制。
- 不因文章推薦就更換引擎。原文的「幾分鐘就玩膩」是玩法問題，工具只能縮短製作時間。
- 工具授權與素材授權分開核對，生成的模型、音樂和角色也要各自留來源。

## 建議的第一個試驗

在無盡之戰或勇氣超人的評測入口試 Yuka，讓一種小怪會包圍與後撤，和現有行為同場比較。它不依賴 three 版本，也不需要主機或付費。是否執行待玩家決定。

## 未驗證

各工具的手機幀率、壓縮後載入量、與現有程式的相容性都沒有實測。

續接提示詞「查 E41，先確認這次缺的是玩法還是引擎能力，再看對照表的限制，在評測入口做一段代表場景比較後才接入。」

## 2026-12-24 複核：上游固定來源

本輪補查所有 20 個官方專案當時的 README，以下固定至實際讀取的提交，保留套件版本表作另一次研究紀錄。上游專案授權與 npm／WASM 封裝授權不是同一件事（例如 Recast 原始 C++ 專案為 Zlib；JS 封裝另核）。導入時核對實際版本的 LICENSE、NOTICE、依賴、素材及模型授權；此次未安裝或運行工具。

01. [Donchitos/Claude-Code-Game-Studios](https://github.com/Donchitos/Claude-Code-Game-Studios/tree/abc0de79d6ceb0b5d7aa693945849b3937afbe6a)
02. [htdt/godogen](https://github.com/htdt/godogen/tree/07eaa1d11e82dc15bfdee1fcda994ec09cb6d965)
03. [godotengine/godot](https://github.com/godotengine/godot/tree/1d0a6fe97e8e19781f4915dafa6f745f795ce73e)
04. [mrdoob/three.js](https://github.com/mrdoob/three.js/tree/c44c99a9b5f39279eeea4cf68c0412586b515872)
05. [phaserjs/phaser](https://github.com/phaserjs/phaser/tree/f23171b8caf432b53c2600fe4bfdb40a608ea08e)
06. [Auburn/FastNoiseLite](https://github.com/Auburn/FastNoiseLite/tree/785f37a9ad76e283586a379675085f2063ae03f7)
07. [dgreenheck/ez-tree](https://github.com/dgreenheck/ez-tree/tree/dcf309bd86bd521083d9c70f01f2de45fdc7c457)
08. [dimforge/rapier](https://github.com/dimforge/rapier/tree/475caa3ff4646fd9a796b67d14116256f4962bc7)
09. [jrouwe/JoltPhysics](https://github.com/jrouwe/JoltPhysics/tree/f1b2b0a1291ab81529ebe2d1cb1e5783036a4475)
10. [Alchemist0823/three.quarks](https://github.com/Alchemist0823/three.quarks/tree/9d0445c5949c7da570f412ad7007efecd0357886)
11. [recastnavigation/recastnavigation](https://github.com/recastnavigation/recastnavigation/tree/9f4ce64458dfae86e1239c525ddc219c4e9e06f1)
12. [Mesh2Motion/mesh2motion-app](https://github.com/Mesh2Motion/mesh2motion-app/tree/342da14956893dab0d2a4687588c2ce09f423e01)
13. [pixiv/three-vrm](https://github.com/pixiv/three-vrm/tree/d381848d37a6342b9e4b0c1dc94a91e0d0b95648)
14. [Mugen87/yuka](https://github.com/Mugen87/yuka/tree/10591304811222d6856020d5de129b39ef43b58d)
15. [ahujasid/mcp-for-blender](https://github.com/ahujasid/mcp-for-blender/tree/ed60f22a78d1a30e57178622092dcb6bda0fa9e6)
16. [ACE-Music/ACE-Step-1.5](https://github.com/ACE-Music/ACE-Step-1.5/tree/2e59c9d00d62c86ddb3d3b779203a20663f001f7)
17. [Tonejs/Tone.js](https://github.com/Tonejs/Tone.js/tree/d52956932e2a1259936806e1214422d8e2830554)
18. [colyseus/colyseus](https://github.com/colyseus/colyseus/tree/f165c5ef59504f3cf2e6deed57ea61b3510d3cea)
19. [microsoft/playwright](https://github.com/microsoft/playwright/tree/654e165b8dee1d28636e8bbe5d9443e5fa46a9fd)
20. [itchio/butler](https://github.com/itchio/butler/tree/92d7dd6bad8d9db11d9b23dcf8a9d0c1f3a11a1b)

官方技術補充：[Rapier JS 角色控制](https://rapier.rs/docs/user_guides/javascript/character_controller/)可供坡階與碰撞評測；[Godot Web 匯出](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_web.html)先查 WebGL2 Compatibility、單執行緒及 iOS；[Colyseus](https://docs.colyseus.io/)需服務端權威、重連與同步測試。FastNoiseLite 的種子只決定噪聲，關卡可達性、導航與碰撞仍需驗；EZ-Tree 離線產樹保留核准材質並量測 LOD。three.quarks 本次不升級 Three.js r170，現有 Screen 動效和適用武器/角色錨點不改。物理引擎不會自行製成可破壞環境，要額外設計資產、事件、狀態與碎片上限。

具體試驗：依核准工單優先選「角色 GLB 骨架與 Mesh2Motion 代表樣」或「既有場景單一小怪 AI 路徑」。保留原模型及設定；用同機位、同輸入與固定種子比較接地、穿模、命中／落空、操作和效能，先驗代表樣再擴充。未核准不執行安裝或付費。錯誤／失敗回退與實體手機、模擬區別記入驗收。
