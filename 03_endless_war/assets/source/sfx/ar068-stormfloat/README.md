# AR-068 雷暴浮城 3-1　五個環境音效候選

狀態：五項原創候選音效完成、待試聽認可；未套入遊戲、未上線。需求單 docs/art-requests/2026-12-25_endless-war_stormfloat.md 已明確免交模型和地板，不重製。五檔均為 WAV 48,000Hz、單聲道、PCM 16bit；原始合成分層另存 float32 NPZ 與可重跑 Python 原稿。

## 交付清單

| 檔名 | 秒數 | 內容 | 峰值 dBFS | RMS dBFS |
|---|---:|---|---:|---:|
| sfx_env_thunder_near.wav | 2.8 | 近雷：數段裂雷、支線破裂、重低頻翻滾、雷雲延響 | -2.80 | -17.63 |
| sfx_env_thunder_far.wav | 2.8 | 遠雷：低通悶響，柔和進音，遠方斷續滾動 | -9.80 | -24.88 |
| sfx_env_train_pass.wav | 3.0 | 高速電力列車：鐵軌振動、動力低鳴、車輪碰擊、風壓與多普勒效果 | -4.50 | -22.25 |
| sfx_env_train_bell.wav | 1.5 | 號誌鈴：週期兩響、鑄金屬殘響、機械撞擊；整段無縫循環 | -7.20 | -21.60 |
| sfx_env_gust.wav | 1.5 | 一陣強風：低頻氣流、石壁邊緣湍流、高頻空氣摩擦、自然消退 | -6.00 | -20.15 |

## 技能與查重

- 已讀共用技能庫 threejs-audio-generator 與 E32 2026-12-22-library-sound-sources、NOTES N07：先查已有資產、避免重工、單次 cue 與循環分流、原稿／授權與檢核可追溯。採用 E32 查來源、格式、對照及權利驗證；未接入正式遊戲事件，因此未冒稱遊戲對時檢驗。ElevenLabs 或其他外部服務不使用，無付費授權。
- 查 branch claude/fervent-ride-4h0vjm 無盡之戰 source/sfx (191 項)、runtime/audio/sfx (139 項) 及 ar048-candidate-qa、suno-cinema、cinema 子目錄，無五個指定檔名；已有 cinema bell.mp3、bell_long.mp3、bell_short.mp3，並非本單的鐵路號誌 1.5 秒循環，不覆蓋。記憶水晶 source/sfx 無同類名；勇氣超人指定 source/sfx 路徑回 404。本次 iCloud Sound 未掛載、CMS 不同專案未作完整音源盤點，不把查不到當成沒有。
- Sound 原生生成工具不在當前可用工具中，採用 Python NumPy/SciPy 原創程序化噪聲、物理參數與金屬共振合成；不讀取或下載任何外部實錄／第三方音檔、不重製音樂，無服務費。來源為本次原創合成腳本及隨機種子 20261225068，沒有外部音檔的授權義務，可用作使用者遊戲原稿。程式依賴 NumPy、SciPy；未另外夾帶依賴程式碼。

## 品質與工程檢核

- 五個輸出 WAV 逐一重新解碼核實格式及精確取樣數；每檔 0 clipping samples，DC 平均接近 0。ffmpeg loudnorm 只測量，未做輸出強制響度混壓；true peak 分別 -2.80、-9.80、-4.49、-7.18、-5.93 dBTP。
- 近雷 power-weighted spectral centroid 約 182.6Hz、遠雷 75.4Hz；遠雷比近雷低 7.24dB RMS，確實有高頻衰減及音量距離差。列車以 44.4m/s 通過、11m 側移距離調整多普勒並變動衰減；未宣稱使用真實火車實錄。
- 號誌鈴 72,000 samples，循環點 0（含）至 72,000（不含），以圓形卷疊保留前周期殘響，再選取零交叉附近作起點。實測邊界振幅差 -0.001831，-54.75dBFS，低於檔內取樣差 99 百分位（0.042236）。啟動樣點 -0.000610，無明顯突變的數值證據。實際連接三次已在試聽檔中；使用連續 AudioBufferSourceNode.loop，loopStart 0，loopEnd 1.5，不應使用循環前後停頓。
- 其他四個一次性音效首尾取樣 0，自然收尾；各自的最後 50ms RMS 低於 -67dBFS。validation_manifest.json 附 SHA-256、逐檔聲學量測及合聽時間碼。附 qa_waveforms_spectrogram.png 為解碼後波形與頻譜檢查。
- 合聽 WAV 已編排原本相對響度，不含語音、音樂或新音效，試聽環境與模型無音訊輸入能力：透過音訊工具嘗試讀取但未能實際聽辨，故只報客觀解碼／波型／頻譜檢驗，請使用者主觀試聽及後續手機揚聲器驗收。

## 合聽時間碼（另附 AR068_環境音_依序試聽.wav，16.68 秒）
0.00 近雷；3.32 遠雷；6.64 列車高速通過；10.16 號誌鈴（三次無間隔循環）；15.18 強風。其餘相鄰音效間有 0.52 秒空白，不影響原稿。

## 保存與接手

此 ZIP 解開後五個 WAV 與源稿可歸檔到 03_endless_war/assets/source/sfx/（依中央現有分類，不接 runtime、不改任何腳本）。synthesize_ar068.py 為可重跑腳本；source_layers_float32.npz 包含 16 個無損浮點分層，鍵名為原稿名__分層用途，所有同名檔各 stems 相加即解碼前混合結果。例：安裝 numpy、scipy 後執行 python synthesize_ar068.py /path/to/out。已保留所有 WAV SHA-256，原檔不變更。先請使用者試聽，再由中央選用、對時、整合、驗證。
