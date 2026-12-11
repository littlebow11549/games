# 《無盡之戰》AR-048 舊庫配對
依活躍分支的 AR-048 單及 `03_endless_war/data/audio-catalog.json` 核查 54 個事件／121 變體；本包交付 **38 個事件、85 檔**，其餘逐項列於 `03_endless_war/assets/records/endless_war_ar048_reuse_coverage.csv`。可供音訊部試聽，尚未接遊戲／上線。沒有花點數、沒有碰 AR-045 配樂。未從 Seal Online、其他商業作品或來歷不明的舊包再利用任何取樣。

來源為《勇氣超人》2026-11-15 歸檔原創 DSP 母帶，固定版本 d2e2d07d1d377b809bc18d6a6068230f2a2bb27a：依照原始權利紀錄所載無外部採樣。每個檔在 `endless_war_ar048_sources.csv` 有所有原始 WAV URL、原紀錄、固定種子與混音素材層；不是把既有熱門遊戲音效更名。舊音效的選材與原始權利依據可由該欄重查。交付為編輯候選，並非每項都已證明達到總監的聽感（例如「朱厭戰鼓」由舊重砸音重新排列，非真實太鼓錄音）。

技術自檢：全部 44.1 kHz／16-bit／mono WAV，聲長等於 catalog，重新解碼量測峰值、整合響度與起頭；真峰值 ≤ -1 dBTP、響度 ±2 LU、起音 ≤10 ms（-49 dBFS 門檻）。短於 410 ms 的檔案，響度量測時補零至 410 ms 才有 EBU 400 ms 視窗；原檔無額外補零。成品以 catalog 的完整變體檔名交付。三環境長循環未用不適合的舊波形頂替。

試聽順序在 `03_endless_war/assets/records/endless_war_ar048_preview_timing.csv`；請在兩關實際遊戲內依觸發 ID 檢查音效音色與辨識、疊音、BGM 遮蔽、手機揚聲器；適合的才轉 runtime OGG。尚缺 16 項（主要是獸吼、濕吐息、環境與液壓）；未因配對不足自動生成或付費。
