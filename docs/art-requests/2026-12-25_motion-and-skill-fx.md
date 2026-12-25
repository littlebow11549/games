# AR-074 全角色動作與技能特效重製（總單）

- 狀態：**小巴 `idle`／`joy_big`／`slash` 三段代表動作已交影片待檢查（表情仍需精修），其他角色依序等代表樣通過**
- 範圍：四款正式遊戲與小巴隊長新篇的所有角色。造型、模型、數值、玩法都不變，只換動作與特效
- 分工：GPT 做角色動作與第 6 節特效貼圖；Claude 做特效程式、對時、接進遊戲
- 付費：無。需要 Tripo 或其他付費服務時先停，由使用者決定
- 設計調用：技能庫 game-feel（事件分級）、character-clips（基準姿勢決定全套、依體重調節奏）、character-review（以遊戲鏡頭與實際大小驗收）、threejs-aaa-vfx-builder；筆記 N06 角色先反應、N07 音效對準接觸格、N12 粒子上限

## 1. 為什麼重做
- 動作：身體幾乎不動，只動手。實測小巴隊長 13 段，脊椎最多轉 5°；被爆炸震退時身體只移 1 公分。起手與收尾不明顯，輕重分不出來。
- 特效：多半是圓圈、直線、方片，和角色能力無關，角色也沒有「出招」的樣子。

## 2. 共同標準

**動作**
| 項目 | 要求 |
|---|---|
| 結構 | 起手、出力、停頓、收尾四段都看得出來。出力最多 3 格，命中後停 2 到 4 格再收 |
| 身體 | 力量由腳、腰、肩傳到手；不能只有手在動。重心要真的移動 |
| 體重 | 小型與敏捷角色起手短、收尾快；大型角色起手長、落地有下沉。不要共用同一段動作改名 |
| 跟隨 | 頭髮、衣襬、耳朵、尾巴、武器比身體晚 2 到 4 格 |
| 個性 | 每位角色的待機、跑步、勝利要能只看剪影就認出是誰 |
| 名稱與長度 | 動作名稱、總長度照附錄；命中時間照現有動作出力那一格，程式靠它判定。覺得不對就在交付紀錄提出，不要自行改 |
| 骨架 | 沿用現有骨架與網格，不重新生成模型。腳不滑、手腕不翻折、衣物不穿插 |
| 格式 | 24 或 30 fps，原地播放，循環首尾同姿勢。`.glb` 只含骨架與動作也可以，另存 `.blend` 原稿 |

**特效**
| 項目 | 要求 |
|---|---|
| 因果 | 角色身上先亮，能量離手，再到命中點。三段接得起來 |
| 分級 | 普攻小、技能中、大招大。小招不准蓋住畫面，大招不超過 1.2 秒 |
| 形狀 | 用角色專屬的形狀說話（水晶、火羽、雷槍、狐火），不要只有圓圈和光點 |
| 層次 | 白色核心、主色、深色外緣三層。敵方攻擊統一偏紅並有預警，不和我方混淆 |
| 退場 | 收得乾淨，0.3 秒內淡出，不留整片白霧 |
| 無障礙 | 「減少動態」「關閉閃光」開啟時仍看得懂結果 |

## 3. 代表樣（依序做，每個通過後才做下一批）
| 順序 | 角色 | GPT 交付 | Claude 交付 |
|---|---|---|---|
| 1 | 小巴隊長 | 依 [AR-066 第 14 節](2026-12-24_3d-characters.md)修正表情，重做 `idle`、`joy_big`、`slash` | 發光特效第二版樣本已完成，待使用者看：[交接](../handoffs/2026-12-25-pug-crew-glow-fx.md)，網址加 `?fx=new` |
| 2 | 勇氣超人 | `Idle`、`Run`、`Punch_L`、`Punch_R`、`Courage_Dash_Punch`、`Super_Courage_Beam` | 勇氣衝拳、超勇氣波 |
| 3 | 衛焰（無盡之戰） | 待機、跑步、火拳連擊三段、爆炎衝刺、畢方焚天 | 同左兩招的火羽特效 |
| 4 | 霓嵐・赫絲（星之旅途） | 走路、普攻、三招，照 AR-070 選定的方向 | 三招特效 |

