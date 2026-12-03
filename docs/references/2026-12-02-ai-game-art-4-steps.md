# 參考：一人用 AI 做出大廠質感 3D 遊戲的 4 步視覺工序（2026-12-02）

- 來源：X 上 Levi 卧云（@leviwoyun）的引用貼文 <https://x.com/leviwoyun/status/2128096648194887969>，內容是推薦 Fini.Yang（@FiniYang）的 X 長文〈不請美工、不買素材！一個人靠 AI 搓出大廠質感 3D 原創遊戲，全套 4 步視覺工序與原版提示詞全公開〉<https://x.com/i/article/2128081180201197569>。
- 取得方式：x.com 需登入，改從 fxtwitter 公開 API 讀取文字，並由使用者提供長文截圖與完整圖集提示詞；原版提示詞與 GLSL 只取得部分原文（見下方「原版提示詞與公式」）。
- Levi 的貼文本身只是推薦（「這套教程拿去外面賣起碼 $999，連原版提示詞都發出來了」），重點在 Fini.Yang 的長文。

## 長文重點

1. **先鎖定視覺方向，再寫程式**
   - 用 60／30／10 的主色、輔色、點綴色比例定調。
   - 每個主題寫明「物理材質詞」（例如礦物顏料、某種金屬或布料），並列出**禁用色**（例如 AI 預設愛用的霓虹紫）。
   - 文中例子：歷史策略遊戲用漢代礦物色盤；角色用材質錨點描述。
2. **圖示一致性：一次生成整組再切**
   - 一張 3:2 圖、3×2 格放 6 個圖示同時生成，風格與光源自然一致；再用程式切成單張。
   - 驗收標準：縮到 54px 仍可辨識。
3. **不靠外部模型也能做出 3D 落地感**
   - 物件底下貼接觸陰影貼花（contact shadow decal）。
   - 水面 shader 依頂點深度上色，橋拱處加陰影。
   - 冷色環境光＋暖色點光源的對比。
4. **角色一致性：先出設定圖再建模**
   - 先生成中性背景、A-pose 的角色設定圖，再進建模與綁骨。
   - 文中也列了各步驟分別用哪種 AI 工具。

## 原版提示詞與公式（目前取得的部分）

> 取得限制：讀取工具每段最多只能逐字引用約 125 字，以下「」內為原文，其餘為改寫。完整提示詞需另行從原文複製。

**① 定錨（色彩與材質）**
- 色彩比例：「60% 主底色 + 30% 材质中灰 + 10% 点睛色」
- 禁用色：「封杀默认荧光紫与刺眼霓虹绿」
- 角色材質錨點（趙雲）：「锤纹玄铁、战损素袍、青灰粗麻与磨旧古铜」
- 原則：「不要对 AI 说「高级感」，要直接给「物理材质名 + 三色主次比例 + 明确禁用的颜色」」
- 改寫：三國策略遊戲用四種漢代礦物色（青灰瓦、焦赭石、風化木、硃砂絲），HUD 用紙張印章風。

**② 3×2 圖示圖集**
- 核心限制：「同张图锁死风格一致性 + 明确要求缩到 54px 依然清晰可读」
- 原版提示詞（使用者從原文完整複製，2026-12-03）：

```text
Game UI production sprite atlas, 3:2 canvas, 3x2 grid (x=1/3,2/3; y=1/2).
NO gutters, borders, letters, text, numbers, symbols or watermark.
Uniform dark lacquer background (#162421), 12% margin, 3/4 view per tile.
Style: antique Han mineral pigments, gold-ochre dry-brush, weathered timber.
Material volume and broad lit edges must read clearly shrunk to 54px.
Cells: [1] watchtower crossbow [2] trebuchet [3] red war drum
       [4] military camp tent [5] bronze tiger tally [6] Han fortress gate.
```

- 用法：保留前 5 行骨架，只換第 6 行的 6 個物件和第 4 行的風格詞，就能用在任何遊戲。
- 圖解重點：同一張畫布統一光影、無格線無浮水印、程式依座標直接切割；「細節過密→54px 糊成黑團」「強剪影亮面→54px 一眼認出」。
- 需要透明背景時：作者搭配開源外掛 dsh-game-studio 的透明生成與槽位換皮流程，再做 8-bit 透明 PNG 量化（《一箱見底》41 張圖示每張壓到 6～23 KB）。

**③ 3D 落地與光影（「光影核心公式」）**
- 三項做法（改寫）：物件底下接觸陰影貼花（文中放在 `architecture.ts`）；水面用真實頂點水深 `aDepth` 與烘焙橋拱陰影 `aBridgeShade`（`shaders.ts`）；冷環境光＋暖點光。
- 水面 GLSL（使用者從原文完整複製，2026-12-03）：

