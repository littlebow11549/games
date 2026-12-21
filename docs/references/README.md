# 參考資料與學習筆記

外部文章、教學與經驗分享的重點整理。Claude、Codex 與人工接手者開工前，視任務類型查閱相關筆記；採用時仍以 [AGENTS.md](../../AGENTS.md) 與 [GAME_DEV_PROCESS.md](../GAME_DEV_PROCESS.md) 為準。

| 日期 | 主題 | 適用時機 | 筆記 |
|---|---|---|---|
| 2026-12-22 | [Astra 3D Studio](https://github.com/0xCodez/astra-3d-studio/tree/b1f6e03f1998638f107052914a944d4f29623158/docs) · [分享來源](https://x.com/jackmudr/status/2134887958281179548) | 全遊戲構圖、光照、動態、原生取景與對照 | [VIS-01 技能與本機工具](../../tools/scene-review/SKILL.md) |
| 2026-12-14 | 遊戲參考圖庫・星之旅途 | 卡冊、商城、導覽、藝術字、首章 UI 與玩法對照 | [逐圖索引](../../04_idle_party/assets/source/pic/reference/README.md) · [多款遊戲圖庫](game-images/README.md) |
| 2026-12-14 | Tripo 多視圖製作與接入 | 從三視圖、底模、貼圖到接入、發布的逐項查驗 | [分段驗收流程](tripo-workflow.md) |
| 2026-12-09 | Hollowcore（Kevin Ngo）：一則短指令、GPT Image 透過 API 的 JSON 工作規格、概念畫自動附進每項貼圖、Blender 程式建模賽璐璐角色、程式產生地圖、Gemini 聽覺檢查 | 新遊戲確認期選風格與製作方式、評估美術改走 API | [2026-12-09-hollowcore-fal-anime-shooter.md](2026-12-09-hollowcore-fal-anime-shooter.md) |
| 2026-12-09 | Claude → Fal → Tripo 一小時 3D roguelike（Ossuary）：一段話需求、生成清單＋批次腳本、程式產生樓層、減面、根骨位移修正、三個評審 agent 打分（character-factory-skills） | 新遊戲確認期選擇呈現方式、3D 批次生成、自我 QA 設計 | [2026-12-09-claude-fal-tripo-pipeline.md](2026-12-09-claude-fal-tripo-pipeline.md) |
| 2026-12-04 | 勇氣超人全圖規劃、分區密度、高清無縫與環境動畫 | 全圖審稿、分塊重繪、過縫實測 | [1-1 製作經驗](2026-12-04-brave-guy-seamless-stage-maps.md) |
| 2026-12-02 | AI 遊戲美術 4 步視覺工序：三色比例＋材質詞＋禁用色、3×2 圖集提示詞與 54px 驗收、接觸陰影＋水深 GLSL＋冷暖光、A-Pose 定妝 | 定美術方向、產生圖示圖集、製作 3D 場景與水面、準備 Tripo 角色輸入 | [2026-12-02-ai-game-art-4-steps.md](2026-12-02-ai-game-art-4-steps.md) |
| 2026-12-08 | AI 製作 3D 場景流程：實機截圖疊畫概念圖 → 拆單體道具 → Tripo 生成 GLB；Python 驅動 Blender 零件化建模（7,648 片屋瓦）；mcp-for-blender 工具與金鑰 | 3D 場景、道具建模、Blender／Tripo 串接 | [2026-12-08-ai-3d-scene-pipelines.md](2026-12-08-ai-3d-scene-pipelines.md) |

新增筆記時：檔名用 `YYYY-MM-DD-主題.md`，在上表加一列，並寫明來源、取得方式、未取得的部分與對本 repo 的對照。