代表樣交付：遊戲鏡頭角度原速影片、正面與側面影片、1:1 遊戲大小截圖、動作檔。**先交影片，看過再壓成交付檔。**

## 4. 逐款清單

### 4.1 小巴隊長（記憶水晶、小巴隊長新篇）
全部動作照 AR-066 第 4 節，加做下列出招動作。點下去要立刻有反應，所以**能量離手點都在 0.2 秒內**，起手可以短，收尾做足。

| 名稱 | 秒數 | 內容 | 對應特效 |
|---|---|---|---|
| `slash` | 1 | 水晶劍橫掃，劍沿用已交付的 `pug-energy-blade.glb`。揮出時間改為 0.2 秒，取代 AR-066 的 0.45 秒 | 橫排、直排星光劍 |
| `bomb` | 1 | 從腰後掏出水晶彈，側身投出，投完護住頭罩 | 水晶彈 |
| `star` | 1.2 | 單手指天、轉身指向盤面 | 同色星座連線 |
| `frenzy` | 1.6 | 胸口星徽發光，全身蓄力後張開雙臂 | 水晶狂熱開場 |
| `treasure` | 1.4 | 接住寶物高舉，尾巴猛搖 | 挖到寶物 |
| `mine` | 0.9 | 被震得往後坐倒，再爬起來 | 踩到地雷 |

兔比、聖誕女孩尚未做動作，直接照本單標準製作，清單沿用 AR-066，不另開。

### 4.2 勇氣超人（28 個動作檔、228 段）
可操作角色：勇氣超人、小天使、惡夢超人。代表樣之後依「可操作角色 → 首領 → 小怪與路人」分三批。

| 角色 | 技能（動作＋特效都重做） |
|---|---|
| 勇氣超人 | 勇氣衝拳、氣功彈、氣功震地、超勇氣波 |
| 小天使 | 變態！不要過來、救命啊～色狼！、給我站住！、全都給我過來！ |
| 惡夢超人 | 夢的翅膀已經受了傷～、聽話，讓我看看！、夠了！、王之嘴炮 |

每檔的動作名稱與長度見附錄 A。

### 4.3 無盡之戰
| 角色 | 普攻 | 技能 | 閃避 | 大招 |
|---|---|---|---|---|
| 衛焰 | 火拳連擊 | 爆炎衝刺、焰羽迴踢、落焰拳 | 焰步 | 畢方焚天 |
| 沈霆 | 雷槍突刺 | 連鎖閃電、夔足雷踏、落雷 | 雷閃 | 雷霆萬鈞 |
| 白芷 | 遠程狐火 | 治療區・淨化、狐火散華、狐火護身 | 狐影 | 九尾天狐 |
| 月璃 | 晝光弧 | 晝之盾、瞑之幕、晨光降臨 | 月影 | 聖女的奇蹟 |
| 海瀾 | 水刃 | 潮汐突進、飛魚躍、浪湧登場 | 水遁 | 文鰩潮嘯 |
| 石破 | 岩拳 | 玄甲盾、旋龜震地、龜甲落地 | 滾甲 | 旋龜鎮岳 |

每位另做：待機、跑步、受擊、倒下、起身、勝利、靈相失控。六人的動作要各自設計：現在 `model01`～`model03` 用的是同一組名稱、同樣長度的通用動作（連 `football_save` 都沿用）。招式的命中時間以 `data/combat/heroes.json` 為準。

