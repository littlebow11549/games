# AR-093 勇氣超人｜41 個音效選版及剪輯交接（2026-12-26）

- 使用者 00:31：「音效不用整理。你選適合的就行」。不需使用者按讚；音效不放原聲帶。母檔仍在 Suno，86 個原始候選保留，不再生成或扣點。
- 41 槽位選出 41 個唯一來源。5 個首輪已有聆聽紀錄（含兩組重試）；其餘36槽/72原始候選由 Suno 聆聽分析比較聲音內容、瞬態、尾音、是否混有音樂人聲。所有 41 個選定 ID、URL 與分析存入 `sfx/takes.json`（提交 `81daf02209b6470d653dc4daecd72a9ad21a7529`）。下列裁切範圍只是聆聽估算，尚未下載、實剪、量測或驗證循環。
- 原聲帶 [37 首音樂](https://suno.com/playlist/f71cfdeb-8248-4d95-8e16-90d5ad2503fb) 只含音樂，已去 A/B、重試後綴。使用者 00:37 要求移除音效試聽歌單，已將該歌單移至垃圾桶；86個候選音源保留在 Suno 曲庫，不須使用者整理。
- 傷害 A 混人類呻吟、combo_50 A 混音樂和疑似人聲、combo_10 B 背景音樂、罪惡感裂開 A 混多次破裂/尖音，均排除。挑選 `hurt` B、`dialog_next` B、`tf_glove` B 為較佳但仍需確認；`transform_charge`、`beam_loop` 等剪輯及音質重點見表。禁止使用不明來源或替換使用者原音。

| 槽位 | 用途 | 選版 | 原長(s) | 目標(s) | 起–迄（估算秒） | 需確認 |
|---|---|---|---:|---:|---:|---|
| `transform_charge` | 變身蓄力 | [重試A](https://suno.com/song/4717f079-82c7-45d6-8861-92d2844d599a) | 5.2 | 2.64 | 0.00–2.64 | 仍帶鈴音，需確認實際聽感與保留音效同質。 |
| `transform_done` | 變身完成 | [重試B](https://suno.com/song/4b0d227b-156f-4ef8-9150-c67e86709776) | 12.44 | 1.44 | 5.40–6.84 | 剪輯位於長原始音檔內，核對起點、爆發與尾音。 |
| `quake` | 氣功震地 | [B](https://suno.com/song/1ce0461a-89e4-4ca7-a39f-b0b547103c06) | 7.6 | 1.04 | 0.00–1.04 | 下載後核對瞬態及尾音 |
| `beam_loop` | 光束持續 | [B](https://suno.com/song/71033bd2-cb29-437b-8f74-a15fd0f4e835) | 5.4 | 2.6 | 0.00–2.60 | 循環必須做零交叉、接縫與長時間反覆播放驗證。 |
| `dodge_perfect` | 完美閃避 | [A](https://suno.com/song/2a63e05b-2a5b-4e0c-b7f9-dca8eb6fa843) | 2 | 0.6 | 0.00–0.60 | 下載後核對瞬態及尾音 |
| `dodge` | 閃避 | [A](https://suno.com/song/8258bac8-0cc6-4ec2-97b0-6a93f883c5be) | 2 | 0.4 | 0.05–0.45 | 下載後核對瞬態及尾音 |
| `hurt` | 主角受傷 | [B](https://suno.com/song/baf62232-596b-4aca-b59c-91594e1864f8) | 3.6 | 0.55 | 0.05–0.60 | A 含人類呻吟排除；B 金屬尾響較重，須確認近身受擊不違和並處理尾音。 |
| `beam_hit` | 光束命中 | [B](https://suno.com/song/c8100ada-bcbc-4c8d-8ca5-969839434ac2) | 2 | 0.14 | 0.00–0.14 | 下載後核對瞬態及尾音 |
| `wave` | 新敵人波次 | [B](https://suno.com/song/98b32485-e753-4832-b693-2f5b5db25b13) | 2 | 1.04 | 0.00–1.04 | 下載後核對瞬態及尾音 |
| `combo_10` | 10連擊提示 | [A](https://suno.com/song/a2a4445a-ab02-4690-85be-05cb61b75d7d) | 4.76 | 0.63 | 0.00–0.63 | 下載後核對瞬態及尾音 |
| `combo_50` | 50連擊提示 | [B](https://suno.com/song/ffaa499a-9478-49e8-9ff0-c0d3cf862204) | 3.84 | 0.84 | 0.00–0.84 | 下載後核對瞬態及尾音 |
| `revert` | 解除變身 | [A](https://suno.com/song/723824b5-7661-449e-afa4-23cb2867935d) | 3.2 | 1.04 | 0.00–1.04 | 下載後核對瞬態及尾音 |
| `guilt_tick` | 罪惡感累積 | [A](https://suno.com/song/7793d7e5-04a0-4a18-aa3b-123bf7b0cfaa) | 3.2 | 0.4 | 0.00–0.40 | 下載後核對瞬態及尾音 |
| `guilt_crack` | 罪惡感裂開 | [B](https://suno.com/song/a244ce1e-8cac-4784-92b6-dfd288f60b20) | 4.4 | 0.6 | 0.00–0.60 | 下載後核對瞬態及尾音 |
| `guilt_burst` | 罪惡感爆發 | [B](https://suno.com/song/b13886e0-14f8-4832-a217-75996c5704e8) | 4.4 | 1.2 | 0.20–1.40 | 下載後核對瞬態及尾音 |
| `spawn` | 敵人登場 | [A](https://suno.com/song/ccdc474e-222e-4cfe-92bf-1754944603a9) | 2 | 0.55 | 0.25–0.80 | 下載後核對瞬態及尾音 |
| `enemy_fly` | 敵人被打飛 | [A](https://suno.com/song/2ebb770c-15f7-455e-bad7-e8972ebeb0c4) | 2 | 0.63 | 0.00–0.63 | 下載後核對瞬態及尾音 |
| `mask_off` | 面具脫落 | [A](https://suno.com/song/7911218e-189d-4c43-8752-7ab23535e38c) | 2 | 0.44 | 0.00–0.44 | 下載後核對瞬態及尾音 |
| `enemy_shot` | 敵人射擊 | [A](https://suno.com/song/8f9c569b-90bf-477a-837c-48087a2af2fa) | 2 | 0.44 | 0.00–0.44 | 下載後核對瞬態及尾音 |
| `junxiong_pop` | 俊雄冒出 | [A](https://suno.com/song/9bc66bb3-1f8b-4ca9-9fbd-4d86ff2159e5) | 2 | 1 | 0.00–1.00 | 下載後核對瞬態及尾音 |
| `dialog_next` | 點選下一句對話 | [B](https://suno.com/song/93f17721-9115-43e0-ac5d-b7370585964c) | 2 | 0.09 | 0.02–0.11 | 原檔有其他獨立事件；只抽取9/100秒的乾淨紙筆聲，波形核對。 |
| `punch_clock` | 打卡機 | [B](https://suno.com/song/c72ea110-3308-4c00-b2d8-4183a33d06db) | 2.72 | 0.4 | 0.00–0.40 | 下載後核對瞬態及尾音 |
| `bubble` | 對話氣泡 | [B](https://suno.com/song/38970a6d-fafa-423a-a29e-dec643eed3a4) | 2 | 0.4 | 0.00–0.40 | 下載後核對瞬態及尾音 |
| `pan_fly` | 甩鍋飛行 | [B](https://suno.com/song/0e9684bd-e4ab-40f6-b9df-e97064378cea) | 2 | 0.5 | 0.00–0.50 | 下載後核對瞬態及尾音 |
| `pan_hit` | 甩鍋命中 | [B](https://suno.com/song/98f6bba7-357f-4640-bb6b-e7bd45b172e2) | 2 | 0.55 | 0.05–0.60 | 下載後核對瞬態及尾音 |
| `chips` | 籌碼 | [A](https://suno.com/song/9460cdf4-a547-4565-b7f8-6f2cdc9bd430) | 2 | 0.8 | 0.20–1.00 | 下載後核對瞬態及尾音 |
| `whistle` | 哨聲 | [B](https://suno.com/song/d96bf39d-3417-455d-925f-8613f6f537b2) | 2 | 0.63 | 0.00–0.63 | 下載後核對瞬態及尾音 |
| `fan` | 扇動 | [A](https://suno.com/song/1ae0fea2-0691-4dc6-af7a-7e9047bdfc66) | 3.16 | 0.73 | 0.00–0.73 | 下載後核對瞬態及尾音 |
| `pie` | 畫大餅 | [A](https://suno.com/song/b1ad98d4-8eee-4237-ae4d-cee8473c857e) | 2 | 1.23 | 0.15–1.38 | 下載後核對瞬態及尾音 |
| `folaidi_tick` | 佛賴弟出場滴答 | [A](https://suno.com/song/83f69200-e0d9-4ad8-934f-63c23f5b8a0d) | 3.6 | 0.5 | 0.00–0.50 | 下載後核對瞬態及尾音 |
| `folaidi_flicker` | 佛賴弟出場閃爍 | [A](https://suno.com/song/625d263a-1ac8-4fc3-ad1b-54569f6b238c) | 2 | 0.55 | 0.05–0.60 | 下載後核對瞬態及尾音 |
| `folaidi_rise` | 佛賴弟出場升起 | [B](https://suno.com/song/26d6dfff-a628-4400-a623-3292daa9cc40) | 4.8 | 1.23 | 0.50–1.73 | 短裁可能截掉較長漸升，與分鏡對時確認。 |
| `folaidi_reveal` | 佛賴弟現身 | [A](https://suno.com/song/2673a25d-598f-4f57-aff4-50e361110f7e) | 2.36 | 1 | 0.00–1.00 | 下載後核對瞬態及尾音 |
| `tf_stars` | 變身分鏡星光 | [B](https://suno.com/song/79b8dcd3-f07a-4386-9d07-a33b04aff179) | 2.8 | 1.65 | 0.00–1.65 | 下載後核對瞬態及尾音 |
| `tf_silhouette` | 變身分鏡剪影 | [A](https://suno.com/song/32eb8342-2ed2-400e-b62d-c726a8836dab) | 3.6 | 1.6 | 0.00–1.60 | 下載後核對瞬態及尾音 |
| `tf_glove` | 變身分鏡手套 | [B](https://suno.com/song/743d8bfc-f454-49cc-8335-7bbc4bc52b90) | 2 | 0.94 | 0.00–0.94 | B 為扣環聲，皮革拉伸偏少；與手套畫面對時及質感檢查。 |
| `tf_knee` | 變身分鏡護膝 | [B](https://suno.com/song/a24088fc-bbe9-4731-b1de-ac5bdb08a144) | 2 | 0.94 | 0.05–0.99 | 下載後核對瞬態及尾音 |
| `tf_jacket` | 變身分鏡外套 | [A](https://suno.com/song/ce6ee783-9133-473d-a59c-6a65836683ec) | 2 | 0.94 | 0.25–1.19 | 下載後核對瞬態及尾音 |
| `tf_hair` | 變身分鏡頭髮 | [B](https://suno.com/song/1fcea0eb-0ff3-4710-96e2-2b888021747e) | 2.8 | 0.9 | 0.70–1.60 | 下載後核對瞬態及尾音 |
| `tf_scarf` | 變身分鏡圍巾 | [B](https://suno.com/song/3836cb95-9253-46dd-a96f-8d7f09f507d6) | 2 | 0.94 | 0.25–1.19 | 下載後核對瞬態及尾音 |
| `tf_pose` | 變身分鏡定格 | [A](https://suno.com/song/8a1f881e-91af-474c-874d-4802c802242c) | 2.8 | 1.65 | 0.00–1.65 | 下載後核對瞬態及尾音 |

## 接手流程
1. 先確認下載費用。原聲帶 37 首及這 41 組共78個選定來源；現有 Suno 下載額度 11，不能假定可免費全部下載；不擅自扣點。
2. 母檔存 `audio_v2/sfx/`，保留原檔，再從建議範圍微調至目標秒數。實際寫入 `selected_edit`、WAV/OGG 對照、峰值、響度與來源版本。不誤把長原稿直接當 runtime。
3. 與同款已保留原音對聽銜接、快速連播及場景對時；文字不等同實際驗音。連續光束 `beam_loop` 須驗無縫循環，不能單以截取推定。別覆蓋已核准使用者音檔、既有 Suno 檔或遊戲程式。Claude 接入測試版後使用者認可才替換正式。
4. 同名別名依原需求（例 transform_done/skill、enemy_shot/shoot）重用，不增加生成。
