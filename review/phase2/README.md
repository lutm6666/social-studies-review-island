# 社會科複習島｜第二階段地標對照

以 PR #3 第一階段 `2aec22ce6d8caba72a54141ce4b67f60fc0f9044` 作基準。九張圖依遊戲順序列出 58 座地標，左欄為第一階段，右欄為本次修改。每組使用相同的世界座標、日照、相機距離、方位及俯角，隱藏介面後直接擷取 WebGL 畫布。圖中時間固定為上午 11 點，使用減少動態效果。地標與人物是教學縮景，不按原物比例復原。

| 歷史 21 座 | 地理 17 座 | 公民 20 座 |
| --- | --- | --- |
| [臺灣史 8](twh.jpg) | [臺灣地理 8](twg.jpg) | [社會生活 6](soc.jpg) |
| [中國與東亞史 6](cnh.jpg) | [亞洲地理 5](asg.jpg) | [政治與法律 8](law.jpg) |
| [世界史 7](wdh.jpg) | [世界地理 4](wdg.jpg) | [經濟與全球 6](eco.jpg) |

![糖廠、排水風車與五院的前後對照](highlights.jpg)

## 如何讀這些模型

- 熱蘭遮城選取內城方形平面與四角稜堡。郊商碼頭、糖廠、加工出口區依序呈現貨物集散、運蔗鐵路和外銷裝卸。民主廣場以牌樓、標語牌和選票並置，呈現不同的政治參與方式。
- 晚清選擇機器工廠和蒸汽船。世界史末章改以二戰後的國際合作切入，會議代表站在取材自聯合國總部的縮景旁，旗幟顏色是示意。古代文物與多宗教建築採並列展示，並不表示它們都在同一地點或同時存在。
- 臺灣地圖以紅針標北。清水斷崖用山海相接的剖面，水庫用上下游水位差。東亞第二章改以港口調度員、沿海工廠和碼頭表現外銷區位。美洲以北美大平原的農業為例，兩極章取材自南極，避免將企鵝置於北極。
- 公民課以生活場景呈現抽象概念。五色柱代表我國中央政府五院，分工並非五院各自獨立而無須制衡。契約場景讓兩張椅子相向，強調雙方合意，不能從圖中推論契約一律必須蓋章。均衡點以虛線投影到價格軸及數量軸。
- 每章各有一則觀察提示，保留精簡卡片設定。提示與場景獨立於出題、選項、計分和帳號同步。

### 選材查核

| 模型線索 | 查閱資料 |
| --- | --- |
| 史前遺址與城堡 | [國家文化資產網，卑南考古遺址](https://nchdb.boch.gov.tw/city/TAITUNG/assets/overview/archaeologicalSite/20060501000006/) · [臺南市文化局，府城古蹟導覽](https://publications.culture.tainan.gov.tw/index.php?did=786&inter=publication&page=2) |
| 糖鐵與製糖 | [經濟部，虎尾糖廠五分車載蔗](https://www.moea.gov.tw/MNS/populace/news/News.aspx?kind=1&menu_id=40&news_id=124795) |
| 戰後國際合作 | [聯合國成立史](https://www.un.org/about-us/history-of-the-un) |
| 海岸與灌溉 | [國家公園署，清水斷崖](https://www.taiwan.nps.gov.tw/home/zh-tw/attractions/21010.html) · [農田水利署，桃園埤塘發展史](https://www.ia.gov.tw/zh-TW/media/StoryContent?a=109&id=479&listid=109&p=1) |
| 風車與低地排水 | [UNESCO，Kinderdijk-Elshout](https://whc.unesco.org/en/list/818/) |
| 五院與契約 | [總統府，憲法本文第五至九章](https://www.president.gov.tw/Page/94) · [法務部，民法第 153 條](https://mojlaw.moj.gov.tw/lawcontent.aspx?lawnumber=153&lsid=fl001351&typesort=3) |
| 少年保護與行政救濟 | [少年事件處理法](https://law.moj.gov.tw/LawClass/LawAll.aspx?PCode=C0010011) · [訴願法](https://law.moj.gov.tw/LawClass/LawAll.aspx?PCode=A0030020) |

## 手機畫面

| 螢幕 | 第一階段 | 第二階段 |
| --- | --- | --- |
| 390 × 844 | [直向原圖](portrait-before.png) | [直向原圖](portrait.png) |
| 844 × 390 | [橫向原圖](landscape-before.png) | [橫向原圖](landscape.png) |

![新版橫向畫面，側欄與模型並排](landscape.png)

### 同一操作下的繪製量

Chromium 147、SwiftShader、Three.js r128，觸控模擬、裝置像素比 3。白天、減少動態效果、全新進度。總覽取第 3 幀，近景由總覽選取政治與法律島第二章後再走 8 幀。讀取 Three.js 的 `renderer.info.render`，不含額外陰影通道。近景也反映新版取景和側欄的差異。

| 畫面 | 繪製呼叫，前 → 後 | 三角形，前 → 後 |
| --- | ---: | ---: |
| 直向總覽 | 454 → 336 | 180,444 → 157,838 |
| 直向五院 | 75 → 51 | 65,218 → 40,704 |
| 橫向五院 | 121 → 89 | 80,448 → 59,864 |

- 小型觸控裝置的 3D 畫布像素比上限由 2 降至 1.5，單幀像素量減少 43.75%。陰影貼圖改為 1024 × 1024。代價是遠處的細線及陰影邊緣較柔，文字介面維持原生解析度。
- 靜態模型保留索引、共用材質並按距離縮短繪製範圍。海浪在頂點著色器內位移，每座群島的浪帶合併繪製。手機閒置探索時限制更新頻率，操作與切換鏡頭時提高上限，進入背景取消繪圖排程。
- 這些數值僅描述模擬環境的繪製量。未量測實機 iPhone Safari 的幀率、發熱、記憶體壓力或瀏海安全區，未驗證外部 CDN、雲端帳號同步或正式站 Service Worker 更新。

## 重跑

在包含基準提交的完整 Git 工作目錄執行。需要 Python、Playwright、Chromium 及 Three.js r128。可用 `CHROME_BIN` 指定既有 Chromium。以下指令只開本機臨時測試站。

```sh
python3 build.py
python3 -m pip install playwright
python3 -m playwright install chromium
npm install --prefix /tmp/island-render three@0.128.0
export THREE_JS=/tmp/island-render/node_modules/three/build/three.min.js
python3 review/phase2/verify.py
python3 review/phase2/verify.py /tmp/island-shots
```

測試只在臨時 HTML 加入受控鏡位與取樣介面。觸控測試另跑正常排程，使用 Chromium 的觸控事件。照片指令輸出 before、after 各 58 張原始 PNG。配對圖使用這些畫面排版。

本次新舊兩版 `JSON.stringify(BANK)` 的 SHA-256 均為 `c9e2e5f7d5820a1e6ccdf432c6eba760447cf6d35e0611279e81feb6f082120d`。兩版都載入 3,870 個不重複題目 ID、86 人、16 條因果航線及 11 條跨科航線。測試從舊版建立作答、標記及未完回合，再載入新版比對題號、選項順序和紀錄。另檢查兩類航線出題、備份代碼、章節提示、步態、風車、省電切換、觸控旋轉縮放及會考作答。