| 首領 | 招式 |
|---|---|
| 朱厭 | 重砸、橫掃、衝撞、三連砸、戰鼓：見則大兵 |
| 相柳 | 首擊、毒澤吐息、尾掃、九首亂咬、人面哀鳴 |
| 夔（沈霆） | 一足震地、雷鳴咆哮、雷槍、連鎖落雷、雷暴之心 |
| 狍鴞（嚴烈） | 虎爪撲擊、撕咬、獵獸砲、饕餮吞吸、饕餮狂噬 |
| 燭龍（白崇） | 晝光凝視、蛇身盤繞、炎息、夜行突襲、燭照天地 |
| 帝江／藏鏡者 | 編鐘鳴響、六足踐踏、鏡像複製、四翼火焰、混沌囊爆、逆熵、混沌歸一 |
| 小型巨獸 | 甲殼重砸、甲殼橫掃、巢穴衝撞、獸核共鳴 |

首領另做：登場、待機、移動、受擊、虛弱、倒下。普通敵人 10 種、菁英 8 種：待機、移動、預備、攻擊、受擊、倒下。菁英共用身體，但每位的攻擊姿勢要不同。

- 石破、夔、狍鴞、燭龍、帝江等尚無正式模型的角色，照 [AR-052](2026-12-12_endless-war_model-waves.md) 先交模型，動作直接照本單標準做，不做兩次。
- 月璃（`model04`）、海瀾（`model05`）的動作另存在 `model04-maze-actions.json`、`model05-*.json`，部分借自其他角色，一併重做。

### 4.4 星之旅途（隊員 36 位、怪物 30 隻）
現況：隊員戰鬥圖只有站姿與出招兩格，其中 11 位另有 8×8 連續圖；怪物只有一張靜止圖。
**畫風要等 AR-070 戰鬥方向選定才開始**，先做的會白費。

| 對象 | 要做的動作 | 規格 |
|---|---|---|
| 隊員，每位 6 段 | 走路 8 格、普攻 6 格、主動技 8 格、副技能 8 格、大招 12 格、受擊 3 格 | 每格 256×256，腳底對齊同一點，透明 PNG |
| 怪物，每隻 4 段 | 待機 6 格、攻擊 8 格、受擊 3 格、倒下 6 格 | 每格 512×512，首領 768×768 |

技能名稱見附錄 B。

## 5. 批次順序
1. 四個代表樣，依第 3 節。
2. 可操作角色：小巴隊長其餘、小天使、惡夢超人、無盡之戰五位。
3. 首領。
4. 小怪、菁英、路人。
5. 星之旅途依稀有度由高到低，每批 6 位。

每批交付前先核對這張單的狀態，避免兩邊重做。

## 6. 特效貼圖（GPT）
程式能畫的由 Claude 做，只要下列手繪感強的部分。PNG，邊長 1024，4×4 共 16 格，黑底供加亮疊色，另附透明版。圖上不放文字。

| 檔名 | 內容 | 用在 |
|---|---|---|
| `fx_crystal_burst` | 水晶由中心炸開、碎裂 | 小巴隊長 |
| `fx_crystal_slash` | 水晶刀光，弧形，帶碎晶邊 | 小巴隊長 |
| `fx_courage_fist` | 金橘色拳壓，漫畫硬邊 | 勇氣超人 |
| `fx_courage_beam` | 光束表面流動，左右可接 | 勇氣超人 |
| `fx_angel_shout` | 粉白聲波與羽毛 | 小天使 |
| `fx_nightmare_feather` | 紫黑破碎翅膀 | 惡夢超人 |

無盡之戰的守護獸魔法陣另見 [AR-073](2026-12-25_war-magic-circles.md)，其餘特效貼圖沿用 [AR-041](2026-12-10_endless-war_vfx-textures.md)，不重開。星之旅途等方向選定再列。

