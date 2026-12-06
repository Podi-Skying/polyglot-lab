# 英文挑戰餐廳：專業服務生訓練（設計稿）

Kai 的需求（2026-12-06）：「要額外在首頁創建一個英文挑戰餐廳，幫助玩家成為一位專業的服務生，上網查找澳洲餐廳服務生專業對話，模擬客人點單有什麼特殊要求（例如 gluten free 等等），要怎麼應對回答澳洲英文客人問題。」附件：一份中餐廳的菜單和酒單 PDF。

狀態：**設計已確認**（Kai 2026-12-06：菜單用 B、職級和三顆星 OK）。地圖美術圖等 Kai 看過預覽再接進地圖。

## 核心想法

- **一個班次就是一輪練習。** 玩家在餐廳上一個班，一桌一桌接客人。每桌客人有自己的個性和特殊要求。
- **安全第一，禮貌第二，推薦第三。** 評分照這個順序。說錯過敏資訊是最嚴重的錯，比不禮貌更嚴重。
- **不知道就去問廚房。** 遊戲教的第一條規則：客人說有過敏或乳糜瀉（coeliac），服務生不靠記憶回答，要說 "Let me check with the kitchen"，並在點單上標記。
- **澳洲英文。** 客人講澳洲說法（"How ya going?"、"Are you right for drinks?"、"Can we grab the bill?"、"Could we split it?"），語音用 en-AU。
- **照共用流程。** 一個班次照 `docs/PRACTICE_FLOW.md`：答題迴圈、訂正回合、結算報告、下一步。

## 1. 地圖入口

世界地圖上加一個新地點「港灣餐廳」，放在出發的小鎮旁邊（海邊）。點開後進到餐廳大廳：

```mermaid
flowchart LR
  MAP{{世界地圖 /}} --> R[港灣餐廳 /restaurant/]
  R --> SHIFT[開始班次 /restaurant/shift/]
  R --> MENU[菜單和酒單 /restaurant/menu/]
  R --> PHRASE[服務生用語卡 /restaurant/phrases/]
  R --> RANK[我的職級與紀錄]
  SHIFT --> REPORT[班次結算]
  REPORT --> MAP
```

- **菜單和酒單**：上班前可以看。每道菜有標記：GF（可做無麩質）、辣度、含堅果、含海鮮、素食。
- **服務生用語卡**：班次裡學到的句子會變成卡片，照 Leitner 規則複習，跟單字卡一樣。

## 2. 一個班次：服務流程

每個班次 4 桌客人。每桌照真實的服務順序走，每一步是一題：

```mermaid
flowchart TD
  A([客人進門]) --> B[1. 招呼帶位<br/>訂位、人數、靠窗座位]
  B --> C[2. 點飲料<br/>酒單、RSA 查證件]
  C --> D[3. 介紹菜單<br/>主廚推薦、今日海鮮、分享式吃法]
  D --> E[4. 點菜與特殊要求<br/>過敏、無麩質、素食、不辣]
  E --> F{需要問廚房嗎？}
  F -- 是 --> G[5. 跟廚房確認<br/>點單標記過敏]
  F -- 否 --> H
  G --> H[6. 上菜與回訪<br/>菜色介紹、問 How is everything?]
  H --> I[7. 處理問題<br/>上錯菜、等太久、客訴]
  I --> J[8. 甜點與結帳<br/>分開付、週日附加費、刷卡]
  J --> K([送客])
```

不是每桌都會遇到第 5 步和第 7 步：客人的要求決定題目。

## 3. 每一題怎麼答

```mermaid
flowchart TD
  Q([客人說話：文字＋澳洲口音語音]) --> T{題型}
  T -- 選回應 --> C1[三個回應選一個<br/>專業、太隨便、資訊錯誤]
  T -- 查菜單 --> C2[客人問：哪些無麩質又不辣？<br/>從菜單點出符合的菜]
  T -- 寫點單 --> C3[把客人的話寫成點單<br/>菜名＋數量＋標記 GF／NUT／MILD]
  T -- 說出關鍵句 --> C4[打出關鍵句<br/>例如 Let me check with the kitchen]
  C1 --> J{判定}
  C2 --> J
  C3 --> J
  C4 --> J
  J -- 安全錯誤 --> S[紅牌：說明為什麼危險<br/>進錯題本，一定進訂正回合]
  J -- 不夠禮貌或漏推薦 --> P[黃牌：給更好的說法]
  J -- 正確 --> OK[客人滿意度上升]
  S --> N([下一題])
  P --> N
  OK --> N
```

回應選項的設計：

| 選項 | 例子（客人：I'm coeliac. Is the fried rice OK?） | 結果 |
| --- | --- | --- |
| 專業 | "Our fried rice can be made gluten free. I'll let the kitchen know you're coeliac so they avoid cross-contact. Is that a medical allergy, or a preference?" | 正確 |
| 太隨便 | "Yeah nah, should be fine, mate." | 黃牌：沒確認，太隨便 |
| 資訊錯誤 | "Yes, it's totally gluten free." | 紅牌：菜單寫的是「可做成無麩質」，不是本來就無麩質；沒提醒廚房 |

