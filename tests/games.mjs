import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { boot, errors, profile } from './launch.mjs'
let { app, page } = await boot()
const button = (name) => page.getByRole('button', { name, exact: true })
const click = (name) => button(name).click()
const one = (s) => page.locator(s).first()
const choose = (name, v) => page.getByRole('combobox', { name, exact: true }).selectOption(v)
const shot = async (name) => {
  await page.waitForTimeout(300)
  await page.screenshot({ path: 'test-output/' + name + '.png' })
}
const see = (t) => page.getByText(t, { exact: true }).first().waitFor()
async function answer() {
  await one('dialog .question').waitFor()
  if (await one('.question input').count()) await one('.question input').fill('0')
  else if (await one('.question .bank').count())
    for (const x of await page.locator('.question .bank button').all()) await x.click()
  else if (await one('.question .tokens').count()) {
    for (const x of await page.locator('.question .tokens').all())
      await x.locator('button').first().click()
  } else await one('.question .options button').click()
  await click('Check answer')
  await one('.feedback').waitFor()
}
try {
  await click('Settings')
  await page.getByLabel('Animations').uncheck()
  await page.getByLabel('Answer sounds').check()
  await page.getByLabel('Streak protection').check()
  await click('Save settings')
  await click('Start lesson')
  await click('Start practice')
  await click('Bookmark')
  await button('Remove bookmark').waitFor()
  await one('.guide summary').click()
  await answer()
  await page.locator('.prize').waitFor()
  await click('Hard')
  await page.locator('.confidence [aria-pressed=true]').waitFor()
  await shot('review3')
  await click('Exit session')
  await click('Leave')
  await click('Practice')
  await click('Notebook')
  await choose('Subject', 'py')
  await choose('Difficulty', '0')
  await choose('Topic', 'Sequences & collections')
  await page.getByText('Solution & explanation').first().click()
  await page.getByText('Tuple keys', { exact: false }).first().waitFor()
  await shot('notebook3')
  await click('Retry')
  await page.locator('dialog .options button').filter({ hasText: 'Sequence unpacking' }).click()
  await click('Check answer')
  await click('Easy')
  await page.locator('.confidence [aria-pressed=true]').waitFor()
  await click('See results')
  await click('Done')
  await choose('Review status', 'Bookmarks')
  await click('Review set · 1')
  await click('Exit session')
  await click('Leave')
  await app.close()
  ;({ app, page } = await boot())
  await one('.still').waitFor()
  await click('Practice')
  await click('Notebook')
  await choose('Review status', 'Bookmarks')
  await click('Remove bookmark')
  await see('0 items')
  await click('Arcade')
  await shot('arcade3')
  await page.clock.install()
  await choose('Arcade subject', 'py')
  assert.ok(await button('Start matching').isDisabled())
  await choose('Round length', '2')
  await click('Start speed round')
  await answer()
  await page.clock.fastForward(61000)
  await one('.run-status').waitFor()
  await page.clock.fastForward(60000)
  await one('.result .entry').waitFor()
  await click('Done')
  for (const [name, subject] of [
    ['Start survival', 'py'],
    ['Start detective', 'py'],
    ['Start matching', 'zh'],
    ['Start building', 'zh'],
    ['Battle boss', 'ml'],
  ]) {
    await choose('Arcade subject', subject)
    await click(name)
    for (let i = 0; i < 16; i++) {
      if (!i && subject === 'zh') await shot(name.includes('matching') ? 'match3' : 'builder3')
      await answer()
      if (await button('See results').count()) {
        await click('See results')
        break
      }
      await click('Continue')
    }
    await one('.result .entry summary').click()
    await one('.result .entry .review').waitFor()
    await click('Done')
    console.log('Completed', name)
  }
  await click('Progress')
  await choose('Readiness target', 'h3')
  await see('Insufficient evidence')
  await click('Accuracy')
  await shot('progress3')
  const db = new DatabaseSync(profile + '/learning.sqlite', { readOnly: true })
  assert.equal(db.prepare('SELECT count(DISTINCT mode) n FROM games').get().n, 6)
  const a = db.prepare('SELECT * FROM review_details ORDER BY attempt LIMIT 2').all()
  assert.equal(a[0].hint, 1)
  assert.equal(a[0].rating, 'Hard')
  assert.equal(a[1].rating, 'Easy')
  assert.ok(a[0].elapsed > 0)
  assert.deepEqual(errors, [])
  db.close()
  console.log(
    'Notebook, hint, confidence, achievements, settings, restart and all six games passed',
  )
} catch (e) {
  console.log(errors, (await one('body').innerText()).slice(-700))
  await shot('failed3')
  throw e
} finally {
  await app.close()
}
