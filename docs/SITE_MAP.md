# Site map：世界地圖當首頁

Kai 的需求（2026-12-06）：「重新規劃一下選單，首頁是 world map 的介面才對，因為可以透過地圖去開啟不同頁面，請規劃出完整的 site map 流程圖。」

狀態：**已上線**（Kai 2026-12-06 確認）。

## 核心想法

- **地圖就是首頁。** 打開網站第一眼就是世界地圖，所有學習頁面都從地圖上的地點進去。
- **選單只放「隨身的東西」。** 地圖去不了、但隨時要用的才放選單：單字卡冊（背包）、成長紀錄（角色）、設定。
- **一個入口只有一個意思。** 現在「今日探索」和「世界地圖」都能開始今天的任務，兩個入口講同一件事。改版後，今天要做什麼只看地圖上的懸賞令。

## 1. 選單：改版前後

| | 改版前 | 改版後 |
| --- | --- | --- |
| 首頁 `/` | 今日探索（任務卡、支線、記憶塔） | **世界地圖** |
| 選單 | 今日探索 · 世界地圖 · 單字卡冊 · 成長紀錄 · ⚙ 設定 | **世界地圖 · 單字卡冊 · 成長紀錄 · ⚙ 設定** |
| 今天的主要任務 | 今日探索的任務卡＋地圖懸賞令 | 只在**懸賞令**（地圖右上角） |
| 支線任務、連續天數、今天的 EXP | 今日探索 | 地圖上的**出發的小鎮**（點開看） |
| 記憶塔（各等級卡片數） | 今日探索 | **單字卡冊**（依等級篩選） |
| 切換英文／日文 | 側欄的傳送門 | 不變；日文傳送門的首頁是日文工坊 |
| `/world/` | 世界地圖 | 自動轉到 `/`，舊連結和書籤都還能用 |

手機底部列從 5 格變成 4 格：🗺 世界地圖 · 🃏 單字卡冊 · 📊 成長紀錄 · ⚙ 設定。

## 2. 完整 site map

```mermaid
flowchart LR
  subgraph SHELL[選單：每一頁都有]
    N1[🗺 世界地圖 /]
    N2[🃏 單字卡冊 /collection/]
    N3[📊 成長紀錄 /stats/]
    N4[⚙ 設定 /settings/]
    P[傳送門：英文／日文]
  end

  N1 --> MAP{{英文世界地圖 /}}
  P -- 日文 --> JA{{日文工坊 /grammar/}}
  P -- 英文 --> MAP

  subgraph FIXED[地圖固定按鈕]
    BOUNTY[懸賞令：今天的主要任務<br/>右上角]
    CAVE[探索洞窟：探索新字<br/>右下角]
  end
  MAP --> BOUNTY
  MAP --> CAVE

  subgraph BASE[據點：每天的學習]
    TOWN[出發的小鎮<br/>支線任務 · 連續天數 · 今天 EXP]
    HALL[文法殿堂 /english-grammar/]
    ARCHIVE[書庫 /materials/]
    TRAINING[訓練場 /train/]
    REST[休息點 /review/?start=due]
  end
  MAP --> TOWN
  MAP --> HALL
  MAP --> ARCHIVE
  MAP --> TRAINING
  MAP --> REST

  subgraph CHALLENGE[挑戰之境：攻略島嶼]
    GATE[遺忘守衛 /boss/?id=]
    MIST[迷霧森林：未開放]
    SINS[七罪島 ×7 /train/?theme=sin]
    SEVEN[七宗罪之門：封印中]
  end
  MAP --> GATE
  MAP --> MIST
  MAP --> SINS
  MAP --> SEVEN

  HALL --> HALLPLAY[文法練習 /english-grammar/play/?chapter=]
  HALL --> HALLREV[文法複習 /english-grammar/play/?review=1]
  ARCHIVE --> MVIEW[教材 /materials/view/?id=]
  MVIEW --> MUNIT[單元 /materials/unit/?id=]
  ARCHIVE --> LIB[筆記與錯題本 /library/]
  GATE --> BATTLE[守衛戰 /battle/?run=]
  SINS --> RETEST[重新測驗 /train/?theme=sin&retest=1]
  SINS --> IMPORT[匯入單字 /collection/?import=1]
  CAVE --> NEWTRAIN[訓練新字 /train/?ids=]
  BOUNTY --> ANY[任務指定的頁面<br/>訓練／複習／文法／守衛]

  JA --> JVERB[動詞 /grammar/verbs/]
  JA --> JPLAY[文法練習 /grammar/play/]
  JA --> JSENT[句子 /grammar/sentences/]
  JA --> JWORD[單字架 /grammar/words/]

  N2 --> CARDTRAIN[單張卡訓練 /train/?card=]
  N4 --> LANG[語言設定 /languages/]
```

## 3. 回到地圖：每一條路都有出口

練習頁面是「專注畫面」，沒有選單，只有左上角的 ✕。結束時都回到地圖或接下一步：

```mermaid
flowchart LR
  MAP{{世界地圖 /}} --> PLAY[練習：訓練／文法／複習]
  MAP --> FIGHT[守衛戰]
  PLAY -- 答完 --> REPORT[結算報告]
  FIGHT -- 勝／敗 --> RESULT[戰鬥結算]
  REPORT -- 下一步：懸賞令任務 --> PLAY
  REPORT -- 今天完成 --> MAP
  RESULT -- 輸了：訓練錯的字 --> PLAY
  RESULT -- 贏了：下一步 --> MAP
  PLAY -- 左上角 ✕ --> MAP
  FIGHT -- 撤退 --> MAP
```

## 4. 第一次來的人

```mermaid
flowchart TD
  A([第一次打開網站]) --> B{加入語言了嗎？}
  B -- 還沒 --> C[地圖上蓋一層歡迎卡：<br/>選擇要學的語言 → /languages/]
  C --> D
  B -- 有 --> D[世界地圖]
  D --> E[懸賞令：新手任務<br/>探索洞窟的第一批字]
  E --> F[訓練新字 → 結算 → 下一步]
```

## 程式在哪裡

- `src/app/page.tsx`：首頁。英文傳送門顯示世界地圖；日文傳送門轉到 `/grammar/`；還沒加語言時顯示選語言的歡迎卡。
- `src/components/world/WorldMap.tsx`：世界地圖（原本的 `src/app/world/page.tsx`），包含出發的小鎮面板。
- `src/app/world/page.tsx`：只負責把 `/world/` 轉到 `/`，網址參數保留。
- `src/components/layout/AppShell.tsx`：選單 3 項加設定；手機底部列 4 格。
- `src/lib/activeLang.ts`：`WORLD_HOME.en` 改成 `/`。
- 今日探索專用的 `src/components/dashboard/Realms.tsx` 已刪除；`useToday()` 用到的型別搬到 `src/components/dashboard/types.ts`。