## 4. 客人的特殊要求（題庫主題）

| 主題 | 客人可能說 | 服務生要做到 |
| --- | --- | --- |
| 無麩質／乳糜瀉 | "I'm coeliac." "Anything gluten free?" | 分清楚「可做成無麩質」和「本來無麩質」；醬油通常含小麥；告訴廚房避免交叉接觸 |
| 食物過敏 | "I'm allergic to peanuts / shellfish." | 問嚴重程度；不靠記憶回答；點單標記；跟廚房確認 |
| 素食／純素 | "I'm vegetarian." "Is it vegan?" | 素食不等於純素（蛋、蠔油、魚露）；推薦符合的菜 |
| 辣度 | "Not too spicy, please." "How hot is it?" | 解釋辣度標記；問能不能做小辣 |
| 分享式點菜 | "How many dishes should we get?" | 解釋中餐分享吃法，建議份量 |
| 時價海鮮 | "How much is the crayfish?" | 以重量計價（每 100 克），先告知大約重量和價格 |
| 預訂菜 | "Can we have the duck?" | 有些菜要提前一天預訂 |
| 飲料與酒 | "What goes with seafood?" "Can I see some ID?" | 推薦酒；RSA：查證件、拒絕喝醉的客人 |
| BYO 與開瓶費 | "Can we bring our own wine?" | 照店家規定回答，說明開瓶費 |
| 結帳 | "Can we split the bill?" "Why is there a surcharge?" | 分開付；週日和國定假日附加費；最低消費 |
| 客訴 | "This isn't what I ordered." "We've been waiting ages." | 道歉、不辯解、馬上處理、告知時間 |

## 5. 評分與職級

```mermaid
flowchart LR
  A[見習生 Trainee] -- 3 個班次無紅牌 --> B[服務生 Waiter]
  B -- 解鎖過敏與客訴桌 --> C[資深服務生 Senior]
  C -- 解鎖酒單與 RSA --> D[領班 Head Waiter]
```

每桌結束有三顆星：

1. **安全**：過敏、無麩質、RSA 都處理對。紅牌就沒有這顆星。
2. **服務**：用語專業、有禮貌、主動回訪。
3. **推薦**：適時推薦主廚推薦菜、配酒、甜點。

班次結算照共用的 `RoundReport`：哪幾句說錯、正確說法和原因、哪些用語卡升級、下一步。

## 6. 菜單從哪裡來

**Kai 選 B：直接用附件的真實菜單和酒單。**

Kai 附的菜單和酒單是真實餐廳的。這個專案是公開的 GitHub repo，網站也是公開的。我想到三種做法：

| 做法 | 優點 | 缺點 |
| --- | --- | --- |
| A. 原創菜單（建議） | 可以公開；我參考附件的結構寫一份虛構的海邊中餐廳菜單：一樣有無麩質標記、辣度、時價海鮮、套餐、提前預訂的菜、週日附加費 | 菜名和價格跟真的餐廳不同 |
| B. 直接用附件的菜單 | 跟真實工作完全一樣 | 菜單和酒單會公開在網路上，需要 Kai 同意，也最好先問過餐廳 |
| C. 原創菜單＋私人匯入 | 公開版用原創菜單；Kai 自己在設定裡匯入真實菜單，只存在自己的瀏覽器 | 要多做匯入功能 |

## 7. 實作順序（確認後）

1. 餐廳資料：菜單、酒單、客人個性、題庫（原創，全年齡）。
2. 地圖新地點和餐廳大廳頁。
3. 班次頁：四種題型、評分、紅黃牌、白貓回饋。
4. 結算和用語卡（接 Leitner）。
5. 地圖新地點的美術圖。

## 參考資料

- 過敏客人的服務流程：[Tabres: What to do when a guest says "I have an allergy"](https://tabres.com/articles/what-to-do-when-a-guest-says-i-have-an-allergy)
- 乳糜瀉客人在餐廳的需求：[Celiac Disease Foundation: Dining and Social Eating](https://celiac.org/gluten-free-living/dining-and-social-eating/)
- 澳洲餐飲業過敏資訊：[FSANZ: Allergy information for the food service industry](https://www.foodstandards.gov.au/consumer/foodallergies/food-allergen-portal/Allergy-information-for-the-food-service-industry)、[Tasmanian Department of Health: Allergen management in food businesses](https://dhhs.tas.gov.au/node/8081)
- 塔斯馬尼亞 RSA：[Tasmanian Treasury: Intoxication guidelines](https://www.treasury.tas.gov.au/Documents/Intoxication.pdf)
- BYO 與開瓶費：[Yellow Pages: What is BYO and corkage?](https://www.yellowpages.com.au/articles/restaurants/what-is-byo-and-corkage)