## 7. 交付與驗收
- 位置：各遊戲 `assets/source/3d/motion-v2/<角色>/`；星之旅途 `04_idle_party/assets/source/pic/motion-v2/<角色>/`；特效貼圖放各遊戲 `assets/source/pic/fx/`。不覆蓋現有檔案，推到工作分支後回報。
- 單檔超過 50 MB 先切片，附還原清單。
- 每段附：名稱、秒數、命中格、原稿 SHA256。
- 驗收用遊戲鏡頭與手機實際大小，不看特寫：只看剪影能分出是誰、在做什麼；命中那一格是出力最大的姿勢；接回待機不跳格。
- 退回時只改退回的那一段。

## 附錄 A：現有動作名稱與長度（秒）

### 勇氣超人
| 檔案 | 動作 |
|---|---|
| `BraveGuy_Toon_Actions_Runtime.glb` | Idle 2.7、Punch_L 1.0、Punch_R 1.0、Run 0.6、Spin_Kick 1.0、Evade_Slip 1.3、Courage_Dash_Punch 1.3、Ki_Ball 1.5、Ki_Ground_Quake 2.0、Super_Courage_Beam 3.0、Hit_Recoil 1.0、Stun_Guard 1.3、Transform_Arrive 2.0、Guilt_Burst 2.0 |
| `brave_guy_charactor01_student_motion.glb` | Idle 1.8、Run 0.6、Punch_R 0.5、Hit_Recoil 0.4、Punch_L 0.5、Dodge 0.3、Stun 0.9、Transform 1.1、Die 0.8 |
| `brave_guy_charactor01_student_spirit.glb` | Spirit_Hover 1.5 |
| `brave_guy_charactor02_angel_companion.glb` | Angel_Idle 2.7 |
| `brave_guy_charactor02_angel_motion.glb` | Punch_R 1.1、Angel_Idle 2.7、Angel_Run 0.6、Angel_Dodge 1.3、Angel_Hit 1.0、Angel_Stun 1.3、Angel_CastForward 1.5、Angel_CastArea 2.0、Angel_CastUltimate 3.0、Angel_Burst 2.0 |
| `brave_guy_charactor03_ganqiao_final_motion.glb` | Idle 1.7、Run 0.8、Flinch 0.3、Dazed 0.8、Fall 0.8、Swipe 0.8、Breath 1.9、Charge 1.5、Slam 0.9 |
| `brave_guy_charactor03_ganqiao_initial_motion.glb` | Idle 1.7、Run 0.7、Flinch 0.3、Dazed 0.8、Fall 0.8、Swipe 0.8 |
| `brave_guy_charactor03_ganqiao_mid_motion.glb` | Idle 1.7、Run 0.8、Flinch 0.3、Dazed 0.8、Fall 0.8、Swipe 0.8、Roar 0.5、Charge 1.5、Slam 0.9 |
| `brave_guy_charactor03_nightmare_motion.glb` | Idle 1.8、Run 0.6、Punch_R 0.5、Hit_Recoil 0.4、Punch_L 0.5、Dodge 0.3、Stun 0.9、Transform 1.1、Die 0.8、Spin_Kick 0.6、Dash 0.5、Drones 0.6、Shout 0.7、Arsenal 0.9 |
| `brave_guy_charactor04_brave_spirit.glb` | Spirit_Hover 1.5 |
| `brave_guy_charactor05_folaidi_motion.glb` | Idle 1.6、Stride 0.7、Backstep 0.9、Throw 0.9、Flinch 0.3、Stagger 0.9、Fall 0.8、Emerge 0.4、KingWake 0.4、Stomp 0.9、Rush 1.5、Call 0.5 |
| `brave_guy_charactor06_junxiong_motion.glb` | Peek 1.2、Startle 0.9、Caught 0.9 |
| `brave_guy_charactor06_junxiong_office_motion.glb` | Peek 1.2、Startle 0.9、Caught 0.9 |
| `brave_guy_charactor08_jiasen_motion.glb` | Idle 1.6、Stride 0.7、Strike 1.0、Flinch 0.3、Stagger 0.9、Fall 0.8 |
| `brave_guy_charactor09_qian_manager_motion.glb` | Idle 1.5、Run 0.8、Spawn 0.4、Fall 0.8、Fan 1.0、Charge 1.5、Summon 0.5 |
| `brave_guy_charactor09_qian_school_motion.glb` | Idle 1.8、Run 0.6、Flinch 0.4、Dazed 0.9、Fall 0.9、Strike 0.6、Fan 1.0、Charge 0.7、Summon 0.5 |
| `brave_guy_charactor10_lan_manager_motion.glb` | Idle 1.5、Run 0.8、Spawn 0.4、Fall 0.8、Meeting 0.5、Whistle 1.0、Spread 0.7、Heal 2.2 |
| `brave_guy_charactor10_lan_school_motion.glb` | Idle 1.8、Run 0.6、Flinch 0.4、Dazed 0.9、Fall 0.9、Strike 0.6、Whistle 1.0、Spread 0.6、Slam 1.5 |
| `brave_guy_charactor14_hell_motion.glb` | Idle 1.5、Run 0.7、Spawn 0.4、Fall 0.9、Rush 0.9、Quake 0.9、Fire 0.5、Taunt 0.7、Ki 0.7 |
| `brave_guy_charactor15_worker_motion.glb` | Idle 1.8、Run 0.6、Punch_R 0.5、Hit_Recoil 0.4、Punch_L 0.5、Dodge 0.3、Stun 0.9、Transform 1.1、Die 0.8 |
| `brave_guy_charactor16_kaban_crowd_motion.glb` | Idle 1.5、Run 0.7、Attack 0.8、Hit 0.2、Fall 0.9 |
| `brave_guy_charactor16_kaban_king_motion.glb` | Idle 1.5、Run 0.7、Attack 0.8、Hit 0.2、Fall 0.9、Spawn 0.4、Slam 0.9、Charge 1.5、Summon 0.5 |
| `brave_guy_charactor17_jiamang_motion.glb` | Idle 1.6、Stride 0.7、Strike 1.0、Flinch 0.3、Stagger 0.9、Fall 0.8、Backstep 0.8、Stomp 0.9、Rush 1.5、Call 0.5 |
| `brave_guy_charactor19_xinji_motion.glb` | Idle 1.4、Run 0.6、Spawn 0.6、Hit 0.2、Fall 0.9、Snapshot 0.8、Charge 1.5 |
| `brave_guy_charactor20_baguashe_motion.glb` | Idle 1.4、Run 0.6、Spawn 0.6、Hit 0.2、Fall 0.9、Whisper 0.6、Spread 0.7 |
| `brave_guy_charactor25_boss_guan_motion.glb` | Idle 1.5、Run 0.7、Spawn 0.4、Fall 0.9、Dive 2.2、Pies 0.4、Spread 0.7 |
| `brave_guy_charactor26_incubus_final_motion.glb` | Idle 1.7、Run 0.7、Talk 0.7、Windup 0.6、Punch 0.4、Hook 0.4、Sweep 0.4、Dash 1.3、Drones 0.8、Shout 0.8、King 1.1、Wave 2.0、FinalDash 0.9、Quake 0.9、Awaken 0.7、Hit 0.2、Fall 0.9 |
| `brave_guy_charactor26_incubus_motion.glb` | Idle 1.7、Run 0.7、Talk 0.7、Windup 0.6、Punch 0.4、Hook 0.4、Sweep 0.4、Dash 1.3、Drones 0.8、Shout 0.8、King 1.1、Wave 2.0、FinalDash 0.9、Quake 0.9、Awaken 0.7、Hit 0.2、Fall 0.9 |

