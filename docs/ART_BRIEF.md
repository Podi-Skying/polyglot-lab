# 助詞卡牌對戰：美術需求（ART BRIEF）

2026-12-10，依 Kai 的方向撰寫：

- 手繪的地下世界
- 深藍和黑紫色調
- 暖色燈籠光
- 大量留白
- 少用華麗金框

這份文件只列出「需要畫成圖片」的素材。按鈕、面板、卡槽、血條、特效和狀態標籤都用 CSS／程式做，不畫成圖（原因見最後一節）。

## 一、使用方式

1. 每次生圖都把「共用風格提示詞」（第三節）放在最前面，後面接該張圖的提示詞。
2. 同一類的圖（例如 3 隻敵人）在同一個對話裡連續生成，風格比較一致。
3. 生好的圖存成 PNG，檔名照表格的「檔名」欄。交給 Claude 驗收，通過後 Claude 會轉成 webp、壓縮，放進 `public/art/`。
4. 不要自己在圖上加字。卡牌上的日文由程式疊上去，這樣才能顯示假名、羅馬拼音，也能朗讀。

## 二、原創規則（驗收時逐條檢查）

- 不能像任何現有遊戲、動畫或漫畫的角色、場景或標誌。特別是《空洞騎士》（Hollow Knight）：不要白色面具、不要角狀的頭、不要小騎士式的斗篷加釘劍、不要它的場景招牌（大面具雕像、淚水之城式的雨城）。
- 全年齡：不要血腥、恐怖的臉、骷髏。敵人可以有點可怕，但要可愛。
- 圖裡不能有任何文字或假字：日文、英文、中文、符號文字都不行。
- 角色、敵人和卡框要透明背景，邊緣乾淨，不要白邊或殘留陰影色塊。
- 同一類的圖，光源要一致（主光從左上方的燈籠來），線條粗細也要一致。

## 三、共用風格提示詞（每張都先貼這段）

```
Original 2D game art for a calm language-learning card game. Hand-painted storybook style with soft ink outlines and gentle gouache texture. Palette: deep midnight blue, dusky violet and near-black, lit by small warm amber lantern light; lots of quiet empty space. Simple readable shapes, not busy. Gentle and friendly, suitable for children and adults. No text, no letters, no symbols, no logos, no watermark. Not in the style of Hollow Knight or any existing game: no white masks, no horned heads, no bug knights.
```

## 四、新主角：シオリ（Shiori，栞＝書籤）

**設定**：一個在地下書庫旅行、收集「詞語卡」的小旅人。頭是一盞溫暖的和紙燈籠：圓潤，帶有直向的紙摺紋，內部透出琥珀色的光。燈籠上有兩個小小的發光眼睛，沒有嘴巴。身體很小，穿深藍色的短外套，圍一條長長的薰衣草紫圍巾。腰間掛著裝卡片的皮革書包，手上拿著一枝毛筆，攻擊時用毛筆寫出光的字跡。

**和空洞騎士的區別**：

| 項目 | 空洞騎士 | 這個角色 |
| --- | --- | --- |
| 頭部 | 白色硬面具、有角 | 發光的紙燈籠，圓潤、沒有角 |
| 主色 | 黑白 | 琥珀色＋深藍色 |
| 武器 | 劍 | 毛筆 |
| 服裝 | 斗篷 | 外套、圍巾、書包 |

**和網站的關係**：貓咪探險者保留為夥伴，可以出現在勝利畫面或提示。對戰的主角換成シオリ。

**角色提示詞（接在共用風格後面）**：

```
Character design sheet subject: a small original traveller named Shiori. Her head is a round washi-paper lantern with soft vertical paper folds, glowing warm amber from inside, with two small glowing dot eyes and no mouth, no horns. Small body in a short deep-indigo coat, a long lavender scarf trailing behind, a little leather satchel full of cards at her hip, holding a calligraphy brush like a wand. Cute, brave, gentle. Full body, side three-quarter view facing right. Transparent background.
```

## 五、素材清單（第一批，共 17 張，含三視圖）

格式：PNG。「透明」欄寫「是」的圖要透明背景。尺寸是交付尺寸；生成時可以更大，Claude 會縮放。

### 1. 背景（2 張）

| 檔名 | 尺寸 | 透明 | 用途 |
| --- | --- | --- | --- |
| `bg-ja-battle.png` | 1600×686 | 否 | 對戰舞台（取代現在借用的英文書庫） |
| `bg-ja-rest.png` | 1600×900 | 否 | 勝利、休息、載入畫面 |

