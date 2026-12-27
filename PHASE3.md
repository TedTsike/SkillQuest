# SkillQuest 3.0 for Windows

Open `SkillQuest.exe` from its release folder. Close earlier versions first. This local, unsigned Windows x64 build keeps the five screens and the existing 4,036 practice questions and 180 mock items. No question bank was regenerated. See the [user guide](README.md) and [curriculum report](curriculum/REPORT.md).

## Using the new features

- **Home** now builds a plan from the selected subjects, topics, time budget, target date and history. A due-review shortcut replaces the flashcard shortcut when eligible reviews exist.
- **Practice** offers scheduled review, bookmarks and a notebook. Filter the notebook by review status, subject, topic and difficulty. Select one item or review up to ten. The notebook deliberately exposes history across plans, including missed mock items. This can make a repeat mock more familiar. Daily practice and Arcade keep the selected exclusions.
- **Arcade** includes Speed Round, Survival, Code Detective, Chinese Match, Sentence Builder and Boss Battle. Select a subject in your focus, then choose a topic for the boss. Games with no compatible questions are disabled. Speed and Survival cycle through small decks. All rounds provide feedback and a question breakdown.
- **Progress** shows accuracy, first attempts, logged answer time, weekly activity, retention and nine readiness targets. Select a readiness area or topic to practise it explicitly. The coding and maths areas can draw on shared foundations.
- **Settings** offers sound effects, animations and streak protection. Five consecutive study days earn a shield, capped at one. Enabling protection bridges a single missed day using earned shields. The streak display is computed from actual activity and the current setting. It never inserts fictional study days.

## How learning is measured

The scheduler uses a simplified expanding interval rule. Without a rating, a clean first success returns in one day. Successful scheduled reviews progress to 3, 7 and 16 days, then grow by about 2.3 times, capped at 180 days. Hard halves the proposed interval and Easy multiplies it by 1.6, rounding up. An incorrect answer, a hint or Again resets the interval to one day. An early repeat cannot extend the interval. Dates use the local study day. The history under feedback displays question and concept counts, timing, confidence and next dates.

Daily practice targets 30% of study time for due items, 25% for weak areas, 30% for new material and 15% for applied work. Within 14 days of a future target it uses 40%, 30%, 10% and 20%. The planner reallocates unused time and avoids duplicate IDs in one set. Estimates are approximate. Each new launch builds another set from current evidence.

Question retention assigns up to 35 points for the latest five distinct study days, five for first-pass success and 60 for up to three successful due reviews. Lapses reset those review gains. Same-day repeats cannot add positive evidence. Chinese Match alone cannot establish spaced recall. Concept, topic and path scores average the underlying items with unseen items at zero, more weight for difficulty and reduced weight for recognition. The five ratings are Not started, Learning, Developing from 40, Proficient from 65 and Mastered from 85. A lapse can return a mastered item to the active notebook.

Readiness is a study index. Each dimension needs three distinct items in 30 days. An overall score requires 12 recent core items and evidence in at least 60% of dimensions. The index combines recent weighted performance (40%), first attempts (15%), concept breadth (10%), item coverage (5%), retention (10%) and latest recent mock accuracy (20%). Without a recent mock, its weight goes to recent performance. Mock accuracy is the fraction of items correct. HSK results separately show estimated section scores. Open responses and flashcards rely on self-assessment. Sparse evidence is marked explicitly. No score guarantees a pass.

XP starts at 10 per correct item, or 5 with a hint, with bonuses for difficulty, scheduled review, correcting mistakes, improving weak concepts and first reaching mastery. A completed learning set adds 5 XP and a completed interview or exam adds 20 to an eligible paid answer. A question can earn XP only once per local day across modes. The existing level spacing remains 200 XP. There are six subject titles and 15 achievements.

## Compatibility and recovery

The live file remains `%APPDATA%\SkillQuest\learning.sqlite`. No personal profile was opened during testing. On first upgrade of an existing profile, SQLite writes a consistent snapshot to `learning.sqlite.pre-v3-<timestamp>.sqlite` in the same folder and checks its integrity **before** beginning the schema transaction. A failed backup or integrity check stops the upgrade. The migration adds a review details table, a bookmarks table and an index. It preserves all existing attempt, game and settings rows. Review dates are reconstructed from the saved log. Older records cannot supply missing timing, hints, confidence or interview role labels. Historical HSK papers without session IDs are grouped by day. New study time measures recorded response intervals, excluding lesson notes and feedback. It cannot establish attention.

To restore an earlier snapshot, close every SkillQuest window, keep a separate copy of the current profile folder, then copy the desired backup into a clean profile folder as `learning.sqlite`. Reopening version 3 upgrades that restored copy. Activity after the snapshot is only in the newer file. Keep the previous release available under `release-v2`.

## Verification

- TypeScript and Vite production build passed. The bundled offline curriculum triggers a Vite chunk-size advisory.
- All 14 unit tests passed, covering scheduling and lapses, exclusive focus, date-sensitive planning, mastery, readiness, score caps, streak protection, game conditions, atomic writes and database compatibility. The existing validator screened the full curriculum with zero errors.
- Packaged Electron tests used generated profiles under test-output. A populated Phase 2 fixture verified backup creation, an exclusive Python due queue with ML history preserved, the Easy interval and persistence after restarting.
- Desktop and accelerated-clock checks covered the six tracks and interview roles, all three HSK exams, Mandarin playback, delayed feedback, timer expiry, section locks, custom HSK and ML focus, both themes and SQLite persistence.
- The game suite exercises bookmarking and retries, saving ratings and hint use, unlocking an achievement, settings, restart and completion of all six games. See [test scripts](tests) for exact assertions.