### 無盡之戰
| 檔案 | 動作 |
|---|---|
| `beast01-maze.glb` | （檔內無動作，由程式從 `beast01.glb` 轉用） |
| `beast01.glb` | idle 2.5、walk 1.7、roar 2.3、slash 1.9、hurt 1.0、fall 2.3 |
| `beast02.glb` | QA_NineHeads_Independent 6.9 |
| `enemy01.glb` | idle 2.0、run 1.0、charge 1.3 |
| `enemy02.glb` | idle 2.0、walk 1.4、spit 1.3 |
| `enemy03.glb` | idle 2.0、scuttle 1.0、pounce 1.2 |
| `enemy04.glb` | idle 2.0、walk 1.4、charge 1.3 |
| `enemy05.glb` | fly 1.1、dive 1.3 |
| `enemy06.glb` | idle 2.0、walk 1.7、slam 1.3 |
| `enemy07.glb` | idle 2.1、run 1.0、slash 1.5、shoot 1.3、hurt 0.8、fall 1.8 |
| `enemy09.glb` | idle 2.1、run 1.0、slash 1.5、shoot 1.3、hurt 0.8、fall 1.8 |
| `model01.glb` | football_save 3.3、run 1.3、chop 6.6、fall 3.0、hit_to_body_01 1.3、shoot 9.0、idle 15.3 |
| `model02.glb` | football_save 3.3、hit_to_body_01 1.3、fall 3.0、idle 15.3、chop 6.6、shoot 9.0、run 1.3 |
| `model03.glb` | chop 6.6、hit_to_body_01 1.3、idle 15.3、run 1.3、football_save 3.3、fall 3.0、shoot 9.0 |
| `model04.glb` | 另存：idle、run、chop、day_shield、night_veil、revive_prayer、hit_to_body_01、football_save |
| `model05.glb` | 另存：idle、run、shoot、tide_cast、tide_glide、hit_to_body_01、football_save、tidal_cry |
| `model08.glb` | idle 2.6、slash 0.8、hurt 0.5、fall 1.1、peck 0.7、dive 0.9、shoot 0.9、run 0.6、kick 0.8 |

