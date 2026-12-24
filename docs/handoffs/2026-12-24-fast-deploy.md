# 網站發布改用 GitHub Actions

- 流程在 `.github/workflows/deploy-pages.yml`，只下載要發布的檔案，不再抓整個倉庫，也不經過 Jekyll。
- 排除清單只有一份，在 `_config.yml` 的 `exclude`。新增母稿或審查圖時照舊加在那裡，一行一個完整路徑，不用萬用字元。名稱以 `_`、`.`、`#` 開頭的檔案和 `.md` 不發布。
- 只改筆記、`docs`、`game-library`、`_archive`、`.claude` 時不會重新發布。需要手動發布時，到 Actions 執行 Deploy site。
- 這次另外排除 `docs`、`assets/source`、`assets/records`，已核對首頁與四款遊戲的程式沒有引用。
- 刪檔前注意：星之旅途的 `assets/runtime/pic/archive` 由程式組出檔名，搜尋檔名會誤判為沒有使用。
- 2026-12-24 已把 Settings > Pages 的 Source 切到 GitHub Actions，由新流程發布。首次實測整趟 2 分 5 秒，原本約 6 分鐘。CDN 換版另需數十秒，換版後再驗正式站。
