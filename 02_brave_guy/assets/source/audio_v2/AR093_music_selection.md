# AR-093 勇氣超人｜37 首配樂選版交接（2026-12-26）

- 使用者 00:10 明確指示「勇氣超人音樂我選了幾個。沒按讚的就是你決定就可以」。只針對配樂，不替使用者推定音效也已通過。
- Suno 最新按讚清單比對本批精確 ID：19 個按讚候選對應 18 個槽位；第一關原 A 與重試 A 均按讚，選符合 BPM 容差的重試 A，原 A 保留。其餘 19 槽位由 Kevin 依 38 次 Suno 聆聽分析逐版比較、原始需求、BPM 與場景選出，沒有生成或下載扣點。
- 總共 37 槽、37 精確選定 clip ID；全部候選及用戶按讚原樣保留。[勇氣超人原聲帶](https://suno.com/playlist/f71cfdeb-8248-4d95-8e16-90d5ad2503fb) 依使用者 00:26 指示移除39首未入選配樂，其後依使用者 00:31 指示移除86個音效候選，並把37首入選曲名移除A/B及重試字樣。遠端讀回正好37首（0音效、0版本後綴、單一官方封面），精確ID均一致；曲庫原曲、按讚、完整候選紀錄保留。音效選版後，使用者 00:37 指定移除私人試聽歌單；原音仍在曲庫，不要求使用者選版。不變更使用者按讚，不另生曲、不下載、不替換正式檔。
- 選版、逐版分析與 Suno URL 已寫入 `music/takes.json`（提交 `2d416374caabbe38a48102046fd2f70b9c862f7a`）。下列只是已選原稿候選，接入前須下載授權、實聽、波形剪輯、循環/響度與場景對時。未驗證實機。
- 使用者所選標題 A：其六個依賴曲原用標題 B 參考，必須核對主要動機是否一致；不要宣稱已相同。
- 7 首選版速度超過 ±3 BPM（含5首使用者喜歡的曲目），確實保留選擇並標記後續修正；不得擅自重生成或替換。籃球場兩版疑似聲線，先以 A 候選保留，實聽查核是否真人切片；未排除之前不接入。其他候選也不能把自動檢查當實聽結果。

| 槽位 | 曲名 | 選定版本／Suno | 選定者 | 目標／實測 BPM | 原長（秒） | 選擇與待處理 |
|---|---|---|---|---:|---:|---|
| `bgm_title` | 勇氣主題・標題選單 | [A](https://suno.com/song/8fc0b16e-fddb-4581-b847-8fe148a45e6c) | 熊隊長按讚 | 138／139.1 | 93.48 | 依使用者按讚指定。 |
| `bgm_stage_1_1` | 第一關・教學大樓長廊 | [重試A](https://suno.com/song/9f7eb800-9e62-4ae2-a44a-1aceb01dcad8) | 熊隊長按讚 | 145／147.6 | 94.64 | 使用者兩版皆按讚；選實測147.6 BPM的重試A（符合145±3），原A保留為備選。 |
| `bgm_boss` | 一般魔王・威壓 | [A](https://suno.com/song/14c48863-86e4-4d41-8cf6-adae931ca60b) | 熊隊長按讚 | 150／150 | 99.6 | 依使用者按讚指定。 |
| `bgm_brave` | 變身戰鬥・勇氣爆發 | [B](https://suno.com/song/6671090c-2046-4e48-85f2-9e5e1999fc7a) | 熊隊長按讚 | 160／162 | 97.2 | 依使用者按讚指定。 ⚠ 自動標記女聲，Suno聆聽判作合成器，仍需實聽 |
| `bgm_stage_1_0` | 1-0 宿舍房間 | [B](https://suno.com/song/6169907a-0f05-46fc-afae-5ff86bb2b396) | Kevin | 122／123 | 79.2 | B 的較清晰明亮電子主旋律，較適合宿舍起床的輕快遊戲感；兩版都缺少明顯逐步甦醒段落。 |
| `bgm_stage_1_2` | 1-2 籃球場 | [A](https://suno.com/song/ec88cea6-d659-4a87-a9ed-8efaec798367) | Kevin | 136／136.4 | 93.6 | A 更符合籃球競技的輕快爆發；兩版皆有疑似人聲切片，須實聽排除真人聲後才能接入。 ⚠ 兩版疑似聲線切片，實聽排除真人聲前不得接入 |
| `bgm_stage_1_3` | 1-3 教官室與司令台 | [A](https://suno.com/song/d79e9a82-3627-4425-9311-c279b5b5e015) | 熊隊長按讚 | 132／135.3 | 88.12 | 依使用者按讚指定。 ⚠ BPM超±3，接入前須對時或確認容差 |
| `bgm_stage_1_4` | 1-4 校門口 | [B](https://suno.com/song/072ab29c-5e48-4df2-b562-b079308b5ae0) | Kevin | 148／146.1 | 100.76 | B 暗色、強烈失真合成器推進，較符合噩夢校門，A 過於明亮。 ⚠ 先前用標題B作暫定參考；定案標題A後主題動機尚待比對 |
| `bgm_stage_2_1` | 2-1 黑森林 | [A](https://suno.com/song/ea7bb5ad-c468-417d-ad2b-de689f149c40) | 熊隊長按讚 | 126／127 | 98 | 依使用者按讚指定。 |
| `bgm_stage_2_2` | 2-2 夜晚的村落 | [A](https://suno.com/song/d9f33729-fe82-42e0-ac3c-efdae7d29230) | 熊隊長按讚 | 168／171.4 | 91.08 | 依使用者按讚指定。 ⚠ BPM超±3，接入前須對時或確認容差 |
| `bgm_stage_3_0` | 3-0 加班的辦公桌 | [A](https://suno.com/song/47dbbdd5-43e6-41f5-b5f3-b5862d215761) | Kevin | 96／96.2 | 90 | A 清電吉他與低調心跳感，符合深夜辦公桌孤獨氛圍。 |
| `bgm_stage_3_1` | 3-1 一樓大廳與打卡機 | [A](https://suno.com/song/0a59d68a-ddf3-4fcc-8f63-7c7e04f77988) | 熊隊長按讚 | 128／132 | 90 | 依使用者按讚指定。 ⚠ BPM超±3，接入前須對時或確認容差 |
| `bgm_stage_3_2` | 3-2 開放式辦公室與茶水間 | [B](https://suno.com/song/4e4b7ea0-0232-43e5-88c9-a8645a78b9a0) | Kevin | 118／118 | 99.2 | B 俏皮的撥弦合成器和乾淨混音，118 BPM 精準，辦公室喜劇感明確。 |
| `bgm_stage_3_3` | 3-3 會議室 | [A](https://suno.com/song/c09b71f4-c3f4-4643-b2af-0ca9018b5eb9) | 熊隊長按讚 | 134／135.9 | 98.64 | 依使用者按讚指定。 |
| `bgm_stage_3_4` | 3-4 客服部與匿名留言板 | [A](https://suno.com/song/bd616849-5f09-4a5f-a80f-83c1bb7d3d94) | Kevin | 142／144 | 90 | A 暗色工業 trance、尖銳失真主奏，混音較不擁擠；13–52 秒為待驗循環候選。 |
| `bgm_stage_3_5` | 3-5 頂樓老闆辦公室 | [B](https://suno.com/song/0fc7c534-ce79-4bdb-b041-c304fc37ec3f) | Kevin | 140／140.1 | 94.4 | B 的吉他疊加戲劇性銅管與 supersaw，比 A 更符合強勢老闆登場，140.1 BPM。 |
| `bgm_stage_3_6` | 3-6 財務部與年終帳 | [A](https://suno.com/song/4da6eb37-79fa-4ee0-9a23-f5e7fb5a1bf9) | Kevin | 130／130 | 94.8 | A 的粗獷滑音吉他、陰沉狡猾金庫氛圍，130 BPM 精準。 |
| `bgm_stage_3_7` | 3-7 跨部門與甩鍋會議 | [B](https://suno.com/song/8094c534-5064-463d-a29d-ec727f2a051d) | Kevin | 152／152 | 97.16 | B 152 BPM 準確，快節奏與俏皮混亂感、清晰混音適合跨部門甩鍋。 |
| `bgm_stage_4_1` | 4-1 董事長室 | [B](https://suno.com/song/c0867be9-fef8-43c1-8194-20939606c66c) | Kevin | 144／144.4 | 100.76 | B 強烈合成器低音與急迫首領戰氣場，144.4 BPM；哥德風管風琴仍不明顯。 ⚠ 先前用標題B作暫定參考；定案標題A後主題動機尚待比對 |
| `bgm_boss_folaidiKing` | 佛賴弟王 | [A](https://suno.com/song/848bd65d-53e8-4901-b9df-a13e0fced2de) | 熊隊長按讚 | 146／148.7 | 94.68 | 依使用者按讚指定。 |
| `bgm_boss_qian` | 錢大姐 | [B](https://suno.com/song/94912110-00c5-405c-b8f9-45b1b5d95823) | Kevin | 138／139.7 | 85.2 | B 破音電吉他與 supersaw 兼具，霸氣戰鬥感比 A 強。 |
| `bgm_boss_qianBiz` | 錢經理 | [B](https://suno.com/song/564abe0a-94bb-4f08-a445-92085e423528) | Kevin | 134／135 | 98.8 | B 機械節拍與失真合成器較具強硬競爭感；兩版均未明顯呈現硬幣打擊。 |
| `bgm_boss_lan` | 藍教頭 | [A](https://suno.com/song/b5e11316-1d23-4d9d-b03c-4383940bcb84) | 熊隊長按讚 | 156／157 | 94.4 | 依使用者按讚指定。 |
| `bgm_boss_lanMgr` | 藍經理 | [B](https://suno.com/song/71e4d544-8f2b-4468-9939-9a7af1172cc5) | Kevin | 140／141 | 93.96 | B 機械行進脈衝與較符合要求的141 BPM；A 吉他更突出但節奏144超差。 |
| `bgm_boss_midKing` | 特大隻的悶幹譙 | [B](https://suno.com/song/0661711c-19c4-41fc-8b07-499c19858d8b) | 熊隊長按讚 | 112／113 | 95 | 依使用者按讚指定。 |
| `bgm_boss_kabanKing` | 加班鬼王 | [A](https://suno.com/song/1528a0ee-6a13-4ed6-bda2-6215eb51cc8e) | 熊隊長按讚 | 150／150 | 95 | 依使用者按讚指定。 |
| `bgm_boss_duo` | 新雞與八卦蛇 | [A](https://suno.com/song/b0c81ab0-13d8-4b4e-bdcd-2cbddf15cd02) | 熊隊長按讚 | 154／154.1 | 98 | 依使用者按讚指定。 |
| `bgm_boss_ganqiaoFull` | 幹譙龍 | [B](https://suno.com/song/f460d4b7-2fa1-4c9c-8402-aab1c1c35e44) | 熊隊長按讚 | 172／176.3 | 99.72 | 依使用者按讚指定。 ⚠ BPM超±3，接入前須對時或確認容差 |
| `bgm_boss_guan` | 冠老闆 | [B](https://suno.com/song/a2264fb9-d4c6-4cc5-9f2a-21ad90691141) | 熊隊長按讚 | 148／149.3 | 99.6 | 依使用者按讚指定。 |
| `bgm_boss_jiamangKing` | 假忙森主管 | [A](https://suno.com/song/09e50f67-00e9-43e5-ac40-d23a1138800d) | 熊隊長按讚 | 158／158 | 89.6 | 依使用者按讚指定。 |
| `bgm_boss_rage` | 魔王久戰加壓 | [A](https://suno.com/song/a2ef5a8a-fd37-43c6-97e4-cbbc729b60df) | 熊隊長按讚 | 165／168.1 | 94.36 | 依使用者按讚指定。 ⚠ BPM超±3，接入前須對時或確認容差 |
| `bgm_transform` | 首次變身劇情 | [B](https://suno.com/song/2c42a4d8-8c75-4fea-b5fc-35564dffe1e0) | Kevin | 150／140.2 | 15.96 | B 蓄勢至 drop 的轉折更適合變身；140.2 BPM 未達150，尚需對時調整。 ⚠ BPM超±3，接入前須對時或確認容差；先前用標題B作暫定參考；定案標題A後主題動機尚待比對；原始長度須按需求表剪輯/對時 |
| `bgm_talk` | 劇情對話 | [A](https://suno.com/song/2a7c9aba-ba66-4a48-a78a-59ec2068718b) | Kevin | 100／101.6 | 99.2 | A 溫暖乾淨電吉他、平緩和不搶台詞的人物對話氛圍。 |
| `bgm_victory` | 勝利短曲 | [B](https://suno.com/song/3ed583f1-355a-4ffe-9296-2ed494b94193) | Kevin | 150／148.8 | 12 | B 勝利感強、148.8 BPM更近150；12秒需剪成要求短曲。 ⚠ 先前用標題B作暫定參考；定案標題A後主題動機尚待比對；原始長度須按需求表剪輯/對時 |
| `bgm_defeat` | 戰敗短曲 | [B](https://suno.com/song/ededc302-8d89-4814-ac60-b8e3a7a485d5) | Kevin | 90／91.9 | 13.2 | B 的電吉他下滑音和喜劇感較合戰敗，13.2秒需剪至4秒。 ⚠ 原始長度須按需求表剪輯/對時 |
| `bgm_ending` | 結局過場 | [B](https://suno.com/song/64c0c996-c2ba-464b-ab8e-841a8e270138) | Kevin | 128／138.1 | 80 | B 明亮希望、情緒上揚更合男孩成熟的結局；138.1 BPM 與128差距需另處理，無法直接稱合格。 ⚠ BPM超±3，接入前須對時或確認容差；先前用標題B作暫定參考；定案標題A後主題動機尚待比對 |
| `bgm_credits` | 製作名單 | [B](https://suno.com/song/8d4b97cf-cbc0-49ce-ba90-ee7e79c05229) | Kevin | 140／140.4 | 122.4 | B 昂揚歡慶、尾奏持續和弦與鈸尾，適合片尾名單。 ⚠ 先前用標題B作暫定參考；定案標題A後主題動機尚待比對 |

## 後續處理給 Claude
1. 只取本表 37 個來源；`bgm_battle` 使用 1-1 的重試 A 備援。不得誤取原 A 或兩版皆接入。
2. 首批11首已下載 WAV 無損轉FLAC；其餘24首依下方排序等待使用者儲值。正式音檔先保持原樣。
3. 確認疑似人聲、七個節奏問題與六個主題依賴。長版保留母檔，輸出循環剪輯、短曲照秒數、整體響度與真鼓／電子律動適配，不需要重新生成就不扣點。
4. 音效 41 槽位（86 候選）使用者 00:31 指示由 Kevin 選適合的版本，41組已完成；另見 [音效選版與剪輯交接](AR093_sfx_selection.md)。音效不得混入原聲帶。使用者原聲及 Suno 既有保留項不可重壓。

## 下載授權與順序（給 Kevin）

使用者看過第一批 11 首清單後指示：「你抓吧。不夠我在除直」（除直＝儲值）。即同意使用現有下載額度，不夠時由使用者自己儲值。Claude 的工作環境沒有 Suno 登入，因此由有登入的 Kevin 下載。

**第一批 11 首（用現有額度，照順序）**

1. `bgm_title` [A](https://suno.com/song/8fc0b16e-fddb-4581-b847-8fe148a45e6c)
2. `bgm_talk` [A](https://suno.com/song/2a7c9aba-ba66-4a48-a78a-59ec2068718b)
3. `bgm_stage_1_0` [B](https://suno.com/song/6169907a-0f05-46fc-afae-5ff86bb2b396)
4. `bgm_stage_1_1` [重試A](https://suno.com/song/9f7eb800-9e62-4ae2-a44a-1aceb01dcad8)
5. `bgm_boss_folaidiKing` [A](https://suno.com/song/848bd65d-53e8-4901-b9df-a13e0fced2de)
6. `bgm_brave` [B](https://suno.com/song/6671090c-2046-4e48-85f2-9e5e1999fc7a)
7. `bgm_boss_qian` [B](https://suno.com/song/94912110-00c5-405c-b8f9-45b1b5d95823)
8. `bgm_boss_lan` [A](https://suno.com/song/b5e11316-1d23-4d9d-b03c-4383940bcb84)
9. `bgm_stage_2_1` [A](https://suno.com/song/ea7bb5ad-c468-417d-ad2b-de689f149c40)
10. `bgm_boss_midKing` [B](https://suno.com/song/0661711c-19c4-41fc-8b07-499c19858d8b)
11. `bgm_boss_guan` [B](https://suno.com/song/a2264fb9-d4c6-4cc5-9f2a-21ad90691141)

**第二批 24 首（等使用者儲值後）**

1. `bgm_stage_1_3` [A](https://suno.com/song/d79e9a82-3627-4425-9311-c279b5b5e015)
2. `bgm_stage_1_4` [B](https://suno.com/song/072ab29c-5e48-4df2-b562-b079308b5ae0)
3. `bgm_stage_2_2` [A](https://suno.com/song/d9f33729-fe82-42e0-ac3c-efdae7d29230)
4. `bgm_stage_3_0` [A](https://suno.com/song/47dbbdd5-43e6-41f5-b5f3-b5862d215761)
5. `bgm_stage_3_1` [A](https://suno.com/song/0a59d68a-ddf3-4fcc-8f63-7c7e04f77988)
6. `bgm_stage_3_2` [B](https://suno.com/song/4e4b7ea0-0232-43e5-88c9-a8645a78b9a0)
7. `bgm_stage_3_3` [A](https://suno.com/song/c09b71f4-c3f4-4643-b2af-0ca9018b5eb9)
8. `bgm_stage_3_4` [A](https://suno.com/song/bd616849-5f09-4a5f-a80f-83c1bb7d3d94)
9. `bgm_stage_3_5` [B](https://suno.com/song/0fc7c534-ce79-4bdb-b041-c304fc37ec3f)
10. `bgm_stage_3_6` [A](https://suno.com/song/4da6eb37-79fa-4ee0-9a23-f5e7fb5a1bf9)
11. `bgm_stage_3_7` [B](https://suno.com/song/8094c534-5064-463d-a29d-ec727f2a051d)
12. `bgm_stage_4_1` [B](https://suno.com/song/c0867be9-fef8-43c1-8194-20939606c66c)
13. `bgm_boss_qianBiz` [B](https://suno.com/song/564abe0a-94bb-4f08-a445-92085e423528)
14. `bgm_boss_lanMgr` [B](https://suno.com/song/71e4d544-8f2b-4468-9939-9a7af1172cc5)
15. `bgm_boss_kabanKing` [A](https://suno.com/song/1528a0ee-6a13-4ed6-bda2-6215eb51cc8e)
16. `bgm_boss_duo` [A](https://suno.com/song/b0c81ab0-13d8-4b4e-bdcd-2cbddf15cd02)
17. `bgm_boss_ganqiaoFull` [B](https://suno.com/song/f460d4b7-2fa1-4c9c-8402-aab1c1c35e44)
18. `bgm_boss_jiamangKing` [A](https://suno.com/song/09e50f67-00e9-43e5-ac40-d23a1138800d)
19. `bgm_boss_rage` [A](https://suno.com/song/a2ef5a8a-fd37-43c6-97e4-cbbc729b60df)
20. `bgm_transform` [B](https://suno.com/song/2c42a4d8-8c75-4fea-b5fc-35564dffe1e0)
21. `bgm_victory` [B](https://suno.com/song/3ed583f1-355a-4ffe-9296-2ed494b94193)
22. `bgm_defeat` [B](https://suno.com/song/ededc302-8d89-4814-ac60-b8e3a7a485d5)
23. `bgm_ending` [B](https://suno.com/song/64c0c996-c2ba-464b-ab8e-841a8e270138)
24. `bgm_credits` [B](https://suno.com/song/8d4b97cf-cbc0-49ce-ba90-ee7e79c05229)

**先不下載**

- `bgm_stage_1_2`：先在 Suno 上實聽兩版，確認沒有真人聲再下載。
- `bgm_boss`：每個魔王都有自己的曲子或關卡曲，這首在遊戲裡幾乎不會播到。

**規則**

- 每首只下載一次 WAV，無損轉成 FLAC，不剪輯、不調音量。檔名 `AR093_<槽位>_<版本>.flac`，放在 `02_brave_guy/assets/source/audio_v2/music/`。
- `bgm_brave` 下載前先實聽；有真人聲就跳過並回報，名額給第二批第一首。
- 不重新生成、不代為購買額度、不覆蓋正式檔、不 force push。完成後回報提交編號與剩餘額度。
- 之後的循環剪輯、對時、音量統一與接入由 Claude 處理，先做預覽版給使用者試聽。


## 第一批母檔交付（2026-12-26 00:49）
首批依序11首均成功。下載額度 11→0，生成點9329、Visuals599未變，不代購。母檔 48kHz、16-bit、立體聲 FLAC，共125,907,486 bytes，與原WAV解碼後 PCM SHA256逐樣本一致，未剪輯、調音量、重取樣或覆蓋正式檔。bgm_brave B 下載前以 Suno 全曲聆聽 0:00–1:37 再確認無可辨真人聲、吟唱、人聲切片（信心中等，先前聆聽亦未辨識真人聲），故照原順序下載、不挪用第二批名額。Git 提交 `65f84095f7320d6b49e3ff727929f0948690ae13` 11個FLAC及 `music/download_batch1_qa.json` 共12新檔，遠端逐項讀回核對原始檔名。`music/takes.json` 更新已下載母檔及sha對應 `db39a46`。第二批24首尚未下載、等隊長儲值；1-2籃球場及一般魔王維持先不下載。Claude 可讀第一批母檔與QA進行後續剪輯、循環及預覽版接入。

2026-12-26 00:54 使用者最新決定「儲值太貴了 等下個月吧」「能上的先上」。不再儲值，第二批24首延至 Suno 自然續期（帳戶目前顯示 2027-01-11 13:16 台灣時間，屆時再核對下載額度）。先處理已下載11首可用版本的循環、響度、編碼和接入；維持原稿不動，缺額的其他曲與未下載音效保留現行正式檔，不重生、不新增付費。


## 先上可用配樂（2026-12-26 01:03）
依最新指示「能上的先上」，先完成 11 首母檔的響度／峰值／格式／起音／循環候選測試，不改原始 FLAC。8 首相似度較高的循環候選（9槽，包括1-1及 bgm_battle備援共用）已發布到預覽 manifest `02_brave_guy/assets/manifest_ar093_batch1_preview.json`，commit `19ac052efb5242116775a0616e0acdcbe0aea001`，16個OGG／MP3檔、預覽manifest、QA與mapping共19新增檔。候選：標題、1-1、勇氣爆發、黑森林、佛賴弟王、錢大姐、藍教頭、特大隻悶幹譙。三首宿舍、冠老闆、劇情對話循環音樂接點仍不確定，保留舊曲；所有未下載槽位及音效也保持既有狀態。所有11首測量符合 -13±1 LUFS、≤-1dBTP、48k stereo及首音≤20ms；8首OGG與MP3均通過自動數值QA，尚需實際三次循環聆聽確認音樂接點，不宣稱耳聽已驗證。原正式 `assets/manifest.json` SHA c0390d1 不變，不改程式、模型、玩法、原始音檔或扣點。[預覽試玩](https://littlebow11549.github.io/games/02_brave_guy/play.html?manifest=assets%2Fmanifest_ar093_batch1_preview.json&dev=all)；Claude 接手以 `assets/records/ar093_batch1_runtime_qa.json` 和 `ar093_batch1_runtime_mapping.json` 驗實機三循環後再照使用者認可接正式預設。第二批待2027-01-11方案自然更新，不儲值。

2026-12-26 01:08 正式站 GitHub Pages 預覽驗證：Deploy site run 51819172055 success；預覽 manifest、play.html 皆 HTTP 200，9個槽位指向8首、全部16個OGG/MP3 HTTP200且Content-Length與候選一致。Chrome評測模式實際完成載入、選關1-1、選角勇氣超人、跳過對話進入戰鬥，音樂載入提示消失、暫停成功。此為瀏覽器流程測試，系統錄音能力不可用，未實聽三輪循環或手機真機。保留正式manifest SHA c0390d1，未覆蓋原曲。網址含 `?manifest=assets%2Fmanifest_ar093_batch1_preview.json&dev=all&v=19ac052`。
