# 社會科複習島

國中社會科（108 課綱）的 3D 島嶼複習網站。歷史、地理、公民共 9 座島、58 個章節，含航線等共 3,870 題。

公開網址：https://lutm6666.github.io/social-studies-review-island/

[58 座章節地標的前後對照、手機畫面及測試方法](review/phase2/README.md)

## 功能

- 9 座群島，每個章節是一座有代表模型的小島，島上有特色小人
- 題庫：精寫題、素養情境題、圖表判讀題（氣候圖、人口金字塔、產業結構），加上資料表生成的配對題與因果題
- 今日複習（間隔複習：答對後隔 1、3、7、14、30、60 天再出現）
- 錯題島：所有答錯的題目變成漂流瓶，可集中重練、依科目篩選
- 會考模擬（跨島混合計時）、題目搜尋
- 因果航線（臺灣史島、世界史島、中國與東亞史島）與跨科航線（小船往返各島）
- 小島隨答對題數成長、錯太多會起霧；全部章節小島都升級時，主島也跟著插上彩旗、點起燈籠、燃起聖火與金光環繞，並有升級徽章、彩帶、光柱與煙火慶祝，島名旁顯示星級
- 背景音樂（即時合成的輕柔旋律與海浪聲）與互動音效，可分別開關，右上角喇叭按鈕一鍵靜音
- 領航員導覽、天空依實際時間變化（也可固定白天／黃昏／夜晚）、省電模式、大字模式
- 介面可收合：左上面板可縮小、精簡卡片、右上眼睛按鈕（快捷鍵 H）只看小島；寬螢幕時卡片移到左側
- 進度備份：下載備份檔或複製備份代碼，到其他裝置匯入合併
- 每題解說旁有「回報錯誤」，會開啟已填好題號與內容的 GitHub 回報頁
- 可加到手機主畫面，第一次開啟後沒有網路也能複習

不出年份題與事件排序題。

## 使用

直接開啟 `index.html` 即可，不需要安裝。作答紀錄存在瀏覽器的 localStorage，換裝置前可用「進度備份」匯出；在 claude.ai 的 Artifact 版本中則會同步到帳號。

## 部署

整個資料夾是靜態網站，可直接放到 GitHub Pages 或 Netlify：

- **Netlify Drop**：把這個資料夾（或 `site.zip`）拖到 https://app.netlify.com/drop
- **GitHub Pages**：Settings → Pages → Branch 選 `main`、資料夾選 `/ (root)`

## 開發

題庫與程式在 `src/`，修改後執行：

```bash
python3 build.py
```

會產生 `index.html`（一般網站用，含分享預覽與離線功能）、`sw.js`、`manifest.webmanifest`，以及 `artifact.html`（claude.ai Artifact 用）。

| 檔案 | 內容 |
|---|---|
| `src/app.html`、`src/app.js` | 介面與 3D 場景 |
| `src/deco.js`、`src/people.js`、`src/models_wip.js` | 裝飾、小人、章節模型 |
| `src/landmarks.js`、`src/landmark_notes.js` | 章節近景細節、地標觀察提示 |
| `src/engine.js`、`src/dsl.js` | 題庫引擎與題目速寫工具 |
| `src/hand_twh_*.js`、`src/gen_twh.js` | 臺灣史島題庫 |
| `src/data_*.js` | 其他各島題庫、情境題、圖表題、補充說明 |
| `src/links_*.js` | 因果航線與跨科航線 |
| `src/data_new.js` | 之後新增的題目（固定排在所有舊題之後） |

### 新增或修改題目

作答紀錄用題號保存，而題號依排列順序編。舊題移位的話，學生的錯題與複習日期會對到別的題目，所以：

- **新題**加在 `src/data_new.js` 的最後面，不要插進舊表。
- **舊題**可以改錯字、改寫，但不要刪除列、調換順序；要換考點時另外出新題。
- 改完依序執行（需要 Python 3.10 以上與 Node.js 22 以上）：

```bash
python3 build.py
node tests/lock-ids.cjs --update
node --test tests/*.test.cjs
```

`lock-ids.cjs` 會列出新題與改寫的題目；舊題號移位時會拒絕更新。最後一行會用電腦裡的 Chrome 或 Edge 確認舊紀錄讀得到。

請開 PR，不要直接推到 `main`：GitHub Pages 會直接發布 `main`，自動檢查要在合併前跑完才擋得住。

題目由 AI 協助撰寫，未逐題對照教科書；發現錯誤歡迎開 issue。
