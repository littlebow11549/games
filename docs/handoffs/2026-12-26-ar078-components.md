# AR-078 Claude 接入交接｜勇氣超人 GUI V1 ＋全角色戰鬥鍵
先 fetch 最新 games / claude/fervent-ride-4h0vjm；讀 AGENTS.md、02_brave_guy/DESIGN_SYSTEM.md、docs/art-requests/gui-2026/AR-078_brave-guy.md。使用者已認可總覽並明確要求所有角色戰鬥按鍵美術重做。只交素材；本批不改正式程式，不覆蓋現役檔，不 force push。
素材：02_brave_guy/assets/source/pic/gui_v2/components/ar078-v1/，配套 README_AR078_COMPONENTS_v1.md、AR078_COMPONENTS_METRICS_v1.json、QA、四張審稿圖、12原生圖與提示詞。

1. 選關 #ov-stages：stage_card_* 四態、精確 stage_mask_* alpha（同畫布）。地圖實際關號、解鎖、清除進度、現有 boss 語義與通關枚舉完全保持。實際共16關縮圖逐關取原plate；來源在 metrics，不把美術目標或未知場景當 runtime。若最新場景已更新，用同一真實相機拍攝替換預覽。主角卡使用 hero_card_* + hero_mask_* + hero_portrait_brave/angel/nightmare 原畫；#roster-picker .roster-card 的既有未解鎖 hidden／choice／計時資格不能變，不新增第四選項。
2. #dialog .dlg-box、#dlg-name、#dlg-skip 原內容，以漫畫框、各說話者名牌提供皮膚；保留 #dlg-bingo、過場影像、跳過及原角色語音文字。注意 dialogue_paper 自含空左上名牌槽，可直接放原文字，不能疊兩份名牌；獨立粉/紫名牌覆蓋同位置非新增控件。暫停 #pause-menu .card、#pm-resume/#pm-restart/#pm-menu 以及結算 #overlay .card 使用共同主次按鈕、視窗、數據格與最快紀錄底板，原「暫停」「突破」藝術字、語系、畫質、原教學顯示、下一關與回中心皆保留。
3. #hud 四組 meter frame/fill/track_mask。HP/勇氣/罪惡/首領，使用完整固定畫布填色＋原值 clip／mask（不要按百分比壓縮貼圖），保留 HP lag、滿勇氣／爆裂／冷卻、原 label/數值/aria；最新版 duo 中有隱藏 #bond 和第二個 boss-meter，勿刪，第二首領沿用同框與獨立實際 fill、bond 保留現役原樣。小地圖、portrait 原圖、提示、道具、鎖定箭頭皆保留。
4. 角色操作（使用者 22:11 新增）：最新 js/character-art-data.js 與 character-art.js 的 classic2d 3×3 slot 順序 attack、dodge、skill1、skill2、skill3、ult、transform、lock、cycle。brave/angel/nightmare 三角色各9個 normal/pressed/disabled (atlas 1254×1254；每格418)。27個獨立192px三態與 lock off/on、transform ready；勇氣推掌 push_palm 獨立三態，沿用 palmAvailable/ .push-palm 規則，不以衝拳誤蓋推掌。一般/職場形態共用 brave，不新增新角色。#stick-base/#stick-knob 必分離，依 data-character 取相應三組；保留 pointer capture、拖行半徑及確切中心。原 atlas/legacy 不覆蓋。檢查原 .act::before 的 border-radius:50% 不截掉新八角切角；只改外觀樣式，hit box 原尺寸不改。保留 aria-disabled、.unlearned、.art-pressed、.locked、cooldown、鎖定 on/off 的非色彩識別（現行瞄準 SVG/鎖定提示等原功能），避免 guest-icon 或 emblem 再疊成雙重符號；補充 common pause/sound-on 只作參考不替換頂部既有完整配對。
5. 原遊戲 DS 保留 BG Round／BG Black，採核定字級。禁字圖、縮小後仍識別；實際 320/390px 和短橫屏、鍵盤、觸控與3語實測，普通新控件44×44，正文14px、鍵16px、HUD至少12px（若空間不足重排資訊但不動操作鍵/熱區），4.5:1 對比並留30%翻譯空間。安全區/手部動線不裁。原場景、玩家/敵人、模型、武器、特效、原音、存檔、關卡與玩法不變。
6. Opt-in preview 先接，Chrome 走首頁、選關（4態）、三角色（含未解鎖）、對話、一般/雙首領、切換目標、推掌、技能冷卻、變身、搖桿拖動、暫停結算；逐角色實機錄影/截圖及實體手機驗證另列。只在熊隊長認可後才設定正式方式並換版號。

完成：212張PNG（9 atlas、10 mask、16真實關卡、3原畫裁切，其餘含狀態）、12 ImageGen 母圖、提示詞及靜態 QA。未改程式、未上線、未實測 Chrome/手機；0 額外 Tripo/Suno 點數。
