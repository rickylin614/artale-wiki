# Artale Wiki · 冒險筆記

繁中 Artale 靜態資料站。獨立專案，不依賴 japanword 或後端服務。

- 網站：https://rickylin614.github.io/artale-wiki/
- 個人首頁：https://rickylin614.github.io/ （導向本站）
- 怪物、掉落道具、地圖雙向查詢與可分享的詳細頁
- 17 個進階職業與初心者／貴族技能索引；官方 11/24 改版表優先
- 每個技能可點選 Lv.1 到滿級，亦可一次查看完整等級表；官方逐級值、來源參考與待確認數值分開標記
- 純新手與有預算路線、拆魚屋／租增益成本比較
- 祝福角色養成參考、巴哈攻略與問題索引
- 桌面／手機介面，搜尋 `/` 快捷鍵
- 依指定楓情報頁面重做木紋導覽、橘色立體按鈕、雙線面板、描邊標題與遊戲圖示；尊重系統減少動態效果設定
- 技能頁直接排列全部職業分支，並依劍士、法師、弓箭手、海盜、盜賊與初心者分類；其餘頁面提供地區、道具、文章等副分類，沒有下拉選單
- 全站搜尋支援滑鼠與方向鍵／Enter，能直接前往怪物、技能、地圖與道具；深色模式保留個人設定
- 詳情沿用整頁排版，頁首與側欄持續可操作；技能逐級表不再藏在浮動視窗中
- 篩選條件保留在網址，可分享、重新整理；關閉技能詳情後維持原篩選

## 本機啟動與驗證

需求：Node.js 24 以上。

```sh
npm ci
npx playwright install chromium
npm run preview
```

開啟 http://127.0.0.1:4173 。驗證與靜態輸出：

```sh
npm test
npm run build
```

`dist/` 只包含網站與正規化事實資料。原文快取、套件、測試輸出及本機盤點不部署。

## 資料與更新

`data/manifest.json` 記錄資料來源網址、取得日期、SHA-256 與收錄統計。日期代表取得日，不代表來源內容已在遊戲內重新測試。

```sh
npm run collect
npm run collect:forum
npm run editorial
npm test
npm run build
```

採集腳本讀取公開資料；不執行遠端 JavaScript。既有技能表以有運算上限的 AST 白名單解析常數、陣列與資料計算式；拒絕任意函式呼叫、動態型別、I/O 與原型存取。官方頁面的逐級陣列直接從內嵌 JSON 解析；缺少的值不從滿等或區間插補。論壇掃描僅 Artale 分板前八頁，取首篇更新日，限攻略與相關問題；不宣稱完整採集全站。遇到 429 應停止，使用既有快照，不重試繞過限制。

`data/skill-coverage.json` 列出各職業的逐級覆蓋與缺項。現有快照有 496 個路線技能項目、11,273 個等級位置，其中 10,982 個等級位置有來源數值（4,110 個位置包含官方逐級欄位），291 個位置仍待確認。來源參考不代表已在現行遊戲逐項驗證。改名卡片以官方技能 ID 對應，避免把「舊名 → 新名」再列為另一個技能。