`bg-ja-battle` 提示詞：
```
Wide side-view battle stage, 21:9. An underground grotto library: worn stone floor in the lower third as a flat stage, old stone lanterns, paper lanterns hanging from roots, tall shelves of scrolls fading into blue mist, a faint small torii gate silhouette far in the background. The centre and lower middle stay calm and empty so two characters can stand there. Darker edges, soft vignette.
```

`bg-ja-rest` 提示詞：
```
Quiet resting place in the same underground grotto library: a small mossy clearing under a crack of moonlight, a single warm lantern on a stone, floating dust motes, scroll shelves fading into violet darkness. Calm, lots of empty space in the middle.
```

### 2. 主角シオリ：先畫三視圖，再畫姿勢

**第 0 步：三視圖（一定要先做）**。照網站的美術規則，角色要先定好正面、側面、背面的官方造型，通過驗收後，所有姿勢都用這張當參考圖生成。姿勢圖如果和三視圖的比例、配色、燈籠形狀、圍巾長度不一致，就退件重畫。

| 檔名 | 尺寸 | 透明 | 用途 |
| --- | --- | --- | --- |
| `hero-turnaround.png` | 1536×768 | 否（平光淺灰底） | 角色定稿參考，不放進遊戲 |

`hero-turnaround` 提示詞（接在共用風格和第四節角色提示詞後面）：
```
Character turnaround sheet of the same character: three full-body views side by side at the same scale and on the same ground line, front view, side view facing right, back view. Neutral standing pose, arms relaxed, brush held at the side. Identical proportions, colours, lantern shape and scarf length in every view. Plain flat light grey background, even lighting, no shadows on the ground, no labels, no text.
```

**第 1 步：姿勢（4 張，512×512，透明）**：把通過的三視圖一起貼給 ChatGPT 當參考圖，再接下面的姿勢。

| 檔名 | 姿勢 |
| --- | --- |
| `hero-idle.png` | 站立待機，燈籠微亮 |
| `hero-attack.png` | 揮毛筆，筆尖拖出一道琥珀色的光 |
| `hero-hurt.png` | 往後縮，燈籠的光變暗（不要受傷流血） |
| `hero-victory.png` | 舉起書包裡飛出的卡片，開心 |

每張都用第四節的角色提示詞，最後加上姿勢，例如：`Pose: swinging the brush forward, a ribbon of amber light trailing from the tip.`

### 3. 一般敵人：墨影（3 隻 × 2 張＝6 張，640×640，透明）

**設定**：墨影是打翻的墨水變成的小怪物，會把句子裡的助詞吃掉。它們由墨色暈染構成，身上有一點對比色。

| 檔名 | 敵人 | 描述 |
| --- | --- | --- |
| `enemy-blot.png`／`enemy-blot-hit.png` | 墨團 | 圓滾滾的墨水團，兩個大大的眼白，頭上冒出一根捲捲的墨鬚 |
| `enemy-knot.png`／`enemy-knot-hit.png` | 結繩 | 一團纏在一起的紫色絲線，絲線裡露出一隻眨眼的眼睛 |
| `enemy-moth.png`／`enemy-moth-hit.png` | 紙蛾 | 舊書頁折成的蛾，翅膀邊緣有墨漬，飛行姿勢 |

共用敵人提示詞：
```
Small original creature made of spilled ink wash, soft and round, mischievous rather than scary, facing left. One accent colour only. Transparent background.
```
「-hit」版本：同一隻、同一角度，身體向後彈、眼睛閉起來、墨水濺出幾滴（`Same creature, same angle, recoiling with eyes squeezed shut and a few ink droplets splashing`）。

### 4. Boss：沉默之書（1 隻 × 2 張，768×768，透明）

| 檔名 | 描述 |
| --- | --- |
| `boss-silent-book.png`／`boss-silent-book-hit.png` | 一本巨大的舊書，封面被墨影纏住、綁著鎖鏈般的絲線。翻開的書頁像嘴巴，裡面是旋轉的深紫色漩渦。書頁空白，沒有文字。 |

```
A huge old closed-then-opening book creature, its cover wrapped in tangled violet ink threads like chains, the open pages forming a mouth with a slow deep-violet swirl inside, pages completely blank. Imposing but not gory. Facing left. Transparent background.
```

