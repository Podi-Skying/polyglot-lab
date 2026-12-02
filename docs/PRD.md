# Polyglot Lab

## Free Personal Language Learning Platform

> A free, personal, multilingual learning platform designed to help learners develop real-world language proficiency through comprehensible input, sentence patterns, active listening, shadowing, extensive reading, speaking practice, spaced repetition, and measurable progress tracking.

**Project Type:** Personal Learning Platform / Free Web Application
**Project Status:** Product Planning / MVP Development
**Primary Language:** Traditional Chinese (繁體中文)
**Primary Learning Languages:** English, Japanese
**Future Languages:** Korean, French, Spanish, German, Portuguese, Indonesian, Thai, Vietnamese, Simplified Chinese and others
**Target Devices:** Desktop, Tablet, Mobile
**Business Model:** Free, no subscription, no paywall
**Membership System:** Not required
**Primary Goal:** Improve practical language proficiency through a structured, measurable and sustainable learning system.

## 專案定位（Product positioning）

這個專案定位成一個 **Free, Personal Polyglot Learning Platform（免費個人多語言學習平台）**，而不是單純的單字背誦網站。

它結合四種學習法，形成一套完整的語言學習流程：

**Learn → Listen → Imitate → Read → Speak → Review → Track Progress**

這個網站首先服務個人的英文和日文學習，但架構必須支援未來增加韓文、法文、西班牙文等語言。

- 完全免費，不設會員訂閱或付費牆。
- 英文為第一優先，日文為第二優先。
- 支援多語言、不同熟練程度及自訂學習目標。
- 整合 Chunks、100LS、SSS、Multiple Track Attack。
- 提供每日學習任務、教材管理、測驗及進度追蹤。
- 手機、平板、桌面都能使用。
- 優先採用免費、開源或有免費額度的技術。
- 保留未來 AI 輔助學習的擴充能力，但不讓昂貴 AI API 成為核心依賴。

---

# 1. Project Vision

## 1.1 Product Vision

Polyglot Lab is a free multilingual learning platform that combines evidence-informed language learning methods into one integrated learning environment.

Instead of focusing exclusively on vocabulary memorisation or grammar exercises, the platform prioritises the ability to understand and use a language in real-life situations.

The platform should help learners:

- Understand spoken and written language.
- Develop natural sentence structures.
- Improve listening comprehension and pronunciation.
- Build speaking fluency and confidence.
- Expand vocabulary through meaningful contexts.
- Develop reading habits through extensive reading.
- Review previously learned material efficiently.
- Measure progress through practical performance assessments.

The platform should support independent learners who want to study multiple languages without paying for multiple subscriptions.

## 1.2 Core Philosophy

**Learn languages through meaningful exposure and active communication, not memorisation alone.**

The learning process follows seven interconnected stages:

1. Learn: Understand vocabulary, grammar and sentence patterns.
2. Listen: Develop listening comprehension through authentic and comprehensible content.
3. Imitate: Practise pronunciation, rhythm and natural speech.
4. Read: Build vocabulary and grammatical intuition through extensive reading.
5. Speak: Apply learned expressions in real communication.
6. Review: Use spaced repetition and active recall.
7. Track: Measure learning progress and identify weaknesses.

## 1.3 Product Principles

- Free access to all core learning features.
- No mandatory account registration.
- No subscription or paid learning tiers.
- No unnecessary gamification.
- No dependence on expensive AI APIs.
- Mobile-first and responsive design.
- Support multiple languages and proficiency levels.
- Clear learning objectives and measurable outcomes.
- Respect copyright and external content licences.
- User-controlled learning schedules and materials.
- Easy data export and backup.

---

# 2. Target Users

## 2.1 Primary User

The initial platform is designed around an independent multilingual learner.

Current learning priorities:

| Language | Priority | Main Goal                                                            |
| -------- | -------- | -------------------------------------------------------------------- |
| English  | 70%      | IELTS 8.0, advanced communication, academic and professional English |
| Japanese | 30%      | Fluent daily conversation and natural communication                  |
| Korean   | Future   | Everyday communication                                               |
| Spanish  | Future   | General communication                                                |
| French   | Future   | General communication                                                |

The system must allow the user to modify language priorities, daily study time, learning objectives and proficiency levels.

## 2.2 Future Target Users

- University students.
- International students.
- Independent language learners.
- Travellers.
- Multilingual enthusiasts.
- People preparing for language proficiency examinations.
- Professionals improving workplace communication.

---

# 3. Learning Methodologies

The platform integrates four major learning approaches.

## 3.1 Functional Words and Chunk-Based Learning

**Core concept:** Learn sentence structures and frequently used expressions before concentrating heavily on isolated vocabulary.

### Learning Objectives

- Improve sentence construction.
- Reduce translation dependency.
- Increase speaking response speed.
- Develop natural expressions.
- Build reusable language patterns.

### Features

**A. Functional Words Library**

Organise frequently used words into functional categories:

- Pronouns
- Prepositions
- Conjunctions
- Question words
- Time expressions
- Frequency expressions
- Modal verbs
- Logical connectors
- Location expressions

**B. Chunks Library**

Organise expressions according to communication functions.

