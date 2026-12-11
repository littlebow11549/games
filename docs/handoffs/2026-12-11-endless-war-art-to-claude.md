# 《無盡之戰》交接：總監回修與衛焰喊招樣張

音效先交：AR-048 38/54 項、85 WAV，commit `5675f1db4742c94648545f0cb8fa58928870108a`；來源與 16 項缺件見 [音效交接](2026-12-11-endless-war-ar048-sfx-reuse.md)。請音訊部試聽，通過才轉 runtime OGG 並對應 catalog；不要把缺件接到其他商用遊戲音效。正式版未發布。

## 這次美術
- V2.3 審稿批：十款主框、十九款 UI/HUD 零件、九款技能圖示、速度/集中線兩種方向黑白各版、四款預警彩版、CG03–06、Tripo 前置輸入圖。以前的 V1/V3 保留，新檔不得直接當成已上線。 [本批交接與逐項驗收](2026-12-11-endless-war-director-revisions.md)；[九宮格與對照圖](../../03_endless_war/assets/records/ar040_director_review_v2/)。
- AR-040 喊招 L1 背景、獨立灰階遮罩、L2 衛焰動態拳擊角色、L3 火羽和墨線、無字共用底框。除底框外一律 1600×900，角色和前景為實際 RGBA 透明圖。實際 ID `cutin_weiyan`。 [原層](../../03_endless_war/assets/source/pic/ui/endless_war_ar040_cutin_layers/) · [390×844 合成樣張](../../03_endless_war/assets/records/ar040_cutin_weiyan_review/weiyan-phone-390x844.png)。樣張字「畢方焚天」僅示意，程式以語系文字放上，不得把已帶字試排圖接入。裁切動畫只作用於 L1、角色可以破格。總監和使用者確認這一套前，不量產其餘套，也不替換正式遊戲。
- 載入畫面定案方向： [第二張為載入畫面](../../03_endless_war/assets/source/pic/reference/loading-approved/02-loading-screen-approved-reference.png)，留白、置中 Logo、衛焰與火鳥、底部關卡名稱及金色進度條。不增加隊伍欄或按鈕。[第一張是出擊畫面](../../03_endless_war/assets/source/pic/reference/loading-approved/01-deployment-briefing-reference.png)，按鈕與小隊欄留在此。兩張僅供復刻驗收、不是可直接上線的一張背景；文字與進度由程式驅動。
- 朱厭模型圖是前置輸入，未送 Tripo、沒扣點、沒有 GLB。AR-046 的兩關現有審稿不等於模型審批，不在本次提交中替換關卡。