### 5. 卡牌（4 張，480×640，透明）

三種卡共用同一個造型，只換主色。卡面中央要留大片空白，日文由程式放上去。不要畫金色的華麗邊框，用簡單的細線和圓角。

| 檔名 | 主色 |
| --- | --- |
| `card-noun.png` | 淡羊皮紙色（#ece3d0） |
| `card-particle.png` | 薰衣草紫（#4b3a78） |
| `card-verb.png` | 暖米金色（#f3e2bd） |
| `card-back.png` | 深藍，中央是一個小小的燈籠印記 |

```
Blank playing card frame, portrait, rounded corners, thin simple inner line, a tiny lantern motif at the top centre only, flat colour {COLOUR} with subtle paper texture, large empty centre, no ornate gold border, no text. Transparent background outside the card.
```

## 六、不畫成圖片的部分（用 CSS／程式做）

- **不畫的項目**：按鈕（包括攻擊鈕）、任務面板、提示框、句子槽、血條、能量條、進度條、攻擊／命中／連擊光效、「正確／錯誤／Combo」標籤、卡上的小圖示（現在用線條圖示）。
- **原因一**：這些元件要能縮放，要有按下和停用的狀態，也要支援「減少動態效果」。做成圖片會模糊、檔案大，改字就得重畫。
- **原因二**：網站已經有一套統一的樣式，用程式做才能跟其他頁面一致。

## 七、驗收清單（Claude 逐張檢查）

- [ ] 沒有任何文字或假字
- [ ] 不像任何現有作品的角色或場景（特別是空洞騎士）
- [ ] 全年齡
- [ ] 透明背景乾淨，沒有白邊（需要透明的圖）
- [ ] 色調符合：深藍、黑紫、琥珀燈光
- [ ] 同一角色的各個姿勢，比例和配色一致
- [ ] 尺寸正確，主體置中，四周留有空間（動畫位移時不會被切掉）

## 八、進度（2026-12-11）

- **已完成並接進 /grammar/battle**：
  - 主角シオリ 4 張：hero-idle、hero-attack、hero-hurt、hero-victory。
  - 墨影 3 隻：enemy-blot、enemy-knot、enemy-moth。
  - Boss：boss-silent-book。
  - 對戰背景：bg-ja-battle。
- **用 ChatGPT 生成**。透明背景用黑底、白底各截一次，再算出 alpha。Boss 那張的棋盤格是畫進圖裡的，改用程式把它去掉。
- **出場順序**：前面幾關輪流出現三隻墨影，最後一關由沉默之書守關。
- **-hit 版本先不畫**：被打中的效果沿用現有的 CSS 動畫（震動、變暗）。
- **還沒做**：bg-ja-rest。
- **介面美術（2026-12-11，Kai 選 A+B）**：原本第六節說「卡牌、框用 CSS 做」，這次改成圖片，因為純 CSS 看起來太制式（分析見 `docs/GAME_UI_ANALYSIS.md`）。
  - `ui-frame`：金框面板，640×640，用 9-slice（CSS border-image）拉伸，中間半透明。
  - `ui-scroll`：句子卷軸，1200×149，也是 9-slice，兩端的花飾不拉伸。
  - `card-ja-noun`、`card-ja-particle`、`card-ja-verb`、`card-ja-back`：卡框，360×480；文字和圖都用程式疊上去，卡框本身不含字。
  - `ui-attack`：圓形攻擊徽章，400×400，中間留空放「攻撃」。
  - `jb-icon-<名詞 id>`：25 個名詞的小插畫，160×160。兩張圖鑑表生成後用程式切開。私＝小燈籠（呼應シオリ）。圖裡沒有任何文字或數字。

## 九、シオリ三視圖（2026-12-11）

![シオリ三視圖](art/shiori-turnaround.webp)

- **畫面**：正面、側面（朝右）、背面。三個視角同比例，站在同一條地面線上。
- **跟遊戲內的四張姿勢圖有幾個小差異**：
  - 燈籠旁多了一個紫色流蘇；
  - 圍巾花紋是花瓣，原本是葉子；
  - 大衣邊緣的金色葉紋比較多。
- **以後要選定一個版本當標準**：以三視圖為準，或者重畫三視圖去配合現有的姿勢圖。在選定之前，生成新圖時都附上這張當參考。
- **第一次生成失敗**：ChatGPT 畫成了有頭髮的人類女孩，已退回重畫。