| Category            | Example                           |
| ------------------- | --------------------------------- |
| Expressing opinions | From my perspective, ...          |
| Giving reasons      | The main reason is that ...       |
| Agreeing            | I completely agree with that.     |
| Disagreeing         | I see your point, but ...         |
| Clarification       | Just to clarify, ...              |
| Uncertainty         | I'm not entirely sure whether ... |
| Suggestions         | I would suggest that ...          |
| Comparisons         | Compared with ..., ...            |
| Conclusions         | Overall, I would argue that ...   |

**C. Sentence Substitution Practice**

Allow users to modify sentence components.

Example:

Original:

- I think learning English is important.

Substitution:

- I think travelling abroad is important.
- I think communication skills are essential.
- I think practical experience is valuable.

Functions:

- Display original sentence.
- Highlight replaceable sentence components.
- Generate user-created variations.
- Save useful examples.
- Record speaking attempts.
- Mark expressions as mastered or in progress.

**D. Contextual Learning**

Every Chunk should include:

- Target language.
- Native-language translation.
- Example sentences.
- Usage explanation.
- Formality level.
- Common situations.
- Audio or pronunciation resource where available.
- Personal notes.

---

## 3.2 100LS Listening and Speaking Practice

**Core concept:** Repeated listening, active imitation and speaking practice.

The platform should support structured repeated exposure rather than requiring exactly 100 mechanical repetitions.

### Features

**A. Learning Material Library**

Allow users to add:

- YouTube video URLs.
- Podcast URLs.
- Audio files.
- Short video clips.
- Personal recordings.
- Other legally accessible learning materials.

**B. Listening Workflow**

Each learning material should support the following stages:

1. Listen without subtitles.
2. Understand the general meaning.
3. Read the target-language transcript.
4. Identify unfamiliar expressions.
5. Listen sentence by sentence.
6. Repeat after the speaker.
7. Practise shadowing.
8. Listen without subtitles again.
9. Retell the content independently.
10. Record the final speaking attempt.

**C. Practice Counter**

Track:

- Total listening sessions.
- Repetition count.
- Shadowing sessions.
- Completed practice stages.
- Last practice date.
- Personal difficulty rating.

**D. Audio Controls**

- Play / Pause.
- Replay.
- Playback speed.
- Repeat selected section where technically supported.
- Transcript display.
- Subtitle display where available.
- Recording controls where browser permissions allow.

**E. Speaking Comparison**

Allow users to record their own voice and compare it with the original recording.

The MVP should support manual self-assessment.

Future versions may integrate optional speech recognition and pronunciation assessment.

Important: Browser speech synthesis must not be presented as authentic native-speaker audio. Prefer verified recordings from legitimate learning sources.

---

## 3.3 SSS Extensive Reading

**Core concept:** Develop reading fluency through large amounts of comprehensible material.

### Three Core Rules

1. Do not interrupt reading to look up every unfamiliar word.
2. Skip words or sentences that do not prevent overall comprehension.
3. Change reading material whenever it becomes too difficult or uninteresting.

### Features

**A. Graded Reading Library**

Organise materials by proficiency level.

English:

- Beginner
- Elementary
- Pre-intermediate
- Intermediate
- Upper-intermediate
- Advanced

Japanese:

- Absolute Beginner
- Beginner
- Elementary
- Intermediate
- Advanced

Other languages should have their own level configurations.

Do not assume that CEFR, JLPT and other proficiency frameworks are directly interchangeable.

**B. Reading Interface**

- Adjustable font size.
- Adjustable line spacing.
- Dark mode.
- Reading timer.
- Reading progress indicator.
- Bookmarking.
- Highlighting.
- Personal vocabulary collection.
- Reading notes.

**C. Reading Statistics**

Track:

- Total reading time.
- Number of reading sessions.
- Number of completed materials.
- Estimated words read when reliable data is available.
- Reading difficulty.
- Reading comprehension self-assessment.

**D. Reading Comprehension**

After reading, users can optionally answer:

- What is the main idea?
- What happened?
- What did you learn?
- Can you summarise the content in your own words?

Do not force a quiz after every reading session.

**E. Reading Materials**

Recommended resources:

English:

- Oxford Bookworms.
- Penguin Readers.
- British Council LearnEnglish.
- Public-domain literature.

Japanese:

- Tadoku graded readers.
- Comprehensible Japanese.
- Legally available Japanese short stories.
- Public-domain Japanese literature.

The platform should link to external resources rather than reproduce copyrighted books without permission.

---

## 3.4 Multiple Track Attack

**Core concept:** Combine several learning activities rather than studying vocabulary and grammar in isolation.

### Features

**A. Vocabulary Collection**

Users can save vocabulary from:

- Reading materials.
- Podcasts.
- Videos.
- Conversations.
- Personal notes.
- Chunks Library.

Vocabulary fields:

- Original word.
- Translation.
- Pronunciation.
- Part of speech.
- Example sentence.
- Source.
- Personal association.
- Difficulty.
- Review status.

**B. Memory Techniques**

Support:

- Personal mnemonic notes.
- Visual associations.
- Example-based learning.
- Sentence-based vocabulary learning.
- Flashcards.
- Spaced repetition.

**C. Hidden Moments Practice**

A quick-review mode for short sessions.

Suggested durations:

- 30 seconds.
- 1 minute.
- 3 minutes.
- 5 minutes.

Allow users to practise a small number of vocabulary items or Chunks without starting a full lesson.

---

# 4. Core Website Features

## 4.1 Dashboard

The dashboard is the main learning workspace.

### Main Components

