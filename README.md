# SkillQuest 4.0

SkillQuest is an offline Windows desktop app for studying Python, machine learning, artificial intelligence, data science, AI security and safety, and Mandarin Chinese. It includes 4,036 practice questions, six Arcade games, mock interviews and nine unofficial HSK 1–3 papers.

Built with Electron, React, Vite, TypeScript, Tailwind CSS, Framer Motion, Lucide and SQLite. Learning history stays on the computer.

## Run from source

Use Windows x64 and Node.js 24. The build uses the Windows .NET Framework C# compiler for the optional keyboard switcher. Downloading dependencies requires internet access once. The curriculum and compressed Mandarin audio are included.

```powershell
git clone https://github.com/TedTsike/SkillQuest.git
cd SkillQuest
npm ci
node node_modules/electron/install.js
npm test
npm start
```

## Packaging for Windows

Close the app and run `npm run package` to build the portable folder. For an optional installer, set `MAKENSIS` to the path of the NSIS compiler and run `node scripts/installer.cjs`. Generated binaries stay local.

Close any other version of SkillQuest before starting. Both editions use the same local profile. No account, internet access or development tools are required to study.

- **Run now** with `release-v4/SkillQuest-win32-x64/SkillQuest.exe`. When moving it to another PC, copy the entire release folder and keep its files together. Export your progress separately.
- **Install** with `release-v4/SkillQuest-4.0-Setup.exe`. Setup uses `%LOCALAPPDATA%\Programs\SkillQuest 4`, creates a Start menu shortcut and offers a desktop shortcut. The app and installer are unsigned. Windows may show Unknown publisher or SmartScreen. Run only the copy you trust.
- **Uninstall** through Windows Settings → Apps → Installed apps → SkillQuest 4.0. For the portable copy, remove its extracted application folder. Both leave the learning profile and backups in place.

## Daily use

1. Choose the focus name on **Home**. Set a subject or HSK level, or use Custom for topic filters and weights. Zero excludes a subject. Daily practice prioritises due reviews, weak concepts and new work within your time budget. **Learn** always lets you browse all subjects.
2. Use **Practice** for filtered exercises and **Notebook** for mistakes and bookmarks. Press 1–9 to select options outside text fields, Tab to move focus, Enter or Space to activate buttons and Esc to open the exit prompt. Rate recall with Again, Hard, Good or Easy. Written and coding answers use a self-assessment rubric. Learner code stays inert.
3. **Test** delays feedback. **Mock interview** offers six roles and 15, 30 or 60 minutes. Use **Save & view results** to record assessments. **Arcade** follows your focus. **Progress** shows mastery, achievements and readiness estimates. Select an HSK target to separate practice from mock results.
4. **Settings** controls the XP goal, theme, animations, Byte, keyboard switching, optional sounds and streak protection. Changes take effect when saved. Study days follow the Windows calendar. Correct the system clock before continuing if the app warns about future activity.

## Mandarin

- For general study choose Mandarin Chinese in Learn or Practice. On a flashcard, choose a recall direction, try it aloud, then reveal and self-rate. Revealing alone records nothing. Some words use a spoken sentence to distinguish readings.
- Under **Practice → HSK exam**, pick a level and paper. **Untimed exam practice** exposes that section with explanations. Reserve an unused paper for a fresh score. Full unofficial HSK 2.0 mocks have timed, locked sections. Play each listening item up to twice. Scores are estimates.
- Character fields request a Chinese layout when available. Use **Windows + Space** to select a keyboard manually, or toggle the field button to Manual. With English input, type an untoned syllable such as `hang`, then select 行 by clicking or pressing its number. Use `v` for ü and **More** to expand the list. Enter during composition does not submit the question. The indicator reflects the app’s switch request and can differ from manual Windows changes.

## Recovery and moving PCs

After an unexpected close, use **Continue** on Home. SkillQuest keeps one local draft for ordinary practice, lessons and assessments. Timers keep running. Arcade rounds have no draft. Leaving deliberately or replacing a draft clears unfinished work. Graded answers are saved immediately, while assessments save together after review.

1. Save changes to Settings. Open **Settings → Backup & recovery**. **Back up now** puts a checked snapshot beside `%APPDATA%\SkillQuest\learning.sqlite`. **Export** saves to a new file you choose. Backups contain saved attempts, settings, bookmarks, ratings and games. They are unencrypted and exclude the unfinished draft. Keep a copy outside the computer.
2. To restore on either PC, close other copies of SkillQuest, choose **Restore**, select the SQLite file, check the attempt count and confirm. This replaces saved data and clears the draft. A verified `learning.sqlite.before-restore-*.sqlite` copy allows you to undo it through Restore. Older profiles requiring migration get a `learning.sqlite.pre-v3-*.sqlite` snapshot before schema changes. A 3.0 profile already has the required schema.
3. If the profile cannot open, close SkillQuest and check free space and file permissions. With the app closed, preserve the entire profile folder in a separate location. If the database is damaged, rename the original profile folder, start with a clean profile and restore a known good export. Keep the original until you have checked your history.

## Adding a question

On a development machine with Node 24, run `npm ci` and, if needed, `node node_modules/electron/install.js`. Copy a matching item inside a [unit JSON](src/units). Assign a fresh permanent ID, edit the prompt, answer array, explanation, metadata and any choices, code or rubric. Never reuse another objective’s ID. Keep the authoring sources in [curriculum](curriculum) in sync before regenerating. For audio, update the speech map and include the matching FLAC. Source WAVs are optional local authoring files.

Run `npm test`, try the item via `npm start`, close the app and run `npm run package` to rebuild the 4.0 folder. Recreate the installer with `node scripts/installer.cjs` using NSIS via the MAKENSIS environment variable. Recreate the ZIP from the complete folder. See the [release report](PHASE4.md) for tests, sources and limitations.
