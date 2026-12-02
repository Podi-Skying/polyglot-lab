# Polyglot Lab — Learning Materials System

## 學習教材系統：教育設計與功能規格建議

**核心目標：** 建立一套以教材為基礎、以主動學習為核心、以實際語言能力為評量標準的個人多語言學習系統。

**設計原則：教材負責提供學習內容，學習方法負責處理內容，學習紀錄負責確認學習成果。**

> Status: approved direction for the next phase (2026-12-02). Implementation notes for this repository are at the end of this document.

---

# 1. 教育設計理念

目前 Polyglot Lab 已經具備每日課表、學習時間分配、任務追蹤和統計功能，但還缺少教材與學習任務之間的連結。

建議新增 Learning Materials System，解決以下問題：

1. 每天的學習任務應該使用什麼教材？
2. 一本教材應該如何拆分成容易完成的學習單元？
3. 如何把教材內容轉化成 Chunks、Vocabulary 和 Grammar？
4. 如何透過聽、說、讀、寫進行多次練習？
5. 如何判斷自己是真的學會，而不是只看過教材？
6. 如何安排複習，避免學完之後很快遺忘？

核心學習流程：

**Select → Understand → Extract → Listen → Imitate → Retrieve → Apply → Review → Assess**

教育設計原則：

| 原則 | 實際應用 |
| --- | --- |
| Comprehensible Input | 選擇目前程度能理解大部分內容的教材 |
| Active Recall | 不只重新閱讀，要練習不看答案回想 |
| Spaced Repetition | 根據記憶表現安排複習 |
| Retrieval Practice | 透過中翻英、句型重建和口頭回答測試記憶 |
| Contextual Learning | 在完整句子和真實情境中學習單字 |
| Deliberate Practice | 針對錯誤和弱點安排下一次練習 |
| Interleaving | 適度混合不同句型和學習內容 |
| Extensive Reading | 保持大量、低壓力且符合程度的閱讀 |

重要原則：學習時間、完成教材數量和背誦句子數量都不能直接代表語言能力。系統應該另外記錄理解程度、回想正確率和實際應用能力。

---

# 2. 教材分類架構

建議新增 Materials 頁面，依照教材類型分類。

## 2.1 五大教材類型

### A. Textbooks & Structured Courses

有明確章節、課程順序和教學目標的教材。例如：ドラゴンイングリッシュ基本英文100（修正版）、Oxford English Grammar Course、英文與日文文法教材、自己建立的課程與學習筆記。

主要用途：系統化學習文法、建立句型結構、累積核心句子、按照章節完成課程。

### B. Listening Materials

以聽力和口說模仿為主。例如：BBC Learning English、6 Minute English、ABC News Australia、TED-Ed、Japanese with Shun、Nihongo con Teppei、Comprehensible Japanese。

主要用途：Listening comprehension、Shadowing、Pronunciation、Intonation、Speaking fluency。

### C. Reading Materials

以 SSS Extensive Reading 為主。例如：Oxford Bookworms、Penguin Readers、Tadoku graded readers、Comprehensible Japanese reading materials、自己收藏的文章。

主要用途：閱讀理解、增加詞彙接觸量、熟悉自然語序、建立閱讀速度。

### D. Real-life Materials

來自真實生活的語言素材。例如：Restaurant conversations、Workplace communication、University lectures、Job interviews、Emails、News articles、Travel conversations、Japanese daily conversations。

主要用途：學習自然表達、建立情境詞彙、將課堂知識應用於生活、提高實際溝通能力。

### E. Personal Learning Materials

使用者自行建立或匯入的內容。例如：自己收藏的英文句子、日本朋友傳送的日文訊息、工作中遇到的英文表達、自己寫錯的英文句子、個人錄音、個人學習筆記。

主要用途：個人化學習、Mistake Bank、真實生活應用、建立個人語料庫。

---

# 3. 教材管理頁面（Materials Library）

建議新增網址：`/materials/`

## 3.1 教材總覽

顯示：教材總數、正在學習的教材、已完成的教材、待開始的教材、最近使用的教材。

每本教材以卡片顯示：