## 附錄 B：星之旅途隊員技能
| 代號 | 隊員 | 稀有度 | 主動技 | 副技能 | 大招 |
|---|---|---|---|---|---|
| `pot` | 陶阿圓 | N | 撐住 | 鉚釘敲擊 | 鍋沿之下 |
| `bear` | 鋼爐・貝恩霍夫 | SSR | 重錘猛擊 | 爐錘震地 | 熔爐之怒 |
| `flag` | 岑向野 | N | 指路旗 | 探路短矢 | 全隊看旗 |
| `medic` | 溫小扣 | N | 急件 | 快手包紮 | 最後一包 |
| `runner` | 林澈 | N | 疾行撞擊 | 急件快遞 | 末班衝線 |
| `nilo` | 妮洛・賽恩 | R | 斷流 | 記號鏢 | 逆流截擊 |
| `runner-sr` | 林澈 | SR | 追風突擊 | 滑軌迴身 | 極光越線 |
| `neon` | 霓嵐・赫絲 | UR | 霓光連擊 | 霓環折射 | 極譜迴旋 |
| `yaocen` | 曜岑・裂航 | SSR | 裂道衝刺 | 裂隙測距 | 貫甲航線 |
| `kuroha` | 梨栖・玄羽 | UR | 心櫻療癒 | 櫻羽結 | 滿庭櫻雨 |
| `queen` | 瑟菲菈・創星女王 | RAINBOW | 創星之矢 | 虹冕星環 | 創星王冠 |
| `frostbear` | 霜垣・奧洛 | RAINBOW | 極光壁壘 | 冰稜盾擊 | 北辰護送 |
| `selevna` | 星宮・賽蕾芙娜 | UR | 星泉祝禱 | 流星庇護 | 銀河回春 |
| `reed-shield` | 蘆禾 | N | 蘆板相倚 | 編篾挑擊 | 葦舟載渡 |
| `bell-port` | 卓鈴 | N | 鐘罩護身 | 鐘沿震地 | 合鐘封港 |
| `kite-shot` | 雲笛 | N | 回風輪 | 定風線 | 穿雲放鳶 |
| `moss-herb` | 苔音 | N | 擰露 | 回穴避風 | 苔燈長明 |
| `rope-knot` | 纜青 | N | 收繩絆足 | 繫纜架盾 | 滿港急纜 |
| `chalk-route` | 白嶼 | N | 圈出捷徑 | 石灰飛點 | 白線同道 |
| `tide-buckler` | 汐珞 | R | 合貝掩護 | 潮線截擊 | 回潮列陣 |
| `kiln-gate` | 焙石 | R | 閉窯架盾 | 火膛錘 | 開窯破甲 |
| `swift-shuttle` | 梭雨 | R | 投梭釘線 | 穿經定點 | 千梭連投 |
| `wax-mender` | 蜜冬 | R | 蜜蠟封傷 | 蜂房覆甲 | 越冬藥匣 |
| `tea-steam` | 茶霽 | R | 溫盞續息 | 蒸霧護身 | 客滿一爐 |
| `hook-pilot` | 鉤嶺 | R | 探水鉤 | 引渡繩標 | 逆水拖舟 |
| `glass-chime` | 璃聲 | R | 同頻風鈴 | 止音擊 | 順風合拍 |
| `forge-tortoise` | 礁磐 | SR | 龜甲架橋 | 銅爪盾撞 | 千橋拱護 |
| `loom-guard` | 經緯 | SR | 護織經線 | 繞帶縛手 | 織川守陣 |
| `flare-skater` | 焰橇 | SR | 壓刃起焰 | 反曲刻痕 | 逆脊割甲 |
| `rain-cantor` | 雨詠 | SR | 一瓶清歌 | 汲水和聲 | 萬滴同音 |
| `moth-signal` | 燐箋 | SR | 磷印投信 | 驚翅截訊 | 全驛齊飛 |
| `dawn-suture` | 曦縫・南絮 | SSR | 縫光合創 | 牽線穩脈 | 晨縷回春 |
| `prism-trap` | 霽鏡・斐爾 | SSR | 鏡陣奪光 | 三稜標定 | 折光破陣 |
| `sky-bastion` | 衡空・磬羽 | UR | 落塔列陣 | 浮翼援護 | 天衡雙闕 |
| `spring-crown` | 泉冕・洄歌 | RAINBOW | 泉弦回流 | 封泉續命 | 百川朝冕 |
| `eclipse-bell` | 蝕律・晦弦 | RAINBOW | 日蝕止音 | 掛月調律 | 闕月終鐘 |


