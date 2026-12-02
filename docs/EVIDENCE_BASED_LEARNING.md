# Polyglot Lab — Evidence-Based Learning & Anti-Procrastination System

> Product direction set by Kai on 2026-12-02. Polyglot Lab moves from a "personal study log" to an **Evidence-Based Language Learning System** for learners who procrastinate, struggle to keep habits, or overestimate how much they have done. Implementation status is tracked at the end of this file.

A browser can verify which actions were taken, how many answers were right and whether content can be recalled. It cannot prove on its own that the learner was focused, understood, or did not cheat. Verification is therefore layered, and no single form of monitoring is assumed to prevent misreporting.

## 1. 產品定位調整

Polyglot Lab 不只是語言學習排程與紀錄工具，而是協助容易拖延的學習者持續執行學習、驗證練習成果，並根據實際表現調整學習計畫的個人學習系統。

核心原則：

- Minimise Manual Input：減少需要使用者自行輸入的資料。
- Track Observable Actions：自動記錄可觀察的學習行為。
- Verify Learning Outcomes：使用測驗、回想和實際輸出驗證學習成果。
- Reduce Procrastination：降低開始學習的阻力。
- Adapt to Actual Performance：根據實際練習結果調整後續任務。
- Respect Privacy：優先在本機處理資料，不使用隱蔽監控。
- Encourage Honest Progress：區分實際完成、部分完成和僅有操作紀錄的任務。

產品不應以懲罰使用者為核心，而應建立一個讓「開始學習更容易、虛報進度沒有好處、真實進步看得見」的環境。

## 2. 核心設計：從自我申報轉向學習證據

### 2.1 不再以勾選完成作為唯一依據

勾選完成會產生以下問題：使用者可能沒有真正開始學習、只打開教材就勾選完成、計畫任務被誤認為實際學習成果、累積時數與實際能力不一致。

任務狀態：

| 狀態 | 定義 |
| --- | --- |
| Planned | 已排入計畫，尚未開始 |
| In Progress | 已開始，正在執行 |
| Evidence Submitted | 已產生可驗證的練習證據 |

經過必要的驗證後，再將任務標記為：

- Verified：通過該任務要求的驗證。
- Partially Completed：完成部分要求。
- Needs Review：未通過或仍需要加強。
- Skipped：使用者選擇略過。

不要將「已完成操作」和「已掌握內容」混為一談。

### 2.2 區分四種指標

1. **Engagement**：是否開始、使用了哪些功能。
2. **Practice Completion**：是否完成指定練習。
3. **Performance**：練習的正確率、回想品質和輸出表現。
4. **Retention**：隔一段時間後，是否仍然記得並能使用內容。

完成 20 分鐘的句型練習，不代表已經掌握句型。只有能在不看答案的情況下回想或使用句型，才能取得相應的掌握度證據。

## 3. 自動學習監測系統

### 3.1 Session Tracking

開始任何學習任務時，系統自動建立 Study Session，記錄：Session ID、Task ID、Learning Material ID、Learning Unit ID、Start Time、Last Active Time、End Time、Active Duration、Idle Duration、Completed Activities、Assessment Results。使用者不需要自行輸入學習分鐘數。

### 3.2 Active Time Detection

不要直接將瀏覽器分頁開啟的時間視為學習時間。

- 任務開始時啟動計時。
- 頁面可見且有合理的互動時，累積 Active Time。
- 分頁切換到背景時，暫停或標記為非活動時間。
- 長時間沒有互動時，暫停有效學習計時。
- 使用者返回後，顯示繼續學習的選項。
- 使用者手動暫停時，不累計 Active Time。
- 頁面關閉或重新整理時，盡可能保存當前進度。

活動判定可以使用鍵盤輸入、滑鼠操作、練習提交、音訊播放控制等事件。注意：

- 不應將滑鼠移動本身當作學習證據。
- 不應因為使用者正在閱讀、聆聽或思考而過早判定閒置。
- 應根據任務類型調整閒置規則。
- Active Time 只代表可觀察的活動時間，不代表使用者一定專心。

### 3.3 不依賴手動輸入的資料

| 資料 | 自動化方式 |
| --- | --- |
| 學習時間 | Session Timer |
| 任務完成狀態 | 練習流程與驗證結果 |
| 答題正確率 | 自動評分 |
| 複習次數 | 練習事件紀錄 |
| 句型回想結果 | 使用者輸入後自動比對 |
| 單字記憶表現 | Flashcard 回答紀錄 |
| 教材進度 | 完成的 Learning Units |
| 間隔複習表現 | 到期複習結果 |
| 學習中斷 | Session 狀態與活動紀錄 |
| 每週學習報告 | 根據紀錄自動產生 |

只在必要時要求使用者選擇答案、錄音或提交短句。

## 4. 任務驗證機制

### 4.1 Chunks Learning

