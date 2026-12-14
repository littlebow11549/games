# 《無盡之戰》月璃與海瀾迷宮 3D 動作｜20261214a9heroes

基準：相柳動作版 4f683a5（a8xiang）。本批原生 65 骨、2K GLB、角色比例與遊戲接口皆不變，只把既有同角色動作的旋轉曲線轉接到核定模型。原素材保留，不扣生成點數。

- 月璃（2-1 和 2-2）使用 assets/runtime/models/model04-maze-actions.json：idle、run、chop、day_shield、night_veil、revive_prayer、hit_to_body_01、football_save。對應站立、跑、普攻、白晝護盾、夜幕結界、奇蹟、受擊、閃避。
- 海瀾（2-2 玩家）使用既有 model05-locomotion.json 的 idle、run，以及 model05-maze-actions.json 的 shoot、tide_cast、tide_glide、hit_to_body_01、football_save。對應遠程普攻、潮步、滑翔、受擊、閃避。2-1 燈塔護送仍只用原 idle。
- 海瀾「文鰩潮嘯」以及未對應的換人、合力等動作沿用原演出，沒有硬套錯誤動作；新動作檔讀不到，也會回退。戰鬥效果、判定、技能時間、敵 AI、決戰 2D、音樂和劇情不變。
- Chrome WebGL 在 844×390／390×844 橫直式測實際按鍵與原演出回退，另逐張檢查 45 個動作取樣及腳底貼地。實體手機與完整正常通關另驗。
- 開發候選 3a47f2f，正式分支 claude/fervent-ride-4h0vjm；發布後核對公開版本與兩個動作檔。