## 交付紀錄（2026-12-25 晚間）
小巴原模/25骨與 V2 嘴部基準復用，零扣點；提交 `755f5ce9d9f26bde03086a2c1bef9e93e79290b9`，遠端10個新增檔於 `01_memory_crash/assets/source/3d/motion-v2/pug/`，含 `.blend`、原始 GLB、腳本、README、量測及 30fps 正側/112×160角色區原速影片。實際 GLB 三段長度4、3、1秒；喜悅腳部跳高33.79cm、髖降7.7cm、耳相對頭32.58°，斬擊第6格0.20秒胸口轉53.7°；循環端點一致。仍待眼皮局部重拓撲與斬擊左肩後位置檢查，未宣稱全通過，未改正式程式或其他動作/FX。使用者 21:02 追加 Tripo 綁骨與口部驗證，待點數與對象核准。

## 收檔檢查 2026-12-25（Claude）：小巴三段代表動作
看過正側面影片抽格。**動作建議通過，待使用者驗收；眼皮仍需精修。**

- `joy_big`：蹲低、離地、落地壓低都清楚，比第一版明顯有力。
- `slash`：扭腰與左右換邊清楚。蓄力時劍在胸前、沒有拉到左肩後方，以短手比例可以接受；接入時由刀光特效補足揮動範圍。
- `idle`：起伏很小，在遊戲實際大小下幾乎看不出來，建議呼吸與重心移動再加大。
