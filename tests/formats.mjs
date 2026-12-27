import { boot, errors } from './launch.mjs'
import assert from 'node:assert/strict'
const { app, page } = await boot()
const first = (s) => page.locator(s).first()
const click = (name) => page.getByRole('button', { name, exact: true }).click()
const choose = (name, v) => page.getByRole('combobox', { name, exact: true }).selectOption(v)
try {
  await click('Practice')
  for (const type of 'choice multi binary output completion debug flash calc written interview design compare coding listening reading arrange scenario'.split(
    ' ',
  )) {
    await choose('Question format', type)
    await click('Start practice')
    const panel = first('.question')
    await panel.waitFor()
    if (type === 'flash') {
      await click('Reveal answer')
      await click('I knew it')
    } else if (await panel.locator('textarea').count()) {
      await panel.locator('textarea').fill('Check an independent holdout and compare to baseline.')
      await click('Compare with reference')
      await first('.rubric').click()
    } else {
      if (type === 'arrange') {
        for (const el of await panel.locator('.bank button').all()) await el.click()
      } else if (await panel.locator('input').count())
        await panel.locator('input').first().fill('0')
      else if (type === 'choice') {
        await page.keyboard.press('1')
        await panel.locator('.options button[aria-pressed=true]').waitFor()
      } else await panel.locator('.options button').first().click()
      await click('Check answer')
    }
    await first('.feedback').waitFor()
    await click('Exit session')
    await click('Leave')
    console.log(type, 'OK')
  }
  await click('HSK exam')
  for (const level of [1, 2, 3]) {
    await click('HSK ' + level)
    for (const paper of ['2', '3']) {
      await choose('Unofficial mock paper', paper)
      await click('Start mock exam')
      assert.equal(await page.locator('.navigator button').count(), [20, 35, 40][level - 1])
      await click('Finish section')
      await click('Confirm submission')
      await page.waitForFunction(
        (n) => document.querySelectorAll('.navigator button').length === n,
        [20, 25, 30][level - 1],
      )
      await page
        .locator('.navigator button')
        .nth(level === 1 ? 10 : level === 2 ? 15 : 0)
        .click()
      if (level !== 3) {
        await first('.question .reading').waitFor()
        await first('.question .options .option-copy small').waitFor()
      } else assert.equal(await page.locator('.reading,.option-copy small').count(), 0)
      await click('Exit assessment')
      await click('Discard')
      console.log('HSK', level, paper, 'OK')
    }
  }
  assert.deepEqual(errors, [])
} catch (e) {
  console.log(errors, (await first('body').innerText()).slice(-600))
  throw e
} finally {
  await app.close()
}
