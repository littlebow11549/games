# AR-069 第 4 項 生存轉盤守衛 — 關鍵姿勢 V2 代表樣
日期：2026-12-25；等待使用者核可，未接入正式活動、未做補間或完整動畫。

## 來源與檢查
- Games 需求單 `docs/art-requests/2026-12-25_event-games-fixes.md`、共用技能 `littlebow11549/skill-library/skills/character-motion-rabbit/SKILL.md`（至少六個完整姿勢與共同基準、原生RGBA補間、先看關鍵姿勢）。
- CMS 現有角色：`event/20261111_survival_spin/source/images/survival_spin_SRC001_guard-rifle-v1/{neutral.png,anticipation/review.jpg,celebration/review.jpg,README.md}`。原先期待只有微彎膝；已存在慶祝原畫，但僅抬拳，並且 `assets/js/config.js` 的結果動作仍指到 anticipation，沒有播放獨立慶祝。現有舞台畫布 400×500，2 秒循環。
- 沿用既有桃紅制服、黑色手套與鞋、既有面罩細節和斜跨配件，不新增識別符號、配件或其他裝飾；未改造角色。AR-063 無特定影集識別的限制適用於遊戲中心 icon；本案依 AR-069 保留已核可角色。慶祝與期待純肢體演出，原有道具固定向下，不做任何武器操作。

## 交付
- `survival_spin_guard_anticipation/key-00-neutral.png` + 三張新原畫：前傾蓄勢、深蹲期待、起身收勢。
- `survival_spin_guard_celebrate/key-00-neutral.png` + 三張新原畫：蓄力預備、跳起歡呼（離地42px）、落地收拳。
- 共兩組各四張（6 張新姿勢，2 張共用待機拷貝）。400×500 RGBA，站姿腳底基準約 y=461。新原畫分隔裁切，使用統一 0.94 倍等比縮放，無拆肢拼貼或形變；新原畫四邊 alpha=0；原始母圖有背景顏色藏在 alpha≈0 的像素，保留原生透明、去掉與角色分離的微量 α 雜點（不是色差去背）。既有，共同待機參考原檔保留於 source 資料夾。
- `survival_spin_guard_keypose_preview.png`：深墨綠舞台色比對。
- `survival_spin_guard_metrics.json`：每張新原畫尺寸、透明邊界、腳底錨點與 SHA256。
- `survival_spin_guard_source/`：原生 1536×1024 全身6姿勢母圖、分隔/對位腳本及原始 neutral 並附舊版預覽。原生每個 cell 約 512×512，未冒稱更高原生解析度。

## 工具與提示詞
內建 imagegen，依三張既有 CMS 參考，生成真正透明 3×2 全身原畫；Python Pillow / scipy 只分隔、等比對位與去除離散極低透明度像素。沒有付費外部工具。
提示詞：以現有角色參考為唯一身份來源，固定相機與原服裝、材質、光源及比例，不重新設計角色；上排前傾蓄勢、深蹲期待、起身收勢；下排蓄力、屈膝跳起舉拳、落地收拳。配件保持靜止下垂，不新增道具、光效、底色、字樣或場景。六個完整全身，獨立、不交疊，真透明。

## 下一步（待核可）
原生姿勢提案不是動畫，不假稱完成兔比流程。核可後每組至少補畫到6個完整姿勢（大跳增加起跳、下降、落地中間姿勢；遮擋變化須補全原畫）；沿用精確共同中立、全畫面雙向DIS光流（預乘RGBA、同位移場）做24fps連續幀。以正常速度反覆檢查衣褶、袖口、手指、面罩、配件、腳底、接縫，禁止雙重疊影；實際舞台360/390px QA，檢查最高舉拳與右側伸展是否被獎項、裁切區遮住（本提案最高點離畫布頂4px，尚未實機驗證）。如有需要調小幅度或增畫中間姿勢，再接回原待機。另需保持所有正式素材、程式與時序不被本案直接改動。如必須改動共同中立的 alpha，請與所有現有動作同步。