顯示句型和例句 → 隱藏參考答案 → 顯示情境或中文提示 → 使用者自行組句 → 自動檢查句型結構 → 顯示參考答案與差異 → 記錄結果。驗證資料：Attempt Count、Correct Structure、Missing Components、Response Time、Hint Usage、Final Result。不能只因為看過例句就判定完成。

### 4.2 Dragon English 100

Read → Understand → Retrieve（隱藏英文，根據提示回想）→ Compare（與參考答案比較）→ Apply → Review。掌握狀態根據回想結果和延遲複習結果決定：

- 第一次正確：Initial Recall。
- 當天再次正確：Same-day Recall。
- 隔天正確：Delayed Recall。
- 一週後正確：Retention Evidence。

時間間隔由排程演算法調整，單次答對不視為永久掌握。

### 4.3 Vocabulary Flashcards

先回答，再顯示答案。記錄：是否正確、是否使用提示、回答耗時、是否需要重新複習、延遲複習結果。自動評分：Correct / Almost Correct / Incorrect。使用者自行評估的記憶程度另外標記為 Self-rated Confidence，不與自動評分混在一起。

### 4.4 Listening & Shadowing

區分 Audio Started、Audio Completed、Comprehension Questions Answered、Transcript Viewed、Shadowing Attempts、Optional Recording Submitted、Retelling Completed。播放完成不代表理解；至少加入一個簡短的理解問題或口頭重述。沒有可靠的語音評估時，不自動宣稱發音達標。

### 4.5 SSS Extensive Reading

低干擾驗證：自動記錄閱讀 Session、實際閱讀的頁面或段落、保存閱讀進度、閱讀結束後可選擇回答一至兩題理解題、可標記太難或太容易、以長期閱讀量和理解表現共同評估。閱讀字數和頁數是活動指標，不是能力的直接證明。

### 4.6 Speaking Practice

自動記錄開始和結束時間、允許錄音（預設存在本機）、記錄是否完成指定提示、可與過往錄音比較。沒有語音評估時，「錄音完成」不等於「口說能力已驗證」。

## 5. 防止虛報完成的設計

### 5.1 取消無條件完成按鈕

| 任務 | 完成條件 |
| --- | --- |
| Vocabulary Review | 完成指定數量的答題 |
| Chunks | 完成句型回想與至少一次應用練習 |
| Dragon English 100 | 完成回想測試 |
| Listening | 完成指定聆聽與理解活動 |
| SSS Reading | 完成閱讀 Session，並保存閱讀進度 |
| Speaking | 完成指定口說提示或錄音練習 |

使用者仍可提早結束或略過任務，但系統如實記錄狀態，不計入已驗證完成。

### 5.2 隨機抽題

從已學內容隨機選題、混合新舊句型、隨機題目順序、避免固定提示、定期測試已 Mastered 的內容。不加入未教過的內容。

### 5.3 延遲複習驗證

Initial Practice → Short-term Review → Next-day Recall → Later Review → Long-term Retention Check。間隔由演算法依答題結果調整；延遲複習答錯就重新排入複習，不保留永久完成狀態。

### 5.4 任務完成證據

每個任務保存可追溯的 Evidence Record（設計範例，需與現有資料模型整合）：

```ts
interface LearningEvidence {
  id: string;
  taskId: string;
  sessionId: string;
  activityType: string;
  startedAt: string;
  completedAt?: string;
  activeDurationSeconds: number;
  attempts?: number;
  correctAnswers?: number;
  totalQuestions?: number;
  result: "completed" | "partially_completed" | "needs_review";
  verificationMethod: "automatic_score" | "recall_test" | "activity_log" | "reading_progress" | "recording_submitted";
  createdAt: string;
}
```

### 5.5 不要假裝能杜絕所有作弊

瀏覽器端個人網站無法完全防止修改本機資料、查看答案或模擬操作。驗證定位為降低虛報機會；優先改善結果的可信度；不導入高成本反作弊；不把低正確率或短學習時間解讀為不誠實。

## 6. 專為拖延型學習者設計的機制

- **One-click Start**：首頁最醒目的操作是「開始今天的學習」，直接開啟第一項任務（優先到期複習），自動建立 Session。
- **Minimum Viable Session**：「只學 5 分鐘」提供一項容易完成的練習（回想三個句塊、複習五張卡…），記錄為獨立短時段，不假裝已完成完整課表。
- **Adaptive Task Size**：經常中途停止時，拆短任務、減少新內容、增加短複習、提供「繼續上次進度」。依據是可觀察的中斷模式，不標記使用者懶惰。
- **Resume Learning**：恢復未完成的單元、保留已提交答案、不重複計算、顯示下一個具體操作（「你上次完成了 3/5 題，繼續完成剩下的 2 題」）。
- **Missed-day Recovery**：不清空進度、不重置掌握內容、不強迫補完累積任務，重新計算最值得練習的內容，優先到期複習和短任務。

## 7. 自動調整每日學習計畫