**A. Daily Progress**

Display:

- Today's learning goal.
- Completed study time.
- Remaining study time.
- English progress.
- Japanese progress.
- Daily completion percentage.

**B. Today's Learning Tasks**

Automatically display the daily learning schedule.

Example:

| Language | Activity              | Duration |
| -------- | --------------------- | -------- |
| English  | Chunks                | 20 min   |
| English  | 100LS                 | 25 min   |
| English  | SSS                   | 20 min   |
| English  | Vocabulary            | 9 min    |
| English  | Speaking              | 10 min   |
| Japanese | Chunks                | 10 min   |
| Japanese | 100LS                 | 15 min   |
| Japanese | SSS                   | 7 min    |
| Japanese | Vocabulary / Speaking | 4 min    |

Total: 120 minutes.

**C. Quick Actions**

- Start today's lesson.
- Continue previous lesson.
- Review vocabulary.
- Start listening practice.
- Start reading session.
- Start speaking practice.
- Take a weekly assessment.

**D. Progress Overview**

Show:

- Current study streak.
- Weekly study hours.
- Monthly study hours.
- Total study hours.
- Language distribution.
- Learning completion rate.

Streaks should be optional and should not punish users for missing a day.

---

## 4.2 Language Management

The platform must support multiple languages.

Each language should have its own learning profile.

### Language Profile

| Field             | Description                       |
| ----------------- | --------------------------------- |
| Language          | English, Japanese, etc.           |
| Learning Priority | Priority percentage               |
| Current Level     | User-defined proficiency          |
| Target Level      | Desired proficiency               |
| Learning Goal     | IELTS, conversation, travel, etc. |
| Daily Study Time  | Allocated minutes                 |
| Learning Status   | Active / Paused                   |
| Start Date        | Learning start date               |
| Progress          | Measured learning statistics      |

### Language Switching

Users should be able to switch languages without losing their learning progress.

The interface should distinguish:

- Native language.
- Target language.
- Translation language.
- Interface language.

For the initial version:

- Interface: Traditional Chinese.
- Primary target language: English.
- Secondary target language: Japanese.
- Translation language: Traditional Chinese.

---

## 4.3 Chunks and Vocabulary Library

Create two separate but connected databases.

### Chunks Database

Categories:

- Daily Conversation.
- Self-introduction.
- Work.
- Education.
- Travel.
- Opinions.
- Discussion.
- Problem Solving.
- IELTS Speaking.
- IELTS Writing.
- Academic English.
- Japanese Daily Conversation.

### Vocabulary Database

Categories:

- Everyday Vocabulary.
- Academic Vocabulary.
- Professional Vocabulary.
- Travel Vocabulary.
- Technology Vocabulary.
- Idioms.
- Phrasal Verbs.
- Collocations.
- Japanese Verbs.
- Japanese Adjectives.
- Japanese Particles.
- Japanese Kanji.

### Search and Filters

- Search by word or expression.
- Filter by language.
- Filter by category.
- Filter by difficulty.
- Filter by review status.
- Filter by learning source.
- Sort by last reviewed date.

---

## 4.4 Spaced Repetition System

Implement a spaced repetition review system.

### Core Features

- Flashcard mode.
- Front/back card display.
- Self-assessment.
- Review scheduling.
- Due-card counter.
- Incorrect-answer tracking.
- Review history.

Suggested initial review intervals:

- First review: Same day.
- Second review: 1 day later.
- Third review: 3 days later.
- Fourth review: 7 days later.
- Fifth review: 14 days later.
- Sixth review: 30 days later.

These intervals should be adjustable.

Future versions may implement FSRS or another established scheduling algorithm.

### Review Buttons

- Again.
- Hard.
- Good.
- Easy.

The platform should store the user's response and calculate the next review date.

---

## 4.5 Speaking Practice

Speaking is a major feature, not an optional add-on.

### Practice Modes

**Mode 1: Read Aloud**

Read a sentence or paragraph aloud.

**Mode 2: Shadowing**

Listen and imitate the original speaker.

**Mode 3: Sentence Recall**

Read a translation or situation and produce the target-language sentence.

**Mode 4: Topic Speaking**

Answer open-ended questions.

**Mode 5: Situational Conversation**

Practise realistic scenarios.

Examples:

English:

- Job interviews.
- University group discussions.
- Workplace communication.
- Customer service.
- Public speaking.

Japanese:

- Introducing yourself.
- Ordering food.
- Shopping.
- Talking about hobbies.
- Discussing travel.
- Sharing daily experiences.

### Speaking Recording

Support:

- Start recording.
- Stop recording.
- Replay.
- Delete.
- Save recording.
- Add self-assessment notes.

Audio recordings should remain private and stored locally by default.

---

## 4.6 Writing Practice

Create a writing workspace for both languages.

### Features

- Daily writing prompts.
- Sentence construction.
- Paragraph writing.
- IELTS Writing Task 1.
- IELTS Writing Task 2.
- Japanese diary writing.
- Personal writing archive.
- Word count.
- Writing timer.
- Self-assessment checklist.

### Writing Feedback

The initial version should support manual feedback and saved corrections.

Optional future AI integration may provide:

- Grammar correction.
- Naturalness improvement.
- Vocabulary suggestions.
- Sentence restructuring.
- Writing feedback based on IELTS criteria.

AI feedback must distinguish between grammatical errors, stylistic preferences and alternative valid expressions.