```glsl
// Beer-Lambert 真实水深吸收 + 桥拱暗部遮蔽 + 浅滩透石羽化（原仓实码）
float depthNorm = clamp(1.0 - exp(-vDepth * 2.55), 0.0, 1.0);
vec3 col = mix(uShallowColor, uDeepColor, depthNorm * 0.88);
float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
col = mix(col, uSpecColor * 0.72, fresnel * 0.24 * vBridgeShade);
col *= mix(0.28, 1.0, vBridgeShade);
float shallowAlpha = smoothstep(0.0, 0.18, vDepth);
float alpha = mix(0.36, uOpacity, shallowAlpha) * vEdgeFade;
gl_FragColor = vec4(col, alpha);
```

- 逐行說明：
  1. `depthNorm`：Beer-Lambert 吸收，水越深越接近 1，係數 2.55 控制變深速度。
  2. `col`：淺水色到深水色混合，最多混到 88%，保留一點淺色不至於死黑。
  3. `fresnel`：視線越斜越亮的反光，指數 3.2 讓高光集中在邊緣。
  4. 反光只加 24%，而且在橋拱陰影下（`vBridgeShade` 小）自動減弱。
  5. 橋洞下整體壓暗到 28%。
  6. `shallowAlpha`：水深 0～0.18 之間淡出，淺灘看得到水底石頭。
  7. `alpha`：淺處至少 36% 不透明，深處用設定值，再乘岸邊淡出 `vEdgeFade`。
- 需要的輸入：頂點屬性 `aDepth`、`aBridgeShade`（傳成 `vDepth`、`vBridgeShade`）、岸邊淡出 `vEdgeFade`，uniform `uShallowColor`、`uDeepColor`、`uSpecColor`、`uOpacity`，以及法線 `N`、視線方向 `V`。
- 三板斧細節（截圖）：①接觸陰影貼花：建築、樹木、士兵腳底鋪柔和暗部，避免懸空貼紙感；②真實水深＋橋拱遮蔽：淺灘透卵石、深水沉青碧、橋洞下自然壓暗；③冷暖雙色溫對撞：大環境用冷青夜色或微雨霧氣鋪底，只在城門火盆、燈籠與互動焦點給高飽和暖橙點光源。
- 作者稱這 8 行 GLSL 來自《三國：關山烽火》`src/world/shaders.ts`，Three.js／Unity Shader／Unreal 材質節點都能移植。
- 文中沒有獨立的接觸陰影程式碼。

**④ A-Pose 與工具分工**
- 角色設定圖指令：「在中性纯灰背景下出左右严格对称、双臂自然展开的赵云标准 A-Pose 定妆概念图」；鎖定項目：銀甲獅首護肩、戰損素白披風、青灰布褶與皮甲色階，零多餘背景干擾，確認材質與剪影對版後才送建模或綁定（文中沒有另附完整角色提示詞）
- 工具分工（原文）：「2D 图标图集交给 Codex ImageGen 统一出网格，风格定调与原型交给 Gemini 4 Neon，3D 着色器与逐帧光影纠偏交给 GPT-6.2 Astra」

**一｜病根：AI 遊戲第一眼就廉價的 4 個破綻**（截圖）
1. 熒光藍紫漸層＋發光描邊圓角彈窗（通用 AI 模板味）
2. 單抽的碎片圖示（每張光影方向、底色、筆觸各不相同）
3. 漂在半空的 3D 物件（沒有接觸陰影與地面環境遮蔽）
4. 全圖同亮度平光（沒有冷暖對撞，也沒有視線焦點）
- 作者結論：「質感差距很少來自多貴的素材庫，而來自有沒有把這 4 處露餡細節提前按死」；把「高級一點」翻譯成色板、網格與光影硬參數。
- 實證作品：《一箱見底》（3D 潮玩、雙端過審）、《三國：關山烽火》（微縮城池塔防，零外部 .glb 模型、總包 2.4 MB）、《暗黑三國·孤槍入夜》（寫實戰甲動作，趙雲）。

**原文提示詞與 GLSL 已全部取得**（圖集提示詞、水面 GLSL 由使用者從原文複製）。

## 對本 repo 的對照與可採用做法

| 長文做法 | 本 repo 現況 | 建議 |
|---|---|---|
| 60/30/10 色彩＋材質詞＋禁用色 | 各遊戲有色票，但沒有「禁用色」與材質詞清單 | 垂直切片站的方向稿加上「色彩比例、材質詞、禁用色」三欄 |
| 整組圖示同圖生成再切 | AGENTS 已要求同角色同系列集中成圖集 | 與現行圖集規則一致；新增「54px 可辨識」作為圖示驗收門檻 |
| 接觸陰影、冷環境＋暖點光 | 勇氣超人已用假陰影與燈光池；1-0 實驗場景用加法光池 | 場景美術檢查表加入接觸陰影與冷暖光對比 |
| 先 A-pose 設定圖再建模 | 與 CLAUDE.md「人物美術製作順序」及 Tripo 流程一致 | 維持；Tripo 圖轉 3D 一律以 A-pose 中性背景設定圖為輸入 |

另一則使用者分享的經驗（先找 Pinterest 參考、AI 生成參考圖、實作後截圖再交給 AI 產「目標圖」、照目標圖反覆修、最後總結成 skill）與本文第 1 步方向一致，可一併併入 `docs/GAME_DEV_PROCESS.md` 的垂直切片站（待使用者決定）。