| 欄位 | 說明 |
| --- | --- |
| Title | 教材名稱 |
| Language | 學習語言 |
| Material Type | 教材類型 |
| Learning Method | 對應學習方法 |
| Difficulty | 難度 |
| Progress | 完成進度 |
| Status | Not Started / In Progress / Completed |
| Last Studied | 最近學習日期 |

支援：搜尋教材、按語言篩選、按類型篩選、按程度篩選、收藏、編輯、封存、刪除。

## 3.2 新增教材

1. 手動建立教材。
2. 匯入 PDF。
3. 匯入 TXT 或 Markdown。
4. 新增外部教材網址。
5. 手動新增單字、句子和學習筆記。
6. 匯入 JSON 格式的個人教材資料。

注意：

- 外部網址只需要儲存來源和連結，不應假設所有網站都允許自動抓取內容。
- PDF 匯入應支援文字抽取；如果是掃描版 PDF，應提示使用者可能需要 OCR。
- 教材匯入後，必須允許使用者檢查及修正抽取結果，不能直接假設 OCR 或 PDF 文字抽取完全正確。

---

# 4. Learning Unit：教材學習單元

這是整個教材系統最重要的設計。不要只記錄使用者讀到第幾頁，而是把教材拆成可以獨立練習和評量的 Learning Units。

例如《ドラゴンイングリッシュ基本英文100》可以建立 Course: Dragon English 100，Unit 001 – Unit 100。

每個 Unit 可以包含：

| 欄位 | 內容 |
| --- | --- |
| Unit ID | 唯一識別碼 |
| Original Content | 原始教材內容或私人引用 |
| Translation | 中文翻譯 |
| Grammar | 文法重點 |
| Chunks | 核心句塊 |
| Vocabulary | 重要單字 |
| Sentence Pattern | 句型結構 |
| Difficulty | 難度 |
| Learning Status | 學習狀態 |
| Review Status | 複習狀態 |
| Notes | 個人筆記 |

每個 Unit 應該可以獨立完成以下練習：

1. Read：閱讀原句。
2. Understand：理解意思和文法。
3. Extract：提取 Chunks 和 Vocabulary。
4. Listen：聆聽正確發音。
5. Imitate：模仿語調和發音。
6. Retrieve：不看答案回想原句。
7. Apply：使用句型建立自己的句子。
8. Review：安排間隔複習。

不要強制每個教材都使用相同的學習流程。例如，閱讀教材不一定需要完整的 Shadowing 流程。

---

# 5. Dragon English 100 專屬課程

建議新增：`/materials/dragon-english-100/`

教材名稱：**Dragon English 100 — Sentence Mastery Course**

這是英文學習的重要核心教材，應該與一般單字庫分開管理，但允許兩者互相連結。

## 5.1 課程儀表板

顯示：Total Sentences: 100、Not Started、Learning、Mastered、Due for Review、Overall Progress。

每句顯示自己的學習狀態：New、Learning、Practising、Reviewing、Mastered。

Mastered 不應只由閱讀完成決定，必須通過主動回想測試。

## 5.2 單句學習介面

**A. Sentence**：英文原句、中文翻譯、發音音訊（有合法音源時）、使用情境。

**B. Grammar Analysis**：核心文法、句子結構、主詞與動詞、子句關係、重要語法現象。

**C. Chunk Extraction**：將句子拆成可以重複使用的語言單位，例如 `I'm not sure whether...`、`The main reason is that...`。實際 Chunks 必須根據教材原句提取，不應為了增加數量而任意拆分。

**D. Vocabulary**：單字、詞性、中文解釋、常見搭配、例句。

**E. Sentence Transformation**：替換主詞、替換動詞、替換時間、替換情境、改寫句型、自行造句。

**F. Active Recall**（中翻英練習）：

1. 顯示中文提示。
2. 使用者自行輸入英文。
3. 提交後顯示參考答案。
4. 使用者檢查差異。
5. 記錄錯誤類型。
6. 安排下次複習。

系統應允許合理的不同英文表達，不應只接受唯一標準答案。

## 5.3 每日學習安排

建議每天學習 2–3 個新句子，但新句子數量應根據使用者的複習負擔調整。例如：2 個新句子、3 個舊句子複習、1 個句型替換練習、1 個口頭輸出練習。

不要只追求 100 句全部完成。真正的目標是能夠在沒有教材提示的情況下，自然地使用句型。