---

## 4.7 Learning Materials Manager

Users should be able to organise learning resources in one place.

### Supported Resources

- YouTube URLs.
- Podcast URLs.
- External articles.
- Online dictionaries.
- PDF files.
- EPUB files where supported.
- Personal notes.
- Audio recordings.
- Reading materials.

### Resource Information

- Title.
- Language.
- Resource type.
- Source URL.
- Difficulty level.
- Category.
- Learning method.
- Completion status.
- Personal notes.

Do not automatically download or reproduce third-party media without permission.

---

## 4.8 Mistake Bank（錯誤資料庫）

Save mistakes made in English writing, Japanese conversation and other practice, then re-test them periodically. This is valuable for long-term improvement.

Each mistake records: language, context (writing, conversation, speaking…), the original attempt, the correction, an optional explanation and category (grammar, word choice, particle, pronunciation…), review scheduling and whether it is resolved. Mistakes due for review should feed into the daily plan alongside spaced-repetition cards.

## 4.9 Real-Life Application Tracker

Record whether English or Japanese was actually used in real life today — for example using English at work, or chatting with Japanese friends in Japanese. This connects on-site training to real life.

Each entry records: date, language, situation (work, friends, travel…), a short description, optional duration and an optional 1–5 confidence rating. Real-life use is reported separately from study time so it is never confused with measured proficiency.

---

# 5. IELTS Learning Module

English learning should include a dedicated IELTS module.

## 5.1 IELTS Dashboard

Display four skills:

- Listening.
- Reading.
- Writing.
- Speaking.

Each skill should have:

- Current estimated performance.
- Target performance.
- Practice history.
- Weakness analysis.
- Recommended exercises.

## 5.2 IELTS Speaking

Part 1:

- Introduction and familiar topics.
- Daily routines.
- Work and study.
- Hobbies.
- Travel.

Part 2:

- Cue card practice.
- One-minute preparation timer.
- Two-minute speaking timer.
- Audio recording.

Part 3:

- Abstract discussion.
- Opinions.
- Comparison.
- Cause and effect.
- Predictions.
- Social issues.

## 5.3 IELTS Writing

Task 1:

- Charts.
- Tables.
- Graphs.
- Maps.
- Processes.

Task 2:

- Opinion essays.
- Discussion essays.
- Advantages and disadvantages.
- Problem and solution.
- Two-part questions.

Include an error-tracking system for:

- Task achievement / response.
- Coherence and cohesion.
- Lexical resource.
- Grammatical range and accuracy.

## 5.4 IELTS Listening and Reading

Include:

- Practice question management.
- Timed exercises.
- Answer recording.
- Incorrect-answer review.
- Mistake categorisation.
- Performance tracking.

Official IELTS practice materials should be linked rather than copied without permission.

---

# 6. Japanese Daily Conversation Module

Japanese learning should prioritise practical communication.

## 6.1 Core Learning Areas

- Hiragana.
- Katakana.
- Kanji recognition.
- Basic grammar.
- Particles.
- Verb conjugation.
- Adjectives.
- Polite Japanese.
- Casual Japanese.
- Listening comprehension.
- Everyday conversation.

## 6.2 Japanese Sentence Display

For beginner learning materials, support the following display:

Japanese:
今日は大学で勉強しました。

Hiragana:
きょうは だいがくで べんきょうしました。

Romaji:
Kyou wa daigaku de benkyou shimashita.

Traditional Chinese:
今天在大學讀書了。

English:
I studied at university today.

Romaji should be optional and gradually reduced as reading ability improves.

## 6.3 Japanese Conversation Categories

- Greetings.
- Self-introduction.
- Daily routines.
- Food and restaurants.
- Shopping.
- Travel.
- University.
- Work.
- Friends.
- Relationships.
- Hobbies.
- Feelings.
- Opinions.
- Storytelling.

## 6.4 Conversation Simulation

Allow users to practise a conversation by selecting a situation.

Example:

Situation: Ordering food at a Japanese restaurant.

The system displays:

- Situation description.
- Target expressions.
- Vocabulary.
- Sample dialogue.
- Alternative expressions.
- Practice questions.
- Personal speaking recording.

Future versions may include AI role-play as an optional feature.

---

# 7. Learning Plan and Progress Management

## 7.1 Custom Learning Schedule

Users can configure:

- Total daily learning time.
- Language allocation.
- Learning days.
- Rest days.
- Preferred study time.
- Learning methods.
- Weekly goals.

Example:

Daily target: 120 minutes.

English: 84 minutes.

Japanese: 36 minutes.

The system should calculate the schedule automatically.

**Personal Learning Mode:** the site generates the daily plan automatically from the language priorities (English 70%, Japanese 30%) instead of the learner arranging it by hand each day.

## 7.2 90-Day Learning Programme

Provide a built-in 90-day learning plan.

### Phase 1: Foundation (Day 1–30)

English:

- Functional sentence patterns.
- Everyday communication.
- Listening fundamentals.
- Basic IELTS speaking structure.

Japanese:

- Basic sentence structures.
- Particles.
- Common verbs.
- Daily expressions.

### Phase 2: Development (Day 31–60)

English:

- Argument development.
- Advanced Chunks.
- Academic vocabulary.
- IELTS speaking and writing.

Japanese:

- Longer conversations.
- Past experiences.
- Opinions.
- Natural listening practice.

