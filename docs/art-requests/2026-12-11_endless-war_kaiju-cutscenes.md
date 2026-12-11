# AR-049 無盡之戰：巨獸決戰過場動畫（即夢）

- 狀態：待製作（使用者）
- 需求對象：使用者／即夢
- 依據：[巨獸決戰玩法規格](../../03_endless_war/KAIJU_BATTLE.md)、AR-043 對峙主視覺與起始幀（GPT 交）、設定圖 sheet07／sheet19（巨靈畢方）與各巨獸設定圖
- 交付路徑：`03_endless_war/assets/source/video/kaiju/`（GitHub 網頁上傳單檔 ≤25MB；超過請放 Dropbox 給連結）

## 共同規格
| 項目 | 規格 |
|---|---|
| 畫面 | 橫式 16:9，1920×1080（即夢最高可用即可，不要放大）；側視，玩家方在左、巨獸在右 |
| 長度 | 小招 3～4 秒；大招 5～8 秒；其他 3～5 秒 |
| 格式 | MP4（H.264），24 或 30fps；**不要配樂、不要字幕或文字**（聲音由遊戲放） |
| 首尾 | 第一幀與最後一幀回到對峙站位（用 GPT 給的起始幀），遊戲才能無縫切回即時畫面 |
| 畫風 | 少年漫畫動畫風，青銅主題；巨獸比高樓還大，人車極小 |
| 檔名 | `endless_war_kcut_<角色>_<動作>.mp4`（下表） |

## 清單（先做第 1 場，共 14 支；其餘等第 1 場試玩確認後再做）
| 優先 | 檔名 | 內容 |
|---|---|---|
| 1 | `kcut_bifang_small` | 巨靈畢方小招：火羽衝擊 |
| 1 | `kcut_bifang_big` | 巨靈畢方大招：焚天烈焰 |
| 1 | `kcut_bifang_rage` | 畢方暴走：火焰轉為白熾，獸化加深 |
| 1 | `kcut_bifang_reflect` | 完美反彈：以火翼擋下並反擊 |
| 1 | `kcut_bifang_win` | 勝利：畢方振翅長鳴 |
| 1 | `kcut_bifang_lose` | 敗北：畢方倒地，火焰熄滅成衛焰身影 |
| 1 | `kcut_zhuyan_intro` | 朱厭登場對峙（白首赤足、丹紅獸核） |
| 1 | `kcut_zhuyan_small` | 朱厭小招：投擲巨石 |
| 1 | `kcut_zhuyan_big` | 朱厭大招：赤足震城 |
| 1 | `kcut_zhuyan_rage` | 朱厭暴走 |
| 1 | `kcut_zhuyan_down` | 朱厭被擊倒，回復人身（銜接 CG06） |
| 1 | `kcut_support_baizhi` | 白芷支援：狐火回復（2～3 秒） |
| 1 | `kcut_support_shenting` | 沈霆支援：落雷打斷（2～3 秒） |
| 1 | `kcut_support_yueli` | 月璃支援：日月護盾（2～3 秒） |
| 2 | 相柳、夔、狍鴞、燭龍、藏鏡者各 5 支 | intro／small／big／rage／down |
| 2 | `kcut_divine_*` 6 支 | 鏡淵一戰的神焰・畢方版：small／big／rage／reflect／win／lose |
| 2 | `kcut_support_hailan`、`kcut_support_shipo` | 海瀾延時、石破鐵壁 |

即時畫面處理、不需要動畫：待機、蓄力、受擊、防禦成功、鬥氣對拼。

收檔後中央量測長度、首尾幀、解析度，壓成網頁用檔再接入。
