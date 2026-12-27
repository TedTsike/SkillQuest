# SkillQuest 2.0 · Curriculum and test report

The installed question files contain **4,036 practice questions** and **180 separate mock exam items**. The original 60 starter questions are excluded from both figures. See the [unit matrix](coverage.json) for all 110 topics, concepts, difficulty and format counts, and the [manifest](manifest.json) for question IDs, validation categories and batch fingerprints.

| Area | Target | Generated | Passed screening | Units | Examples |
| --- | ---: | ---: | ---: | ---: | --- |
| Python and programming | 600 | 600 | 600 | 15 | Closures, dynamic programming, concurrency, NumPy, testing, performance |
| Machine learning | 700 | 700 | 700 | 18 | Model selection, leakage, calibration, cross-dataset vision benchmarks, ablations, drift |
| Artificial intelligence | 600 | 600 | 600 | 16 | Search, detection, attention, retrieval, adapters, reinforcement learning, GPU inference |
| Data science and statistics | 600 | 600 | 600 | 14 | Probability, power, experiments, SQL, pipelines, business decisions |
| AI security and safety | 500 | 500 | 500 | 14 | Fictional defensive reviews, document trust, permissions, privacy, oversight, incident response |
| HSK 1 | 250 | 262 | 262 | 11 | Introductions, family, dates, counting, classroom language |
| HSK 2 | 300 | 312 | 312 | 11 | Shopping, transport, comparisons, aspect and everyday replies |
| HSK 3 | 450 | 462 | 462 | 11 | Work, study, travel, 把, 被 and more complex comparisons |
| **Total** | **4,000** | **4,036** | **4,036** | **110** | |

Each technical subject has 20% beginner, 40% intermediate, 30% advanced and 10% expert items. The bank uses 300 technical cases with ten different tasks per case. The same concept can recur in a diagnosis, a comparison and a design exercise. Some question stems, rubrics and advice repeat across cases. The counts represent exercises, not independent scenarios. The 17 practice formats include 41 coding labs, 179 calculations, 300 design questions, 120 sentence arrangements and 139 listening tasks.

## Study and preparation

Learn offers study notes and examples. Practice offers hints and immediate feedback. Test delays feedback. Daily study and Arcade use balanced, single-track or custom weights and topic exclusions. Time budgets are estimates. Presets and target dates can change without clearing progress.

Mock interviews cover Python developer, machine learning engineer, AI engineer, data scientist, AI security and safety, and AI research roles. Sessions run for 15, 30 or 60 minutes. After submission, compare written work against model answers, key points, alternatives and common mistakes. Partial ratings highlight revision needs. Only full ratings earn credit. No learner code is executed.

### Traditional six-level HSK 2.0

The [dictionary](dictionary.json) has 150, 150 and 300 new vocabulary entries. Counts use the selected list's segmentation. Multiple senses can share a written form. Vocabulary checks drew on the Manchester Confucius Institute lists for [HSK 1](https://hummedia.manchester.ac.uk/schools/salc/centres/confucius/hsk/vocabularylists/hsk-level-1-vocabulary-list.pdf), [HSK 2](https://hummedia.manchester.ac.uk/schools/salc/centres/confucius/hsk/vocabularylists/hsk-level-2-vocabulary-list.pdf) and [HSK 3](https://hummedia.manchester.ac.uk/schools/salc/centres/confucius/hsk/vocabularylists/hsk-level-3-vocabulary-list.pdf). Context-specific readings include [假](https://zdic.net/hans/假) and [还](https://zdic.net/hans/还).