### Phase 3: Application (Day 61–90)

English:

- IELTS mock tests.
- Advanced speaking.
- Academic writing.
- Professional communication.

Japanese:

- Longer conversations.
- Storytelling.
- Real-life situations.
- Independent communication.

## 7.3 Weekly Assessment

Each week, automatically create an assessment checklist.

English:

- Listening.
- Reading.
- Speaking.
- Writing.
- Vocabulary retrieval.

Japanese:

- Listening.
- Speaking.
- Grammar.
- Conversation.

Allow manual scores from 0 to 5.

Store assessment history for comparison.

## 7.4 Monthly Assessment

Generate monthly progress reports.

Include:

- Total study time.
- Study consistency.
- Completed lessons.
- Vocabulary growth.
- Listening progress.
- Speaking progress.
- Reading progress.
- Writing progress.
- Areas needing improvement.

The platform must distinguish actual measured performance from subjective self-assessment.

---

# 8. UI/UX Design Requirements

## 8.1 Design Direction

**Design Style:** Minimalist, modern, academic, friendly and distraction-free.

The interface should feel like a personal study workspace rather than a children's language-learning game.

### Visual Principles

- Clean typography.
- Clear hierarchy.
- Generous whitespace.
- Consistent spacing.
- Simple navigation.
- Soft neutral backgrounds.
- Accessible contrast.
- Minimal decorative elements.
- Responsive layouts.

### Suggested Colour Palette

| Element        | Colour  |
| -------------- | ------- |
| Primary        | #2563EB |
| Secondary      | #D68A9E |
| Background     | #F8FAFC |
| Surface        | #FFFFFF |
| Main Text      | #1E293B |
| Secondary Text | #64748B |
| Success        | #16A34A |
| Warning        | #D97706 |
| Error          | #DC2626 |

English and Japanese can have subtle visual identifiers without creating two completely different interfaces.

## 8.2 Navigation Structure

Main navigation:

1. Dashboard
2. My Languages
3. Learning Methods
4. Chunks Library
5. Vocabulary
6. Listening & Shadowing
7. Reading
8. Speaking
9. Writing
10. IELTS Practice
11. Japanese Conversation
12. Progress & Analytics
13. Settings

Mobile navigation should prioritise:

- Home.
- Learn.
- Practice.
- Review.
- Progress.

## 8.3 Responsive Design

Desktop:

- Sidebar navigation.
- Multi-column dashboard.
- Detailed learning statistics.

Tablet:

- Collapsible sidebar.
- Flexible content panels.

Mobile:

- Bottom navigation.
- Single-column layout.
- Large touch targets.
- Mobile-friendly audio controls.
- Simplified data visualisations.

---

# 9. Technical Architecture

## 9.1 Development Philosophy

The project should prioritise:

- Zero or near-zero operating costs.
- Simplicity.
- Maintainability.
- Privacy.
- Fast performance.
- Future extensibility.

Avoid unnecessary backend infrastructure during the MVP stage.

## 9.2 Recommended Technology Stack

| Layer                 | Technology                        | Purpose                  |
| --------------------- | --------------------------------- | ------------------------ |
| Frontend              | Next.js                           | Application framework    |
| Language              | TypeScript                        | Type safety              |
| UI                    | Tailwind CSS                      | Styling                  |
| Components            | shadcn/ui                         | Reusable components      |
| Icons                 | Lucide                            | Interface icons          |
| Charts                | Recharts                          | Progress analytics       |
| Local Database        | IndexedDB                         | Persistent learning data |
| Local Storage Wrapper | Dexie.js                          | IndexedDB management     |
| State Management      | Zustand                           | Application state        |
| Forms                 | React Hook Form + Zod             | Form validation          |
| PWA                   | Web App Manifest + Service Worker | Installable application  |
| Hosting               | Cloudflare Pages or equivalent    | Static deployment        |
| Version Control       | GitHub                            | Source code management   |

Technology choices should be checked for compatibility before implementation.

**Recommended direction: Local-first + PWA.** The site can be installed on a Mac or phone, needs no membership system or expensive server, and supports offline learning as far as possible.

## 9.3 Local-First Architecture

The initial platform should work without:

- User registration.
- Authentication.
- Paid database subscriptions.
- Backend API dependencies.
- Mandatory cloud synchronisation.

Store personal learning data locally using IndexedDB.

Advantages:

- No recurring database fees.
- Faster local data access.
- Better privacy.
- Offline learning support.
- No mandatory account system.

Important limitations:

- Browser data may be lost if users clear site storage.
- Data is not automatically synchronised between devices.
- Users need backup and export functionality.

Therefore, implement JSON export/import from the beginning.

## 9.4 Future Cloud Architecture

Cloud synchronisation may be introduced later as an optional feature.

Possible technologies:

- Supabase.
- Cloudflare D1.
- Cloudflare R2.

Cloud functionality must remain optional and must not become a requirement for accessing core learning features.

---

# 10. Data Model

The application should use a modular data structure.

## 10.1 Language

```ts
interface Language {
  id: string;
  name: string;
  nativeName: string;
  code: string;
  priority: number;
  currentLevel: string;
  targetLevel: string;
  dailyTargetMinutes: number;
  isActive: boolean;
}
```

## 10.2 Chunk

