import { boot, errors, profile } from './launch.mjs'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
let { app, page } = await boot()
const one = (s) => page.locator(s).first()
const click = (name) => page.getByRole('button', { name, exact: true }).click()
const see = (text) => page.getByText(text, { exact: true }).first().waitFor()
const shot = async (name) => {
  await page.waitForTimeout(350)
  await page.screenshot({ path: 'test-output/' + name + '.png' })
}
const set = (name, value) => page.getByRole('combobox', { name, exact: true }).selectOption(value)
async function leave() {
  await click('Exit session')
  await click('Leave')
}
async function discard() {
  await click('Exit assessment')
  await click('Discard')
}
async function save() {
  await click('Submit answers')
  await click('Confirm submission')
  const selects = page.locator('dialog select')
  for (const select of await selects.all()) await select.selectOption('2')
  await click('Save & view results')
  await see('Done')
}
try {
  await shot('phase2')
  await click('Start lesson')
  await see('Study notes')
  await click('Start practice')
  await page.locator('.options button').first().click()
  await click('Check answer')
  await one('.feedback').waitFor()
  await click('Continue')
  await click('Reveal answer')
  await click('I knew it')
  await click('Continue')
  await leave()
  await click('Learn')
  for (const subject of [
    'Python',
    'Machine Learning',
    'Artificial Intelligence',
    'Data Science',
    'AI Security & Safety',
    'Mandarin Chinese',
  ]) {
    await click(subject)
    await set('Difficulty', subject === 'Mandarin Chinese' ? '2' : '3')
    await one('button.lesson').click()
    await click('Start practice')
    await one('.question').waitFor()
    assert.ok(
      (await one('.question .eyebrow').innerText()).toLowerCase().includes(subject.toLowerCase()),
    )
    await leave()
  }
  await click('Practice')
  await shot('prep')
  await set('Subject', 'py')
  await set('Question format', 'coding')
  await click('Start practice')
  await one('textarea').fill('def solve(r): return r')
  await click('Compare with reference')
  await one('.review').waitFor()
  await one('.rubric').click()
  await one('.feedback').waitFor()
  await leave()
  await set('Subject', 'ml')
  await set('Question format', 'calc')
  await click('Test')
  await click('Start test')
  await one('dialog input').fill('12')
  assert.equal(await page.locator('.feedback,.guide,.review').count(), 0)
  await save()
  await click('Done')
  await click('Mock interview')
  for (const role of ['py', 'ml', 'ai', 'ds', 'sec', 'research']) {
    await set('Interview role', role)
    await set('Duration', role === 'sec' ? '60' : role === 'ds' ? '30' : '15')
    await click('Start interview')
    await one('textarea').fill('Compare performance with a matched baseline.')
    await click('Next')
    await click('Previous')
    assert.ok((await one('textarea').inputValue()).startsWith('Compare'))
    if (role === 'ml') {
      await save()
      await shot('interview')
      await click('Done')
    } else await discard()
  }
  await click('HSK exam')
  for (const [level, counts] of [
    [1, [20, 20]],
    [2, [35, 25]],
    [3, [40, 30, 10]],
  ]) {
    await click('HSK ' + level)
    await click('Start mock exam')
    await click('Play Mandarin')
    await page.waitForFunction(() => document.querySelector('audio')?.currentTime > 0)
    assert.equal(await page.locator('.feedback,.guide,.review').count(), 0)
    for (const [i, n] of counts.entries()) {
      assert.equal(await page.locator('.navigator button').count(), n)
      if (level === 3 && i === 0) await shot('paper')
      if (i < 2) await one('.options button').click()
      if (i < counts.length - 1) {
        await click('Finish section')
        await click('Confirm submission')
      }
    }
    await save()
    await click('Done')
  }
  await click('Home')
  await click('Balanced learning')
  await set('Learning focus', 'h2')
  await click('Save focus')
  await see('HSK 2 preparation')
  assert.match(await one('.hero-detail').innerText(), /HSK 2/)
  await page.getByRole('button', { name: /Daily practice/ }).click()
  await one('.question').waitFor()
  assert.match(await one('.question .eyebrow').innerText(), /mandarin/i)
  await leave()
  await click('Arcade')
  await click('Battle boss')
  await one('.question').waitFor()
  assert.match(await one('.question .eyebrow').innerText(), /mandarin/i)
  await leave()
  await click('Home')
  await click('HSK 2 preparation')
  await set('Learning focus', 'custom')
  await one('.weight-grid select').selectOption('0')
  await shot('focus')
  await page.locator('dialog summary').click()
  await page.locator('dialog .checks label').filter({ hasText: 'HSK 2 · Study & work' }).click()
  await click('Save focus')
  await click('Arcade')
  await click('Battle boss')
  await see('Guardian · 3 HP')
  await leave()
  await click('Home')
  await click('Custom focus')
  await set('Learning focus', 'ml')
  await click('Save focus')
  await click('Toggle theme')
  await one('.light').waitFor()
  await app.close()
  ;({ app, page } = await boot())
  await one('.light').waitFor()
  await see('Machine learning interviews')
  await click('Arcade')
  await click('Start speed round')
  await one('.question').waitFor()
  assert.match(await one('.question .eyebrow').innerText(), /machine learning/i)
  await leave()
  await click('Progress')
  await shot('progress2')
  const db = new DatabaseSync(profile + '/learning.sqlite', { readOnly: true })
  assert.equal(db.prepare("select count(*) n from attempts where mode='exam'").get().n, 180)
  assert.equal(db.prepare("select count(*) n from attempts where mode='interview'").get().n, 5)
  db.close()
  assert.deepEqual(errors, [])
  console.log(
    'All tracks, all roles, written feedback, exams, playback, focus and persistence passed',
  )
} catch (e) {
  console.error(errors, (await one('body').innerText()).slice(-800))
  await shot('failure2')
  throw e
} finally {
  await app.close()
}
