# AR-052｜本輪模型前置設定圖（2026-12-26）

本輪不使用 Tripo，不扣點。只交新圖，不改成人石破原模或已定案的既有角色。來源為目前指定分支的既有已定案原圖；以下為模型造型審查用，**不是 GLB、骨架或實際遊戲驗收**。

| 檔案 | 參考來源 | 規格 | 自檢／注意 |
|---|---|---|---|
| `03_endless_war/assets/source/model/characters/ar052-turnarounds/endless_war_model10_yanlie_turnaround_v1.png` | endless_war_sheet09_yanlie_v3_textless.png | PNG 1536×1024，1768854 bytes | 成年銀髮、黑鐵肩甲、暗紅裙片與黃銅線，A 姿手臂分離、四肢完整。腰側能量罐另件，不烘入角色；使用原設定圖的罐形。 |
| `03_endless_war/assets/source/model/beasts/ar052-turnarounds/endless_war_beast04_paoxiao_turnaround_v1.png` | endless_war_sheet14_paoxiao_v2.png | PNG 1536×1024，2178513 bytes | 人面、雙彎角、四足＋兩手、腋下雙目、長尾與胸甲。側視可見四蹄；獨立手／前後蹄、尾、頭與耳眼骨鏈需於建模後驗證。 |
| `03_endless_war/assets/source/model/characters/ar052-turnarounds/endless_war_npc_miner01_turnaround_v1.png` | endless_war_concept07_earth_v2.png（環境）、嚴烈設定圖僅畫風 | PNG 1536×1024，1893256 bytes | 新提案普通成年礦工，橙灰工裝、頭燈、護目鏡，手腳完整。先一角色，同骨架三組換色須待認可。 |

前三視圖為同地平線的正、側、背；末格為斜俯視造型檢查圖，不宣稱精準 52°，實際模型完成後須用 52° 正式鏡頭再驗收。圖中沒有文字、水印、背景場景或外加技能光效。角色造型待使用者確認；不得直接按圖生成付費模型。狍鴞高模與守護獸用途分開核對，勿重開既有任務。礦工 3,000 三角面／1024、嚴烈 8,000／1024、狍鴞20,000／2048。各檔保留原生尺寸，無後製。

## 生成工具與提示詞
使用 GPT ImageGen，逐張依官方原稿產出原生設定圖。

### yanlie

Create the AR-052 Yanlie (嚴烈) modeling input turnaround for this EXACT original character shown in the supplied official design sheet. Landscape 1536×1024 3:2, four individually spaced orthographic full-body figures on plain light neutral grey, in this exact order front, exact left profile, back, 52 degree overhead three-quarter (last figure same scale but genuinely elevated camera). Front/side/back matching body proportions and floor plane. Rig-friendly A pose arms held 35° away from body below shoulders, separated hands, open fingers clearly visible, straight legs slightly spread, no arms/body merges. Preserve the adult stern angular face, swept back pale silver lavender short hair, broad muscular mature proportions, charcoal dark armor with triple black layered pauldrons and muted oxblood fabric wings, high collar, bronze-gold geometric tiny buckle trim, slim amber inlays without light spill, belted charcoal trousers and knee protection, dark lace-up boots with thick soles. Keep the reference's side-specific clothing, no new design. Hip energy canister is an accessory, leave it completely detached from body as separate model later; no spirit, no weapon, no magic, no combat pose, NO text or lettering or UI or watermark. Exact style of original high quality hard-edged cel-shaded anime game concept art; strong clean black line, two to three tone shapes, not 3D toy. Full bodies including all feet, hands and shoulders, 4 poses no overlap, consistent scale, minimal neutral backdrop, no shadows beyond subtle contact. Single sheet for the modeler to see each silhouette; don't redesign.

### paoxiao

AR-052 original game creature asset production orthographic modeling sheet, exact beast 狍鴞 from provided official concept. 1536x1024 landscape with four isolated full-body views in a 2x2 grid, no borders or writing: top left FRONT, top right exact LEFT SIDE, bottom left BACK, bottom right elevated 52-degree three-quarter. Same beast in natural neutral riggable stance, no attacking or rearing. Preserve exact six-limb silhouette: four muscular woolly goat legs ending in cleft dark hooves and TWO humanlike muscular claw hands held out and separated at shoulders of upright humanoid fore-torso, elderly stern angular humanlike face with long silver mane and beard, long heavy curved ridged dark ram horns with bronze tips, bright gold eyes situated in BOTH armpits, no extra eyes, long curled thick silver tail with original segmented armored ornaments. Preserve exact large stylized dark bronze mechanical chest crest with solid dark pink crystal jewel and cyan inset stones, violet magenta fabric accents, metallic armoring, silver gray wool and pale gray skin. Material marks are dark solid pigment or faceted jewel, no rays, particle effects, halo, glow bloom or magical aura. Check the back rendering so the connected four-legged torso and tail remain accurate. Must show all four hooves, two claws and horns and tail; no cropped parts or extra limbs. Pale neutral grey flat backdrop and small contact shadow. Drawing style original stylish detailed Chinese anime fantasy creature concept, clear hard and softer tonal forms, model-friendly read, exact original identity. No text labels, UI, figures, scale people, watermark.

### miner

AR-052C original NPC miner design for the 4-1荒原礦場 rescue mission. Reference 1 is industrial lava quarry environment colors and angular copper technology; reference 2 is stylistic guide for cel-shaded anime linework ONLY, do not replicate named soldier face or armor. 1536x1024, one working adult male miner 1.75m, lean sturdy real human proportions, ordinary friendly weary East Asian middle-aged face, short dark hair; protective charcoal hardhat with integrated rectangular amber headlamp (unlit solid lens, not glow), goggles securely resting above eyes under helmet brim, stone-dust tan orange and dark slate industrial coverall, rugged segmented knee pads, worn charcoal steel-toe boots, thick work gloves, small utility belt, simple geometric copper fittings. Distinctly civilian worker not a combatant, no weapon, no military equipment, no carried tools that block fingers. Make a model-ready consistent four view turnaround: front, true left profile, back same ground plane, raised 52 degree overhead three-quarter; neutral A pose open segmented fingers, arms well separated from torso, straight legs separated. Full body feet and helmet and hands inside image. Simple shapes suitable for 3000 triangles and 1024 single atlas, color and helmet details easy to read from overhead. Rich cel shaded shonen animation game design style, flat pale gray background, no props, no text, no words, no labels, no watermark, no glow. Original design only; do not add any environment.

## 檔案 Git blob
- yanlie: 1be2ab96e1d37ecab2232dec57f24654f39d14cc
- paoxiao: 712fb9d908af41e571906ff784961a766ef09e7d
- miner: ee1e3dfacdcbaca3a11a51f543789ed355df6f4d