```ts
interface Chunk {
  id: string;
  languageId: string;
  expression: string;
  translation: string;
  category: string;
  difficulty: string;
  examples: string[];
  usageNotes?: string;
  formality?: string;
  audioUrl?: string;
  source?: string;
  reviewStatus: string;
  createdAt: string;
}
```

## 10.3 Vocabulary

```ts
interface Vocabulary {
  id: string;
  languageId: string;
  word: string;
  pronunciation?: string;
  translation: string;
  partOfSpeech?: string;
  exampleSentence?: string;
  exampleTranslation?: string;
  category?: string;
  source?: string;
  difficulty?: string;
  nextReviewAt?: string;
  reviewCount: number;
  createdAt: string;
}
```

## 10.4 Learning Material

```ts
interface LearningMaterial {
  id: string;
  languageId: string;
  title: string;
  type: "video" | "audio" | "article" | "book" | "other";
  url?: string;
  difficulty?: string;
  category?: string;
  durationMinutes?: number;
  notes?: string;
  status: "not_started" | "in_progress" | "completed";
  createdAt: string;
}
```

## 10.5 Study Session

```ts
interface StudySession {
  id: string;
  languageId: string;
  method: string;
  durationMinutes: number;
  materialId?: string;
  completedAt: string;
  notes?: string;
}
```

## 10.6 Assessment

```ts
interface Assessment {
  id: string;
  languageId: string;
  assessmentType: string;
  scores: Record<string, number>;
  totalScore: number;
  notes?: string;
  createdAt: string;
}
```

## 10.7 Daily Goal

```ts
interface DailyGoal {
  id: string;
  date: string;
  languageId: string;
  targetMinutes: number;
  completedMinutes: number;
  isCompleted: boolean;
}
```

## 10.8 Mistake (Mistake Bank)

```ts
interface Mistake {
  id: string;
  languageId: string;
  context: string; // writing, conversation, speaking…
  original: string;
  correction: string;
  explanation?: string;
  category?: string;
  nextReviewAt?: string;
  reviewCount: number;
  resolved: boolean;
  createdAt: string;
}
```

## 10.9 Real-Life Use (Real-Life Application Tracker)

```ts
interface RealLifeUse {
  id: string;
  date: string;
  languageId: string;
  situation: string; // work, friends, travel…
  description: string;
  durationMinutes?: number;
  confidence?: 1 | 2 | 3 | 4 | 5;
  createdAt: string;
}
```

All persistent records should use stable IDs and appropriate timestamps.

The data layer should support schema migrations as the project evolves.

The implemented model (see `src/types/index.ts` and `docs/DATA_MODEL.md`) refines these sketches where the dashboard needs it.

---

# 11. Internationalisation (i18n)

Internationalisation must be considered from the beginning.

## 11.1 Interface Languages

Initial:

1. Traditional Chinese.
2. English.

Future:

3. Japanese.
4. Simplified Chinese.
5. Korean.
6. Spanish.
7. French.
8. German.
9. Portuguese.
10. Indonesian.
11. Thai.
12. Vietnamese.

## 11.2 Language Data Separation

Do not mix interface translations with learning content.

For example:

The interface may be displayed in Traditional Chinese while the user studies Japanese through English explanations.

Support independent settings for:

- Interface language.
- Target language.
- Translation language.
- Pronunciation language.

## 11.3 Translation Quality

Avoid direct machine translation as the only source of language-learning content.

Requirements:

- Use natural target-language expressions.
- Preserve context and intended meaning.
- Distinguish formal and informal language.
- Provide context-specific examples.
- Avoid unnatural literal translations.
- Preserve punctuation and writing conventions.
- Allow human correction.
- Store translation notes.

For Japanese, support natural differences between polite and casual speech.

For English, support regional spelling and usage preferences, including Australian English.

---

# 12. Privacy, Copyright and Security

## 12.1 Privacy

- No mandatory user accounts.
- No collection of unnecessary personal information.
- Store personal learning records locally by default.
- Provide data export and deletion.
- Avoid sending private recordings to external services without explicit consent.
- Clearly disclose external integrations.

## 12.2 Copyright

- Do not scrape copyrighted books or websites.
- Do not redistribute copyrighted videos or podcasts.
- Embed external media only where permitted.
- Link to official learning resources.
- Respect YouTube and other platform terms.
- Clearly distinguish original learning content from third-party materials.

## 12.3 Security

- Validate imported JSON data.
- Avoid unsafe HTML rendering.
- Sanitise user-created content.
- Use secure external links.
- Do not expose private API keys.
- Keep dependencies updated.
- Provide safe backup and restore procedures.

---

# 13. Performance and Accessibility

Requirements:

- Fast initial loading.
- Lazy-load non-essential content.
- Responsive image handling.
- Keyboard navigation.
- Screen-reader-friendly labels.
- Accessible colour contrast.
- Clear focus indicators.
- Support reduced-motion preferences.
- Mobile-friendly touch controls.

Target: A fast, lightweight application that remains usable on ordinary student devices and slower internet connections.

---

# 14. Development Roadmap

Development should be divided into manageable stages.

## Phase 1: Foundation

Estimated duration: 1–2 weeks.

Tasks:

- Set up Next.js and TypeScript.
- Configure Tailwind CSS.
- Create the main application layout.
- Build responsive navigation.
- Implement language management.
- Set up IndexedDB.
- Create initial data models.
- Implement JSON export/import.
- Personal Learning Mode: auto-generate the daily plan from language priorities.