## 5.4 複習標準

| 評估項目 | 內容 |
| --- | --- |
| Comprehension | 能否理解句意 |
| Grammar | 能否解釋主要結構 |
| Recall | 能否不看答案回想 |
| Pronunciation | 發音是否清楚 |
| Application | 能否自行運用句型 |

只有能夠穩定回想並應用的句子，才應標記為 Mastered。

---

# 6. 四種學習方法與教材整合

教材不應被限制在單一學習方法中。同一個句子或文章，可以產生不同的練習活動。

## 6.1 Chunks Learning

從教材提取：Functional Words、Sentence Patterns、Collocations、Fixed Expressions、Useful Phrases。

功能：Chunks Library、Sentence Builder、Pattern Substitution、Personal Example Creation。每個 Chunk 應該能連結回原始教材，保留來源資訊。

## 6.2 100LS Listening & Shadowing

1. First Listening：不看字幕，先聽一次。
2. Main Idea：理解主要內容。
3. Detailed Listening：注意細節。
4. Transcript：閱讀文字稿。
5. Phrase Listening：分段聆聽。
6. Shadowing：跟讀。
7. Recording：自行錄音。
8. Comparison：比較發音和節奏。
9. Retelling：不看文字重新表達。
10. Review：之後再次練習。

不要把 100 次重複設定為強制標準。應該根據理解程度、跟讀品質和實際輸出決定練習次數。

## 6.3 SSS Extensive Reading

閱讀教材應支援：書籍名稱、作者、語言、難度、閱讀頁數、閱讀時間、閱讀字數、完成狀態、個人感受。

建議記錄：Total Words Read、Total Reading Time、Books Completed、Current Reading Level。

閱讀時不應強迫使用者查詢每個未知單字。SSS 的主要目標是大量接觸可理解內容，而不是逐字分析每一篇文章。

## 6.4 Multiple Track Attack

每張卡片包含：Front（英文單字或句子）、Back（中文解釋）、Example、Pronunciation、Source（教材來源）、Memory Association（記憶聯想）、Review History。

支援：Flashcards、Active Recall、Spaced Repetition、Hidden Moments 快速複習、Difficult Words Review。

---

# 7. 教材難度與學習順序

英文與其他適用語言採用 CEFR 作為參考分類：

| Level | 大致能力 |
| --- | --- |
| A1 | Beginner |
| A2 | Elementary |
| B1 | Intermediate |
| B2 | Upper-intermediate |
| C1 | Advanced |
| C2 | Proficient |

日文可以另外支援 JLPT N5–N1 作為參考，但不能將 JLPT 等級直接等同於 CEFR。

每個教材應有：Estimated Level、Recommended Level、Actual Difficulty、User Feedback。系統可以根據學習紀錄提出建議，但不應只依照學習時間自動升級程度。

教材選擇原則：

1. 大部分內容可以理解。
2. 有少量新知識可以學習。
3. 難度不會造成過多挫折。
4. 內容符合使用者的實際需求。
5. 能夠在目前的學習時間內完成。

對 SSS 而言，應特別重視閱讀流暢度和可理解性，而不是要求每篇文章都達到完全理解。

---

# 8. 教材與每日課表整合

這是 Materials System 與現有 Dashboard 的主要連接點。每個任務都可以自動選擇適合的教材：

| 今日任務 | 系統推薦內容 |
| --- | --- |
| English Chunks | Dragon English 100 的待學句子 |
| English 100LS | BBC Learning English 的音訊 |
| English SSS | Oxford Bookworms 閱讀進度 |
| English Vocabulary | 今天到期的單字卡 |
| English Speaking | 使用今天學過的句型回答問題 |
| Japanese Chunks | 個人日文句型庫 |
| Japanese 100LS | Japanese with Shun |
| Japanese SSS | Comprehensible Japanese 閱讀素材 |

推薦邏輯：

1. 優先安排到期複習。
2. 其次安排目前進行中的教材。
3. 再安排新的學習單元。
4. 最後才推薦額外教材。

不要讓系統每天推薦太多新教材。使用者應該可以手動更換教材，並保留原本的學習紀錄。如果當天沒有合適教材，應顯示清楚的提示，而不是隨機推薦不相關內容。

