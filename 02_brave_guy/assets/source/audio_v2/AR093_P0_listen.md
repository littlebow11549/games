# AR-093 P0 試聽清單（2026-12-25）

狀態：原始 Suno 候選，未選版、未下載母檔、未壓縮、未接入遊戲。每種實際兩版；首批先扣 46 生成點（8 音樂、6 音效），已核對剩餘 9749 生成點、11 下載額度不變。僅核准這個生成上限。光束持續與完美閃避需要另確認 4 點。

## 音樂
| 槽位 | 目標 BPM | A 版（秒／實測 BPM） | B 版（秒／實測 BPM） | 初步QA |
|---|---:|---|---|---|
| bgm_title | 138 | [A](https://suno.com/song/8fc0b16e-fddb-4581-b847-8fe148a45e6c) 93.48／139.1 | [B](https://suno.com/song/be31e6e0-d972-481b-8bf1-41adf636a16d) 94.92／138.6 | 速度合格；仍須實際對聽循環與混音 |
| bgm_stage_1_1 | 145 | [A](https://suno.com/song/49541ac8-ee68-476d-93b2-41ecae27901a) 96／149.8 | [B](https://suno.com/song/fbcaf41c-32b3-4aaa-a7da-1ac8a2ce4715) 98／148.1 | 兩版超過±3，不定案 |
| bgm_boss | 150 | [A](https://suno.com/song/14c48863-86e4-4d41-8cf6-adae931ca60b) 99.6／150 | [B](https://suno.com/song/96dc1304-9788-43e6-bb26-9bec86d96f38) 95.56／149 | 速度合格；仍須實際對聽循環與混音 |
| bgm_brave | 160 | [A](https://suno.com/song/1795f56a-c447-44db-8ea8-948eb17b011a) 98.4／160.1 | [B](https://suno.com/song/6671090c-2046-4e48-85f2-9e5e1999fc7a) 97.2／162 | 速度合格；仍須實際對聽循環與混音 |

Suno 分析與聆聽代理對標題 A/B、Boss A、變身 A/B 未聽出真正人聲；兩個聲音分類器對部分 synth 音色判定不一致，使用者試聽與正式聲音 QA 必須複核。4 小節主題尚未選定，其他候選沒有引用標題原音；不聲稱同一旋律。第一關 A 149.8、B 148.1 超過 145 ±3；依單須先報價再重生（1次 10 點），不擅自加扣。

## 音效
| 槽位 | 目標秒數 | A 版（原始秒數） | B 版（原始秒數） | 初步QA |
|---|---:|---|---|---|
| transform_charge | 2.64 | [A](https://suno.com/song/cb044532-5e24-431a-9741-dc5a435d97aa) 3.92 | [B](https://suno.com/song/5abe518d-e426-43a3-aa85-0aa54798a6f0) 5.16 | 偏提示音／電子音，未達爆發感，不可直接接入 |
| transform_done | 1.44 | [A](https://suno.com/song/14944c7c-5678-4e60-8bdf-4fe42b8b5a4c) 5.2 | [B](https://suno.com/song/a241e844-a92d-4e5a-8ec8-f21c1075e72d) 7.2 | 偏提示音／電子音，未達爆發感，不可直接接入 |
| quake | 1.04 | [A](https://suno.com/song/5e9657d2-3cf1-4a06-8204-aff99312c7f9) 8.72 | [B](https://suno.com/song/1ce0461a-89e4-4ca7-a39f-b0b547103c06) 7.6 | B 音色較合，0–1.04秒剪輯候選 |

本輪未下載，因此尚未實際剪輯、波形量測、比較保留音檔或調整響度；使用者選版後才下載，並遵守下載點數確認。各版本提示詞、連結、日期、聲音分析及選版欄見 music/takes.json、sfx/takes.json。保留已認可使用者音檔，不改音色、不再壓縮；正式遊戲待 Claude 接入預覽、使用者核准。