Deliverable:

A working personal language-learning dashboard.

## Phase 2: Core Learning Features

Estimated duration: 2–3 weeks.

Tasks:

- Build Chunks Library.
- Build Vocabulary Library.
- Implement flashcards.
- Implement spaced repetition.
- Build daily learning schedule.
- Implement study session tracking.
- Create learning material manager.
- Build Mistake Bank (shares the spaced-repetition scheduler).

Deliverable:

A usable language-learning system.

## Phase 3: Listening and Reading

Estimated duration: 2 weeks.

Tasks:

- Build 100LS practice interface.
- Add audio playback controls.
- Add transcript support.
- Add shadowing workflow.
- Build reading interface.
- Add reading timer.
- Add bookmarks and notes.
- Implement reading statistics.

Deliverable:

An integrated input-learning environment.

## Phase 4: Speaking and Writing

Estimated duration: 2 weeks.

Tasks:

- Add browser audio recording.
- Add speaking exercises.
- Add topic-based practice.
- Add writing workspace.
- Add writing archive.
- Add personal feedback records.
- Feed writing and conversation corrections into the Mistake Bank.

Deliverable:

A complete input-and-output learning workflow.

## Phase 5: Assessment and Analytics

Estimated duration: 1–2 weeks.

Tasks:

- Build weekly assessments.
- Build monthly assessments.
- Create learning analytics.
- Add language progress charts.
- Add performance history.
- Add 90-day learning programme.
- Build Real-Life Application Tracker and include it in reports.

Deliverable:

A measurable learning platform.

## Phase 6: Optimisation

Estimated duration: 1 week.

Tasks:

- Mobile optimisation.
- Accessibility review.
- Performance testing.
- Offline support.
- Data backup testing.
- Browser compatibility testing.
- Deployment.

Deliverable:

A stable public or personal web application.

These durations are planning estimates, not guaranteed delivery dates.

### 開發優先順序（Development priority）

這個專案功能很多，不建議一開始就全部開發。先做出能夠每天真正使用的產品。

1. **第一階段：Dashboard**（最高優先）— 每日任務、120 分鐘排程、英文日文比例、進度追蹤。
2. **第二階段：Learning Engine** — Chunks、Vocabulary、Flashcards、Spaced Repetition。
3. **第三階段：Input Practice** — 100LS、SSS、影音素材管理。
4. **第四階段：Output Practice** — Speaking、Recording、Writing。
5. **第五階段：Analytics** — Weekly Assessment、Monthly Report、90-Day Progress。

---

# 15. MVP Scope

Do not attempt to build everything at once.

The first version should prioritise features that directly support daily learning.

## MVP Must-Have Features

1. Dashboard.
2. English and Japanese language profiles.
3. Daily study schedule.
4. Chunks Library.
5. Vocabulary Library.
6. Flashcards and spaced repetition.
7. 100LS practice tracker.
8. SSS reading tracker.
9. Speaking recording.
10. Weekly assessment.
11. Monthly progress report.
12. Local data storage.
13. JSON backup and restore.
14. Responsive design.
15. Mistake Bank.
16. Real-Life Application Tracker.

## Version 2

- IELTS practice module.
- Japanese conversation module.
- Advanced reading interface.
- Writing practice.
- Audio transcript management.
- More detailed analytics.
- PWA offline enhancements.

## Version 3

- Optional AI language tutor.
- AI conversation simulation.
- Automated grammar feedback.
- Pronunciation analysis.
- More language learning profiles.
- Optional cloud synchronisation.
- Community-shared learning materials.

---

# 16. Success Metrics

The platform should measure learning behaviour and actual performance.

## Product Metrics

| Metric                       | Target                       |
| ---------------------------- | ---------------------------- |
| Daily study completion       | Track against personal goals |
| Weekly learning consistency  | At least 5 study days        |
| Vocabulary review completion | Track due cards              |
| Listening sessions           | Track completed sessions     |
| Reading time                 | Track weekly hours           |
| Speaking sessions            | Track completed recordings   |
| Assessment completion        | One per week                 |
| Data backup                  | At least once per month      |
| Real-life language use       | Track days with real use     |

## Language Performance Metrics

English:

- Listening comprehension.
- Reading comprehension.
- Speaking fluency.
- Vocabulary range.
- Grammatical accuracy.
- Writing organisation.
- IELTS mock-test performance.

Japanese:

- Listening comprehension.
- Sentence construction.
- Conversational fluency.
- Vocabulary retrieval.
- Pronunciation and rhythm.
- Ability to communicate independently.

Avoid treating study time or streaks as direct proof of language proficiency.

---

# 17. Free Hosting and Operating Costs

The platform should aim for zero mandatory recurring costs.

Recommended approach:

| Service              | Initial Approach           |
| -------------------- | -------------------------- |
| GitHub               | Free source-code hosting   |
| Cloudflare Pages     | Free static hosting option |
| IndexedDB            | Browser-local database     |
| Anki                 | Free core application      |
| YouTube              | External learning resource |
| BBC Learning English | Free learning resource     |
| Tadoku               | Free learning resources    |
| AI APIs              | Not required for MVP       |

Some services have usage limits, commercial restrictions or changing free-tier conditions. Check current terms before deployment.

The application should remain functional without paid API access.

---

# 18. Product Quality Requirements

Before releasing the MVP, verify the following.

### Functional Testing