---

# 9. 學習成果評量

教材完成不等於學會。每個學習單元可以從五個面向進行自我評估：

| 項目 | 評估問題 |
| --- | --- |
| Understanding | 我是否理解內容？ |
| Recall | 我能否不看答案回想？ |
| Listening | 我能否聽懂？ |
| Speaking | 我能否自然說出來？ |
| Application | 我能否在新情境使用？ |

0–5 分：0 完全不會；1 幾乎無法完成；2 需要大量提示；3 可以完成，但不夠穩定；4 大部分情況可以獨立完成；5 能夠自然、穩定地運用。

這些分數應標記為自我評估，不應宣稱是客觀語言能力測驗。

Mistake Bank 分類：Grammar、Vocabulary、Word Order、Pronunciation、Listening、Natural Expression。每次錯誤都可以連結到原教材和相關學習單元。

---

# 10. 建議新增的資料結構

在現有 IndexedDB + Dexie 架構中新增以下資料表。

## materials

```ts
interface Material {
  id: string;
  title: string;
  languageId: string;
  type: "textbook" | "listening" | "reading" | "real_life" | "personal";
  sourceType: "pdf" | "url" | "manual" | "text" | "markdown";
  sourceUrl?: string;
  fileName?: string;
  estimatedLevel?: string;
  description?: string;
  learningMethods: string[];
  status: "not_started" | "in_progress" | "completed" | "archived";
  isFavourite: boolean;
  createdAt: string;
  updatedAt: string;
}
```

## learningUnits

```ts
interface LearningUnit {
  id: string;
  materialId: string;
  unitNumber?: number;
  title: string;
  originalContent?: string;
  translation?: string;
  grammarNotes: string[];
  chunkIds: string[];
  vocabularyIds: string[];
  difficulty?: string;
  status: "new" | "learning" | "practising" | "reviewing" | "mastered";
  createdAt: string;
  updatedAt: string;
}
```

## materialProgress

```ts
interface MaterialProgress {
  id: string;
  materialId: string;
  learningUnitId?: string;
  lastStudiedAt?: string;
  totalStudyMinutes: number;
  comprehensionScore?: number;
  recallScore?: number;
  listeningScore?: number;
  speakingScore?: number;
  applicationScore?: number;
  completedAt?: string;
}
```

## learningActivities

```ts
interface LearningActivity {
  id: string;
  learningUnitId: string;
  activityType: "read" | "understand" | "extract" | "listen" | "imitate" | "retrieve" | "apply" | "review";
  durationMinutes?: number;
  result?: number;
  notes?: string;
  completedAt: string;
}
```

以上是建議的初始資料結構，實際實作時需要與目前的資料表及 ID 命名規則整合，避免重複儲存相同資料。

---

# 11. 使用者教材與版權管理

1. 使用者可以匯入自己合法取得的 PDF。
2. 個人教材和學習筆記預設只存在本機。
3. 不要將完整受版權保護的教材公開展示。
4. 不要自動將使用者匯入的 PDF 上傳至伺服器。
5. 外部教材優先保存官方網址和來源資訊。
6. 使用者自行建立的例句和筆記可以自由管理。
7. 匯出備份時應提醒使用者注意教材內容的版權。

對於《ドラゴンイングリッシュ基本英文100（修正版）》：建立 Dragon English 100 專屬課程；保留原始教材作為個人學習來源；允許建立個人翻譯、文法筆記和練習紀錄；不應將整本教材的受版權保護內容公開部署；如果需要在網站中儲存原句，應確認個人使用和公開散布的權利範圍。

---

# 12. 開發優先順序

不建議一次開發所有教材功能，先建立可以真正使用的最小版本。

- **Milestone 2：Learning Engine** — Chunks Library、Vocabulary Library、Flashcards、Spaced Repetition、Mistake Bank、Personal Sentence Collection
- **Milestone 3：Learning Materials System** — Materials Library、手動新增教材、PDF 匯入、Learning Units、教材進度管理、Dragon English 100 課程、教材與每日任務連接
- **Milestone 4：Listening & Reading** — 100LS 練習流程、音訊管理、Shadowing 計時、SSS 閱讀紀錄、閱讀字數統計、外部教材連結
- **Milestone 5：Speaking & Writing** — 本機錄音、口說練習、句型應用、寫作練習、Mistake Bank 整合
- **Milestone 6：Assessment & Analytics** — 每週學習評量、學習單元掌握程度、複習正確率、弱點分析、90 天學習成果報告、Real-Life Application Tracker

