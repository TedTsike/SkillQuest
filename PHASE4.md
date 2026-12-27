# SkillQuest 4.0 • Windows x64 release report

[User guide and recovery](README.md) · [Windows build instructions](README.md#packaging-for-windows)

The five screens retain the previous layout, themes and fonts. Updates include clearer code and Chinese text, keyboard shortcuts, recoverable sessions, backup controls, optional Byte reactions, Mandarin recall cards and a separate HSK practice path. Earlier releases remain in their own folders. Test launches used disposable profiles.

## Curriculum audit

| Track | Practice items |
| --- | ---: |
| Python | 600 |
| Machine Learning | 700 |
| Artificial Intelligence | 600 |
| Data Science | 600 |
| AI Security & Safety | 500 |
| Mandarin HSK 1 / 2 / 3 | 262 / 312 / 462 |
| **Practice total** | **4,036** |
| **Separate mock items** | **540** |

**Answer check.** I made a separate answer pass on [400 frozen prompts](curriculum/prompts4.json) without keys in the prompt file. I recorded [solutions](curriculum/solutions4.txt) before running the [comparison](curriculum/audit4.json). All 400 agreed, using a 0.000051 absolute tolerance on calculated answers. The sample was evenly spaced within type and subject, 50 per technical track and 50 per HSK level. Python included 31 choices and 19 debugging snippets. ML, AI and data science each included 20 choices and 30 calculations. Security included five choices and 45 true/false items. Each Mandarin level included 35 vocabulary items, eight tones and seven reading tasks. This author check excludes open-ended rubrics, listening and mock items. It is not independent human review or an estimate of the error rate across all items.

**Variation.** The 3,000 technical items map to 300 cases. Each case has ten formats and ten objective labels. Choosing a method, recalling its mechanism, diagnosing failure, repairing it, comparing alternatives, applying it and defending an evaluation do require different responses. The same facts recur in diagnosis, multi-select and interview prompts. Only 77 distinct design openings appear. Treat these as linked exercises, not 3,000 independent cases. The revision gives the 300 comparisons a second requirement with explicit risks, diagnostics or costs and the 300 designs a follow-up on attribution, sampling, generalisation or reproducibility. Common scaffolding remains. Twelve method-selection questions received narrower stems and distractors, including boosting, loss gradients, sample variance and keyword-only parameters.

**Mandarin.** All 151 English-meaning choices previously put the correct answer last. The new distribution is 28 / 39 / 41 / 43. Other vocabulary, listening and paper choices also use stable per-item shuffles. Pinyin, contexts, translations, answer orders and completed sentences were screened, including correction of a repeated 在. All 303 Mandarin recall cards have local playback. Nine use a sentence for a context-sensitive reading. Example coverage varies. The vocabulary check used the [HSK list](https://www.chinesetest.cn/userfiles/file/cihui.pdf) and Manchester lists for [level 1](https://hummedia.manchester.ac.uk/schools/salc/centres/confucius/hsk/vocabularylists/hsk-level-1-vocabulary-list.pdf), [level 2](https://hummedia.manchester.ac.uk/schools/salc/centres/confucius/hsk/vocabularylists/hsk-level-2-vocabulary-list.pdf) and [level 3](https://hummedia.manchester.ac.uk/schools/salc/centres/confucius/hsk/vocabularylists/hsk-level-3-vocabulary-list.pdf). The 600 level entries include paired 虽然……但是…… and 做. Spelling and sense conventions differ across lists. Progress counts distinct written entries per level. References support the vocabulary and format. They do not certify each original sentence, translation or generated reading. Some contexts may include words beyond the target list.

## HSK 2.0 simulation

Three original unofficial papers per level. Timings include listening answer transfer and omit five minutes of candidate registration. The structure follows the [HSK 1 syllabus](https://download.chinesetest.cn/newhsk-site/Syllabus/H1_DG.pdf), [HSK 2 syllabus](https://download.chinesetest.cn/newhsk-site/Syllabus/H2_DG.pdf), [HSK 3 syllabus](https://download.chinesetest.cn/newhsk-site/Syllabus/H3_DG.pdf) and [level 3 sample](https://download.chinesetest.cn/newhsk-site/model/HSK3_yj.pdf).

| Level | Listening items / min | Reading items / min | Writing items / min | Target |
| --- | --- | --- | --- | --- |
| 1 | 20 / 18 | 20 / 17 | — | 120 / 200 |
| 2 | 35 / 28 | 25 / 22 | — | 120 / 200 |
| 3 | 40 / 40 | 30 / 30 | 10 / 15 | 180 / 300 |

The app rounds listening and reading proportions to 100 per section. HSK 3 gives 12 points per ordered sentence and 8 per character, five of each. Official marking allows partial writing credit. The app accepts listed sequences and variants or a matching character, so scores are estimates. [HSK scoring guidance](https://m.chinesetest.cn/userfiles/maket_donwload/2015/no4_HSK.pdf)

Listening uses two learner-triggered plays per item, one synthesised Windows Huihui voice, picture symbols and per-item options. This differs from a continuous broadcast, multiple speakers, shared picture banks and handwriting. Levels 1–2 include printed pinyin. Level 3 shows only the explicit writing cues. All 1,038 lossless clips passed a sample-by-sample conversion check. Tone, rhythm and polyphonic readings can still be wrong. No independent native-speaker, teacher or psychometric certification took place.

## Measurements

Same Windows machine, 5,000 synthetic attempts per profile, three packaged launches per version. Times include automation and interface transitions. Raw data for [3.0](docs/verification/perf3.json) and [4.0](docs/verification/perf4.json) comes from [the benchmark](tests/perf.mjs).

| Metric, median unless noted | 3.0 | 4.0 |
| --- | ---: | ---: |
| Launch to visible learning paths | 738 ms | 755 ms |
| Home to Progress | 152 ms | 153 ms |
| Start practice to visible item | 326 ms | 299 ms |
| Store snapshot, mean of 15 reads | 14.74 ms | 0.91 ms |
| First muted audio play | 147 ms | 126 ms |
| Mean frame interval over 30 frames | 16.20 ms | 16.25 ms |
| Electron CPU, short sample | 2.60% | 2.69% |
| Sum of process working sets | 608 MiB | 616 MiB |
| Renderer JS heap | 24.5 MB | 24.5 MB |
| Extracted folder | 477.17 MB | 424.88 MB |

FLAC replaced packaged WAVs, saving about 52 MB overall. The store reuses an unchanged snapshot and refreshes on writes. Repeated reads do not measure raw SQL speed. Statistics reuse the same result while the profile and day stay unchanged. The [analytics check](tests/analytics.mjs) measured 13.11 ms for statistics and 2.08 ms for HSK 3 readiness on 5,000 attempts, medians of 31 warmed runs in Node. No comparable 3.0 analytics-only measurement was available. Startup, navigation, CPU and memory showed no consistent improvement. Startup varied from 715–4,648 ms in 3.0 and 739–906 ms in 4.0. Working sets can double-count shared memory. The offline data bundle still triggers Vite’s size advisory.

## Verification

| Check | Result |
| --- | --- |
| Build and unit tests | TypeScript, Vite and packaging passed. All 16 tests passed, including grading, XP caps, streak and shield, spaced reviews, mastery, readiness, focus exclusions, transaction rollback, migration and recovery. |
| [Curriculum manifest](curriculum/manifest.json) and [coverage](curriculum/coverage.json) | 4,036 practice items accepted, 540 mock items checked, zero reported errors. Schema, duplicate and grading checks cannot rule out semantic overlap. |
| [Desktop](docs/verification/desktop-run4.txt) | Six tracks, lessons, tests, all six interview roles, focus, themes, persistence, audio and one complete paper per level passed. |
| [Formats](docs/verification/formats-run4.txt) | All 17 bank formats submitted. Opened and checked section navigation and pinyin for the other six papers. Character blanks and Chinese Match covered separately. |
| [Timers](docs/verification/timing-run4.txt) and [migration](docs/verification/migration-run4.txt) | Accelerated expiry, section locks, partial interview rating, accepted word order, writing points, legacy profile, exclusive plan and due queue passed. |
| [Arcade and notebook](docs/verification/games-run4.txt) | All six games, confidence, hints, notebook, achievements, animation preference, sounds setting and restart passed. |
| [Recovery and input](docs/verification/final-run4.txt) | Local snapshot, export, cancel, restore and safety copy, revealed-card neutrality, Byte toggle, playback limit, resumed code and Hanzi answers, writing score and 1,000 × 690 screen widths passed. File pickers and confirmation responses were automated with test doubles. |
| Packaging | Extracted ZIP and isolated NSIS setup each matched all 74 packaged files by SHA-256. The test uninstaller removed its folder. Test setup used the same payload with compression, shortcuts and registry integration disabled. The production installer was compiled and hashed. Real Windows integration was left untouched. |

**Input limitation.** The helper requests an installed Simplified Chinese layout only for character fields and attempts restoration on blur. Windows can decline a [window-scoped layout request](https://learn.microsoft.com/en-us/windows/win32/winmsg/wm-inputlangchangerequest). One earlier run indicated Chinese. The final [layout probe](docs/verification/input-run4.txt) saw English before, during and after focus. Reliable native switching, restoration from a successful switch and physical Microsoft Pinyin composition remain unconfirmed. The packaged offline picker entered 行 from hang, retained it after restart and earned 8/300 on a single-answer paper. The Enter guard was exercised with simulated composition events. The offline single-syllable index was built from [pinyin-pro](https://github.com/zh-lx/pinyin-pro) under its [MIT licence](public/Pinyin-Pro-LICENSE.txt). It does not install a language pack.

For reproducibility run `npm test`, `node curriculum/audit4.mjs` and `npm run package`. Set `$env:PACKAGED='1'` in PowerShell and run the scripts under [tests](tests) named desktop, formats, timing, migration, games and final with Node. The answer comparison uses the frozen audit ordering. Adding items can change that sample. Preserve the frozen audit files as historical evidence.
