# AR-078 勇氣超人 GUI V1
2026-12-26｜先交設計目標，非實機、非正式可接入元件。以需求單 8 頁現況截圖為底逐張 GPT ImageGen 生圖美化，4×2 同序總覽。保留官方綠黃紅及粗墨漫畫框，主要鍵黃色/紅墨陰影、次要鍵綠色或暖米色綠墨邊、次次功能低權重。斜切格、網點、速度線、主次層級一致。

8個頁面最終PNG 780×1688，總覽1840×2080，附 QA SHA256。原生圖01/02/03/07/08 977×1610，04/05/06 853×1844，保存在 ar078-native。參照原頁在無內容的區間調整垂直布局、官方原畫及不可改界面貼回，不把整頁圖冒充正式元件。

| 頁 | 貼回及自檢 |
|---|---|
|01|原始截圖 y184–1134 官方插圖、字標逐像素驗證相同；調整開始、選關、重播與難度層級。|
|02|用五張實際關卡 entry plate 小圖貼回，保留生成漫畫切角、1-0–1-4、返回及清除進度；僅在原始已顯示狀態下示意，未虛構鎖定/通關狀態。|
|03|三個現有選角格，左側改用正式設定集 dynamic pose 原畫局部（04勇氣超人、02小天使、11惡夢超人），保持既有三個選項。|
|04|以原實機底圖保留玩家、NPC、地圖、按鍵；改頂端三計量表、漫畫對話框。|
|05|以原實機底圖保留場景／人物／下方按鍵與小地圖；只更新頂部三計量表，與原畫相同健康值、空勇氣、空罪惡感。|
|06|同一套圖示化三計量表，維持滿勇氣/罪惡感、魔王名及血條；原實機敵人、主角、小地圖與下方技能／寶石區逐像素核對。|
|07|原暫停藝術字貼回，主次按鈕及畫質選項保持原功能。|
|08|原突破藝術字貼回，通關時間及擊倒數值維持；優先下一關。|

貼圖視覺目標含生圖文字，若細節有異，正式由程式文字/原素材校正。鎖定／按下／停用元件仍待本板認可後再製。測過390寬靜態縮圖，非可點擊/手機實機QA，實裝後仍需逐項測可按範圍與語系長度。

## 參考
`docs/art-requests/gui-2026/refs/brave-guy/{01…08}.webp`；`refs/brave-guy-atmosphere/plate_1-0…1-4_entry.webp`；勇氣超人三張原設定集，DS 現行配色與控制錨點。

## 逐頁提示詞
共同提示：AR-078 premium Brave Guy Chinese mobile game GUI VISUAL TARGET for the exact supplied existing screen. Portrait 780×1688. Preserve original characters, official logo and art lettering, approved green/yellow/red brand, chunky comic ink borders, every existing interaction/label and no invented function. Upgrade to a coherent energetic shonen comic panel interface: deep emerald-black base #111D15, restrained dark halftone, intentional diagonal clipped corners, decisive ink strokes, warm cream information fields, bold yellow primary action with red shadow edge, lush green secondary action with ink edge, thin lime focus cues, white readable text, compact ornamental comic speed accents only where appropriate. Game-specific style, not generic glossy fantasy gold frame; no other IP. Optimized for 390px phone readability. Keep original screen proportions with 72px header and safe area, no bogus device frame. 

### 01
Edit the supplied EXACT 780 by 1688 screenshot. Output a very tall portrait smartphone UI, width:height = 780:1688 = 0.462:1, NOT 9:16 or broader. Keep the full original image framing and exact positions, original existing hero illustration and logo EXACT pixel placement and visual content, preserve every existing button and all names. Only redesign graphical interface panels on this same canvas, especially bottom start and stage select, replay, and difficulties: modern shonen comic graphics with angular clipped edges, energetic black heavy ink stroke, deep emerald dark base, green halftone restrained dots, golden yellow primary START action and red underside, green secondary stage select, dark outlined quiet replay buttons, three compact labeled difficulty chips. Existing language selector, return link, logo, character illustration, and bottom ticker remain as source. No expanded width, no zoom or crop; paint over original screen layout in the same tall narrow proportions. Buttons remain inside margins. Do not add new functions or characters. Exact 780×1688 phone mockup.