技能介面參考 [楓情報技能頁](https://kafuffu20.com/artale/skills/) 的逐級查詢方式；受其使用條款限制，未批次下載或匯入該站 424 筆技能資料。若要與該站全量數值逐項一致，需要有可供重新發布的授權資料匯出。

`scripts/editorial.mjs` 是人工選文與編輯摘要；新文章應先人工核實適用職業、機體、版本與條件再補入。第三方來源改變結構時，採集應修正並重新測試。公開站不會自動在使用者瀏覽時抓第三方網站。

`node scripts/collect.mjs --offline` 可在本機已有 `.cache/` 的情況下重新正規化，屬轉換日，不代表重新連線取得。首次採集的原始時間另保存在 receipts 中。

## 來源與版本界線

| 來源 | 用途 |
| --- | --- |
| [Artale Drop](https://a2983456456.github.io/artale-drop/) | 公開的怪物、掉落、地圖事實；其自身說明資料多來自 Artale Monster Database |
| [Artale 官方](https://artale.live/tw/patch-notes/cygnus-knights/flamewizard) | 各職業官方改版前後表格 |
| [阿泰爾工具箱](https://jonesgoober8433-lab.github.io/boa19950303-artale/index.html) | 技能事實基底與11/24版本索引，不複製作者介面或說明文章 |
| [ArtaleMapleStory](https://www.artalemaplestory.com/zh) | 對6隻新加坡怪物核對 HP／EXP，並參考地圖所屬地區；保留來源差異 |
| [巴哈 Artale 分板](https://forum.gamer.com.tw/B.php?bsn=79354&subbsn=12) | 攻略及問題的來源索引，少量摘要與原創編輯建議 |
| [楓情報](https://kafuffu20.com/artale/) | 介面參考、地圖名稱與英文名對照及補充查詢連結；不匯入其技能數值或說明文章 |
| [楓葉之城](http://www.crazygame.idv.tw/maple/) | 舊版事實參考表，獨立於 Artale，不作現行版本練功結論 |

抗性空白表示未知，不等於一般×1。只有列出的元素才有證據；不能把其他元素推定正常。資料收錄不代表當前服已開放；掉落清單不提供機率。

來源有少數不同怪物共用相同圖片 ID；本站用獨立記錄鍵保存，不合併或替原站猜測真正 ID。來源 ID 與重複警示在詳情中顯示。

本機 MapleStory Worlds 快取只做有範圍、唯讀盤點；未取得可驗證的明文抗性表。未讀取遊戲記憶體、未解密二進位快取。本機路徑、記錄檔及資產不會公開。`scripts/audit-local.mjs` 僅供明確授權下本機執行。

## 發布

`main` 推送會執行 Playwright 功能／資料關聯檢查，通過後建置 `dist/` 並部署 GitHub Pages。資料蒐集不在 CI 中自動執行，避免未經檢視的新資料直接發布。

前端沒有執行期 npm 依賴。Cheerio 等只供本機匯入，Playwright 只供測試；不部署到網頁。第三方 parser 的相容版本仍可能有開發期 advisory，應持續追蹤上游修補，避免對不受信任／超大資料執行匯入。

本站原創介面與編輯內容不授予第三方遊戲資料的再授權。遊戲名稱、數值及素材權利歸原權利人；原文內容與整理歸各來源作者。公開 repo 不等於第三方素材可任意再利用。

## 怪物圖像與地圖識別

怪物圖像快照共 1,008 / 1,034 筆：403 筆取自 Artale Drop 的 `image/{中文怪物名稱}.png`，另外 605 筆使用 MapleStory.IO 原版圖像參考；不以原版圖像版本推定 Artale 數值。26 筆舊活動字母怪 A–Z 尚無可用原圖，介面明示缺圖。圖片保存在 `assets/monsters/`，各筆來源列於 `data/monster-artwork.json`，可執行 `npm run collect:monster-artwork` 更新。原站三筆 PNG 網址實為 GIF，本站保留正確檔案格式。

地圖以穩定記錄鍵連結，名稱不作唯一主鍵。原始 1,024 個名稱經核對為 1,019 筆地圖；僅合併已對應同一參考 ID、名稱與地區相符的五組別名。818 筆含原版版本參考 ID，其餘保留獨立來源鍵；這不代表已由 Artale 客戶端驗證 ID。區域依原始明確地區、楓情報名稱／英文名與 ArtaleMapleStory 地區頁交叉對照，未確認者保留「區域待核對」，不再用「隱藏地圖」作為地區分類。原始隱藏名稱仍可搜尋與連結。存在名稱、區域或版本對應衝突時不強行合併。

`data/map-identities.json` 保留原始名稱對應、候選 ID 與參考來源。`scripts/collect-map-identities.mjs` 使用本機 `.cache/map-catalog-reference.json`、`.cache/map-regions-reference.json`、GMS83／TMS209 地圖名稱索引重建對應；來源快取不公開上傳。一般採集會套用已檢視的識別對應，避免更新後退回僅按名稱分類。