- Users can add multiple languages.
- Users can switch between English and Japanese.
- Daily study time is calculated correctly.
- Users can create and edit Chunks.
- Users can create and edit vocabulary.
- Flashcards work correctly.
- Review scheduling works correctly.
- Study sessions are recorded.
- Listening sessions can be tracked.
- Reading sessions can be tracked.
- Speaking recordings can be saved and deleted.
- Weekly assessments can be completed.
- Progress charts display correct data.
- Data export works.
- Data import works.

### UI/UX Testing

- Desktop layout works.
- Tablet layout works.
- Mobile layout works.
- Navigation is intuitive.
- Text is readable.
- Buttons have clear feedback.
- Loading states are handled.
- Empty states are designed.
- Error messages are understandable.

### Privacy Testing

- No mandatory account registration.
- No unnecessary personal data collection.
- Local data persists after browser refresh.
- Backup and restore work.
- Recordings can be deleted.
- External links are clearly identified.

---

# 19. Future Product Opportunities

Although the initial product is for personal use, the architecture should allow future expansion.

Possible additions:

- User-created learning programmes.
- Community-shared Chunks.
- Public-domain reading library.
- Custom language challenges.
- Multi-language learning dashboard.
- Optional AI conversation practice.
- Language exchange integration.
- Teacher-created learning materials.
- Exportable learning reports.

However, these features should not distract from the primary goal of improving practical language proficiency.

The platform should remain free to use.

---

# 20. Final Product Definition

Polyglot Lab is a free, multilingual, local-first learning platform that integrates four complementary learning methods:

1. Chunk-Based Learning.
2. 100LS Listening and Shadowing.
3. SSS Extensive Reading.
4. Multiple Track Attack and Spaced Repetition.

It combines these methods with speaking, writing, practical assessments and learning analytics.

The first release focuses on English and Japanese, with English receiving 70% of the learning time and Japanese receiving 30%.

The platform should be designed around a simple principle:

**A successful language learner should be able to understand, communicate, express ideas and use the language independently in real situations.**

The website exists to support that process, not to turn learning into a competition of points, streaks or memorised vocabulary.

第一個版本的成功標準很簡單：打開網站，就知道今天該學什麼；完成後，系統會記錄你學了什麼，以及哪些地方還需要加強。

---

# 21. Development Instructions for AI Coding Agents

When implementing this project, follow these instructions:

1. Read and understand the complete project specification before coding.
2. Start with the MVP rather than implementing every planned feature.
3. Use modular components and a maintainable folder structure.
4. Use TypeScript consistently.
5. Separate language content from interface translations.
6. Keep learning data independent of the UI.
7. Use IndexedDB for persistent local data.
8. Implement backup and restore early.
9. Build responsive layouts from the beginning.
10. Avoid unnecessary dependencies.
11. Do not require paid APIs.
12. Do not introduce mandatory authentication.
13. Ensure that all buttons and controls perform real actions.
14. Add meaningful loading, empty and error states.
15. Test every core feature before moving to the next development phase.

### Suggested Folder Structure

```
polyglot-lab/
│
├── public/
│   ├── icons/
│   ├── images/
│   └── manifest.json
│
├── src/
│   ├── app/
│   │   ├── dashboard/
│   │   ├── languages/
│   │   ├── chunks/
│   │   ├── vocabulary/
│   │   ├── listening/
│   │   ├── reading/
│   │   ├── speaking/
│   │   ├── writing/
│   │   ├── assessments/
│   │   ├── analytics/
│   │   └── settings/
│   │
│   ├── components/
│   │   ├── layout/
│   │   ├── dashboard/
│   │   ├── learning/
│   │   ├── vocabulary/
│   │   ├── audio/
│   │   ├── progress/
│   │   └── ui/
│   │
│   ├── features/
│   │   ├── chunks/
│   │   ├── spaced-repetition/
│   │   ├── listening/
│   │   ├── reading/
│   │   ├── speaking/
│   │   ├── writing/
│   │   └── assessments/
│   │
│   ├── data/
│   │   ├── english/
│   │   ├── japanese/
│   │   └── seed/
│   │
│   ├── lib/
│   │   ├── db/
│   │   ├── storage/
│   │   ├── scheduling/
│   │   ├── analytics/
│   │   └── validation/
│   │
│   ├── hooks/
│   ├── types/
│   ├── i18n/
│   └── styles/
│
├── docs/
│   ├── PRD.md
│   ├── TECHNICAL_ARCHITECTURE.md
│   ├── DATA_MODEL.md
│   └── DEVELOPMENT_ROADMAP.md
│
├── tests/
│
├── package.json
├── tsconfig.json
└── README.md
```

### First Development Milestone

Build the following before anything else:

**Milestone 1: Personal Learning Dashboard**

- Responsive dashboard.
- English and Japanese language profiles.
- Adjustable daily study allocation.
- 120-minute daily learning schedule (auto-generated: Personal Learning Mode).
- Task completion tracking.
- Local persistence.
- Weekly study statistics.

Once Milestone 1 is stable, proceed to Chunks Library and Vocabulary Library.

Do not build advanced AI features, cloud accounts or community features before the core learning workflow works reliably.

---

**Project Name:** Polyglot Lab
**Tagline:** Learn More. Speak Naturally. Think Globally.
**Primary Objective:** Build a free and sustainable personal multilingual learning environment.