The three [original practice papers](../src/papers) use the following section counts and active time budgets. Listening includes time for answer transfer. The app skips administrative setup time. See the [traditional exam overview](https://www.chinesetest.cn/userfiles/upload/HSK2020.pdf).

| Structure reference | Listening | Reading | Writing | Total active time | Target |
| --- | --- | --- | --- | ---: | ---: |
| [HSK 1](https://download.chinesetest.cn/newhsk-site/Syllabus/H1_DG.pdf) | 20 in 18 min | 20 in 17 min | — | 35 min | 120/200 |
| [HSK 2](https://download.chinesetest.cn/newhsk-site/Syllabus/H2_DG.pdf) | 35 in 28 min | 25 in 22 min | — | 50 min | 120/200 |
| [HSK 3](https://download.chinesetest.cn/newhsk-site/model/HSK3_yj.pdf) | 40 in 40 min | 30 in 30 min | 10 in 15 min | 85 min | 180/300 |

There is **one unofficial mock per level**. Each section contributes its rounded percentage out of 100. Treat the result as a revision aid. Official scores use their own [scoring procedure](https://m.chinesetest.cn/userfiles/maket_donwload/2015/no4_HSK.pdf). The mock uses replayable speech, symbol pictures and simplified matching. Character entry uses an exact key and sentence tasks accept listed alternatives. Additional natural answers may exist. Repeating the same paper may overstate readiness.

## Validation and limits

| Practice classification | Count | Evidence |
| --- | ---: | --- |
| Execution-verified | 90 | 60 trusted Python exercises, 19 exception checks and 11 SQLite exercises on a fixed fixture |
| Calculation-verified | 179 | Computed expressions compared against numerical keys with rounding tolerance |
| Linguistic-reference-checked | 880 | Vocabulary, listening and tone exercises based on the level lists and pronunciation data |
| Reasoning-reviewed | 2,887 | Authored technical tasks and 156 Mandarin sentence, dialogue and reading exercises |
 
The separate 180 mock items are reasoning-reviewed. Automated checks cover IDs, required fields, option keys, grading, alternative characters, rubric fields, exam counts, vocabulary coverage and audio data. The final screen reported zero duplicate IDs, normalized stimulus collisions, technical number-only variants or repeated answer/comparison pairs across 600 pair checks. There were no flagged pending or rejected items. Similar ideas and factual errors can still escape these checks. No independent domain expert or native speaker has certified the bank.

Microsoft Huihui Desktop (zh-CN) produced the bundled audio locally. The archive contains 848 waveform files including a superseded clip. File checks and playback tests cannot verify every spoken tone. Some ambiguous words omit standalone audio. No English voice substitution is used.

Selected technical references cover [Python data structures](https://docs.python.org/3/tutorial/datastructures.html), [NumPy broadcasting](https://numpy.org/doc/stable/user/basics.broadcasting.html), [SQLite windows](https://www.sqlite.org/windowfunctions.html), [scikit-learn pitfalls](https://scikit-learn.org/stable/common_pitfalls.html) and [PyTorch transformers](https://docs.pytorch.org/docs/stable/generated/torch.nn.Transformer.html). Defensive design material draws on the [NIST generative AI profile](https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence) and [OWASP excessive agency guidance](https://genai.owasp.org/llmrisk/llm062025-excessive-agency/). References provide background for original exercises.

## Reproduction and maintenance

- All seven unit tests passed. Packaged Electron tests on an isolated profile covered six tracks, six role selections, all three papers, Mandarin playback, self-assessment, topic focus, both Arcade modes, theme persistence and SQLite records after restart. Accelerated-clock tests also verified interview expiry, automatic section changes, alternate word order and scoring. These were representative UI flows. The validator examined all content files.
- Run `npm test` from the project root. See [the guide](../README.md) for packaging and UI tests. The manifest contains 30 batches of 104–150 questions. Preserve stable item IDs and compare digests after changes. Append new records without renumbering existing items. Back up the manifest before regenerating it with `npm run validate`.
- To rebuild technical content run `python -X utf8 curriculum/build.py` with NumPy and pandas installed. This script executes trusted authoring fixtures. Never feed it learner input or untrusted data.
- For Mandarin edits keep the checked dictionary and persistent speech map. The authoring script expects `pinyin-pro@3.29.5` in `test-output/reference/node_modules`. Run `node curriculum/mandarin.cjs` then `./curriculum/speech.ps1` in Windows PowerShell 7 with a Mandarin desktop voice. Verify changed readings, word senses, acceptable variants and audio before packaging. Authoring dependencies are outside the app.