### 接下來先做的三件事

1. **教材與學習單元架構**（最高優先）：先完成 Materials、Learning Units 和資料庫關聯，這是未來加入任何教材的基礎。
2. **Dragon English 100**：把 100 句建立成第一套正式課程，測試教材拆解、句型練習、中翻英和複習流程是否好用。
3. **教材自動排程**：讓每日 Dashboard 能夠從教材庫選擇當天要學的內容，而不是只顯示「Chunks 20 分鐘」這種抽象任務。

先用《Dragon English 100》完成一個完整的教材學習流程，再用一個日文教材測試是否能共用相同的系統。如果兩種語言都能使用相同的 Learning Unit 架構，代表網站真正具備了多語言擴充能力。

下一個開發目標是 Milestone 2 + Learning Materials 基礎架構，而不是 AI Tutor。

---

# 13. 教育設計上的最終建議

Polyglot Lab 不應該變成一個收藏大量教材，卻沒有真正完成學習的網站。系統分為三個層次：

- **第一層：Learning Materials** — 提供學習內容，例如教材、文章、音訊、句子和影片。
- **第二層：Learning Activities** — 把教材轉化成具體練習，例如 Chunks、Shadowing、Reading、Active Recall 和 Speaking。
- **第三層：Learning Outcomes** — 確認使用者是否能理解、記住、回想並應用所學內容。

```
Learning Materials
       |
       v
Learning Units
       |
       v
Learning Activities
       +---- Chunks / Listening / Shadowing / Reading
       +---- Vocabulary / Active Recall / Speaking / Writing
       |
       v
Learning Assessment
       +---- Mistake Bank / Spaced Repetition / Progress Tracking
       |
       v
Real-life Application
```

讓使用者每天打開 Polyglot Lab，不只是看到今天需要學習 120 分鐘，而是能夠直接開始一項有明確教材、有具體練習、有學習成果的語言活動。

成功標準：**Can I understand it? Can I remember it? Can I use it naturally?**

---

# Implementation notes (repository)

- **Copyright and the public repo.** This repository is public. Course *structure* (a "Dragon English 100" material with 100 numbered units, statuses, scheduling) can ship in code; the book's sentences must not. Unit content (Japanese prompt, English reference answer, notes) is entered or imported by the learner and stored only in their browser's IndexedDB. Backups that contain imported material should show a copyright reminder on export.
- **What the uploaded PDF contains.** The learner's copy of ドラゴンイングリッシュ基本英文100（修正版） contains the 100 **Japanese prompts only** (5 pages, selectable text, no OCR needed). The English model answers are not in it, so the active-recall "reference answer" must be entered by the learner (from their book, or their own version marked as such). The import flow should accept a numbered list of prompts and optionally a matching list of answers.
- **PDF import in the browser.** Text extraction can run client-side (e.g. pdf.js) so the file never leaves the device; the extracted units go to a review/edit step before saving. First version stores only the extracted text, not the PDF itself (keeps backups small; the original stays on the learner's computer). Scanned PDFs: show a notice, OCR later.
- **Reuse existing tables.** `StudySession.materialId` already exists; `LearningActivity` links to sessions instead of duplicating time tracking. `DailyTask` gains optional `materialId` / `unitIds` so a task reads "Dragon English #12–13" instead of only "Chunks 20 min". The existing `mistakes` table gains optional `materialId` / `learningUnitId`.
- **Derive, don't duplicate.** Drop the stored scores in `MaterialProgress`; record `LearningActivity` rows and compute progress and scores from them so the two can never disagree.
- **Types.** `Material.learningMethods` uses the existing `LearningMethod` union, not free strings.
- **One scheduler.** Spaced-repetition state for units, chunks, vocabulary and mistakes uses one shared scheduler, so Milestone 2 (chunks/vocabulary/flashcards) and the materials foundation are designed together.
- **Schema.** All of this is Dexie schema version 2 with an upgrade step, and `parseBackup` must accept v1 backups.