保留預設 120 分鐘、英文 70% / 日文 30%，但考慮：當日可用時間、到期複習數、最近表現、未完成的核心任務、進行中的教材、容易中斷的任務類型。順序：高優先到期複習 → 尚未穩定的內容 → 當前教材新單元 → 額外閱讀或自由練習。超出時間時自動縮小任務量。所有自動調整都能在設定中查看與修改。

## 8. 可信度導向的 Dashboard

- **Today's Activity**：Active Learning Time、Sessions Started、Activities Completed、Planned vs Actual Active Time。
- **Learning Evidence**：Questions Answered、Recall Accuracy、Units Practised、Units Due for Review、Recent Delayed Recall Results。
- **Learning Progress**：New Units Introduced、Units Practised Successfully、Units Requiring Review、Retention Trend。
- **Progress Labels**：Planned、Practised、Verified、Retention Confirmed、Needs Review。

不用單一分數宣稱整體語言程度。

## 9. 隱私與本機資料原則

Session、答題結果、錄音預設只存在本機（IndexedDB）。不使用攝影機監控、不做隱蔽鍵盤監控、不自動傳送活動資料給第三方、不因切換分頁推斷不誠實。提供清楚的匯出、刪除與重設。未來的雲端分析或 AI 評估必須先說明並取得同意。

## 10. 技術實作建議

沿用 Next.js、TypeScript、Dexie、IndexedDB。新增或調整：StudySession、ActivityEvent、LearningEvidence、AssessmentAttempt、ReviewSchedule、LearningUnitProgress。

1. 統一的事件紀錄格式。
2. 以 Task ID 和 Session ID 關聯資料。
3. 防止重新整理或重複提交造成重複計算。
4. 保存中斷前的進度。
5. 只保存有助於學習評估的必要事件。
6. 資料遷移保留現有歷史紀錄。
7. Vitest 測試計時、暫停、恢復、答題和複習排程。
8. 區分原始事件、計算指標和使用者自我評估。

## 11. 開發優先順序

- **Phase A — Reliable Tracking**：自動計時、Active / Idle、暫停和恢復、防止重複計時、自動保存。
- **Phase B — Verified Practice**：Chunks 回想、Vocabulary 答題、Dragon English 100 中翻英、自動評分、Learning Evidence。
- **Phase C — Adaptive Review**：到期複習、延遲回想、錯誤重新排程、依表現調整任務量。
- **Phase D — Anti-Procrastination UX**：One-click Start、5-minute session、Resume、Missed-day Recovery、自動調整每日任務。
- **Phase E — Evidence Dashboard**：實際活動時間、正確率、掌握度變化、延遲複習表現、每週報告。

先確保系統能可靠記錄實際練習，並讓答題結果影響後續安排；不要先開發複雜的監控或 AI 評估。

## 12. 產品成功標準

Time to First Action、Session Completion Rate、Active Practice Time、Recall Accuracy、Delayed Recall Accuracy、Recovery Rate、Learning Transfer。這些指標用來改善系統，不用來懲罰使用者。

**Make learning easy to start, difficult to fake, and measurable through real practice.**

三個關鍵決策：自動計時但不把計時當成學會；用主動回想驗證學習；根據實際表現調整下一步。監控要做成**透明的學習教練**，不是隱蔽的監視器：使用者知道系統記錄了什麼、為什麼任務尚未驗證、怎樣才能通過。

## Implementation status

| Phase | Status |
| --- | --- |
| A — Reliable Tracking | **Done.** `useStudyTimer` on the unit page and in review: counts only visible time with real input (keys, taps, scroll, typing, media controls; never bare mouse movement), idle allowance by task type (90 s flashcards, 3 min recall, 5 min reading), manual pause, at most 5 s per tick so sleep or throttled tabs add nothing. Saved every 10 s with `put` by session id, so refreshes and re-saves never double-count. |
| B — Verified Practice | **Partly.** Typed 中翻英 recall is auto-checked (word-overlap F1 with contraction handling; Correct / Close / Far off) and stored as `autoScore` / `autoVerdict`, apart from the learner's own grade. Daily tasks are verified from evidence: timed minutes (75% of plan) + answers (chunks 3 recalls, vocabulary 5 cards, speaking 2 written sentences). Ticking a task is kept but labelled self-reported and never counted as study time. Typed answers for vocabulary/chunk flashcards are next. |
| C — Adaptive Review | Partly in Milestone 2 (due-first plan, fewer new units when reviews pile up). |
| D — Anti-Procrastination UX | **Started.** "Start today's learning" opens the next exercise (due reviews, then the course); "Just 5 minutes" opens a timed 5-minute review or one sentence, recorded as a short session. Resume and missed-day recovery are next. |
| E — Evidence Dashboard | **Started.** Today shows planned vs actual timed minutes, verified task count, and self-reported minutes separately. The weekly stats page still sums all minutes; separating it is part of Phase E. |

Older study sessions (before the timer) have no `source`: they are treated as self-reported.