### 02
Level selection. Keep map heading 地圖一 校園 and back/清除所有進度, all 5 stage rows and existing names and descriptive details in same order: 1-0 宿舍房間, 1-1 教學大樓長廊, 1-2 籃球場, 1-3 教官室與司令台, 1-4 校門口. Convert boring same cream cards to dynamic readable individual slanted manga panels with stage-themed LEFT miniature environment thumbnail, high-contrast right caption, level number, subtitle and existing boss names (佛賴弟王, 錢大姐, 藍教頭, 惡夢超人). Distinguish selected stage with yellow outline, open with green chip, visited or completed/locked with clear status treatment without incorrectly inventing which stage is complete (visual style concept only, use original green numbered rows; show locked style only if source indicates). Thumbnail visuals accurately evoke actual map: dorm bed / school corridor / basketball court / podium / school gate. Keep exact functionality, height and order; no new text labels beyond these existing data, no new content.

### 03
Character selection modal. Preserve three actual hero choices shown in original: 勇氣超人, 小天使, 惡夢超人 (do not add a fourth to this screen), original role, descriptions, instruction 夢境換角 and bottom 返回, retain original exact characters including brown spiky hair red scarf yellow suit; pink-haired angel jester with red headpiece; nightmare with dark hair and green scarf. Replace tiny round avatars with larger expressive cropped half-body character portrait panels (reference original portraits, no altered character design), dark emerald manga panel with slanted character art cut, right side title in warm bold type and concise original body. Distinct selected outline without assuming chosen slot; keep screen readable and no buttons removed. Retain exact selectable row count 3, fit all on one view, footer note, and big 返回. Do not introduce extra weapons or functions.

### 04
Story dialogue over live gameplay. Keep gameplay scenery, hero, NPC and all original control positions/size, original minimap and top left HUD and top right controls. Change only the bottom existing dialogue white box style into distinct stylish asymmetrical comic speech panel from same UI system: warm cream paper, bold black slanted edge, green tab 主角, exact original line 我們繞路吧。 retain 跳過 button upper right of box, arrow lower right, panel same height and bounds. Preserve visibility of gameplay and do not draw any new interface. Top combat HUD only improve clarity like separated health/courage/guilt bars without changing function or anchor; existing minimap, audio and pause unchanged. No floating character art added.

### 05
Battle. Preserve exact scene, hero and pink-haired companion and all approved current action button shapes, positions and hit sizes, minimap, sound and pause and 100%, stage 1-2 and values. Only upgrade crowded upper-left health 1200/1200, 勇氣, 罪惡感: separate three distinct aligned chunky slanted bars with icon + label and separate color/type, clear empty groove vs purple guilt fill, small readable numbers. Preserve exact portrait of original hero. Green/black/yellow outlines and restrained speedline style, no cover on gameplay, no added HUD. Keep joystick, gem/lock/attack/evade/camera button positions and artwork pixel-aligned. Same actual screenshot composition.

### 06
Boss battle. Keep all existing game scene and boss exact; no changes to original characters, huge red-faced striped boss and hero and pink companion. Keep original attack, dodge, gem, lock, joystick and other input positions/size/appearance. Upgrade top-left stacked health 1200/1200, Courage 勇氣 and purple Guilt 罪惡感 meters as 3 distinct slanted bars, clearly readable. Keep 1-1 combat stage tag, 100% audio pause and minimap; preserve existing hint 勇氣集滿了！按「變身」。 Existing boss name 佛賴弟王 and its HP bar in same anchor with clean dark comic name tab and red/orange slanted meter. Do not change boss or environment or camera or button art. Main gameplay readable, no unnecessary overlay.

### 07
Pause modal. Keep official large 暫停 art word exactly as reference at top. Existing 操作與戰鬥提示 disclosure, 畫質 自動 低 中 高 choices, 繼續 (main bright yellow), 重新開始這一關 and 回標題／選關 (consistent green cream secondary family). Keep Chinese English Japanese language selector, exact existing original gameplay blurred behind. Use a premium dark emerald comic panel, black ink outline, angular corners, small halftone pattern inside, clean hierarchy and comfortable spacing, not fantasy gold frame. Preserve every existing option. Main button a bold yellow comic block with red baseline, two secondary same family, consistent icon style, no extra text or buttons.

### 08
Clear result. Preserve exact official 突破 art lettering reference. Preserve same stage 1-1 教學大樓長廊, 用時・秒 8, 擊倒 0, 本關最快3次, 本機・同難度TOP3, current preview note, 小天使：「還行。」. Main yellow 下一關 as dominant button, secondary paired 再打一次 / 選關 same green dark outline and secondary treatment, language selector 中文 English 日本語 and 回遊戲中心. Use same premium emerald black manga panel from pause page, thicker hand drawn slanted ink outline, subtle green halftone, clear result numbers in bold cream/yellow, retain all original functions and exact order. No inventing scores or features. Official artwork must be unchanged.

