# AR-075-M1 程序表面資料規格

來源：本 repo 現役色圖及原創數學紋理；沒有外部圖片下載或重新生成核准角色。
主程式 `js/new-view/surface-detail.js`，水面 `water-detail.js`，候選 `?materials=new`。
- height、roughness：256×256 RGBA8、linear／NoColorSpace，重複、mipmap；色圖保留 sRGB。
- 岩石裂紋：5 波主裂紋與 3 波扭曲；朝上法線混苔綠，原色圖不被替換。
- 池岸距離：128×128 RGBA8 linear，R=距離／2m，LinearFilter，依真實池岸座標映射。
- runtime canvas／DataTexture，每次進場建立，keep 登錄、離場 dispose；無新圖片檔或 manifest 路徑。
- 對應：眼平場景地板／周邊、森林 night-tripo/rock.glb，以及校園物件／草地共用 shader；水面 campus-material.waterMaterial。
尺寸是程序資料圖解析度，不冒稱高解析美術母稿。實畫、驗證、限制及交接見 docs/handoffs/2026-12-26-brave-guy-materials-water.md。
