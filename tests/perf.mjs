import { _electron } from 'playwright-core'
import { DatabaseSync } from 'node:sqlite'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
const version = process.argv[2] || 4
const root = path.resolve('release-v' + version + '/SkillQuest-win32-x64')
const dir = fs.mkdtempSync(path.resolve('test-output', 'perf-'))
const file = dir + '/learning.sqlite'
const req = createRequire(import.meta.url)
const { extractFile } = await import('@electron/asar')
fs.writeFileSync(
  dir + '/store.cjs',
  extractFile(root + '/resources/app.asar', 'electron/store.cjs'),
)
const { openStore } = req(dir + '/store.cjs')
openStore(file).close()
const db = new DatabaseSync(file)
const ids = fs
  .globSync('src/units/*/*.json')
  .flatMap((f) => JSON.parse(fs.readFileSync(f)).questions.map((q) => q.id))
db.exec('BEGIN')
const insert = db.prepare('insert into attempts values(null,?,?,?,?,?,?,?)')
for (let i = 0; i < 5000; i++)
  insert.run(ids[i % ids.length], '["a"]', i % 2, (i % 2) * 10, 'practice', '2025-12-01', i)
db.exec('COMMIT')
db.close()
const store = openStore(file)
const t = performance.now()
for (let i = 0; i < 15; i++) store.read()
const stats = {
  readMs: (performance.now() - t) / 15,
  packageMB:
    fs
      .globSync('**/*', { cwd: root })
      .map((f) => fs.statSync(path.join(root, f)))
      .filter((x) => x.isFile())
      .reduce((n, x) => n + x.size, 0) / 1e6,
  runs: [],
}
store.close()
for (let run = 0; run < 3; run++) {
  const start = performance.now()
  const app = await _electron.launch({
    executablePath: path.join(root, 'SkillQuest.exe'),
    args: [],
    env: { ...process.env, SKILLQUEST_TEST_PROFILE: dir },
  })
  try {
    const page = await app.firstWindow()
    page.setDefaultTimeout(15000)
    await page.getByText('Learning paths').waitFor()
    const ready = performance.now() - start
    const click = (name) => page.getByRole('button', { name, exact: true }).first().click()
    const begin = performance.now()
    await click('Progress')
    await page.locator('.insights').first().waitFor()
    const nav = performance.now() - begin
    await click('Practice')
    const set = performance.now()
    await click('Start practice')
    await page.locator('.question').waitFor()
    const question = performance.now() - set
    const timing = await page.evaluate(async () => {
      const audio = new Audio(
          location.href.includes('release-v4') ? './speech/m0000.flac' : './mandarin/m0000.wav',
        ),
        start = performance.now()
      audio.muted = true
      await audio.play()
      const play = performance.now() - start
      const frames = []
      let last = performance.now()
      for (let i = 0; i < 30; i++)
        await new Promise((r) =>
          requestAnimationFrame(() => {
            const now = performance.now()
            frames.push(now - last)
            last = now
            r()
          }),
        )
      return {
        play,
        frame: frames.reduce((a, b) => a + b) / frames.length,
        heap: performance.memory?.usedJSHeapSize / 1e6,
      }
    })
    const usage = await app.evaluate(async ({ app }) => {
      app.getAppMetrics()
      await new Promise((r) => setTimeout(r, 500))
      return app
        .getAppMetrics()
        .reduce(
          (s, m) => ({
            cpu: s.cpu + Math.max(0, m.cpu.percentCPUUsage),
            mb: s.mb + m.memory.workingSetSize / 1024,
          }),
          { cpu: 0, mb: 0 },
        )
    })
    await page.evaluate(() => localStorage.removeItem('skillquest-4-draft'))
    stats.runs.push({ ready, nav, question, ...timing, ...usage })
  } finally {
    await app.close()
  }
}
fs.writeFileSync('test-output/perf' + version + '.json', JSON.stringify(stats, null, 2))
console.log(stats)
