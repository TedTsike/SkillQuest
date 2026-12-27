import { boot, errors } from './launch.mjs'
import assert from 'node:assert/strict'

const { app, page } = await boot()
const click = (name) => page.getByRole('button', { name, exact: true }).click()
const see = (text) => page.getByText(text, { exact: true }).first().waitFor()
const skip = (minutes) => page.clock.fastForward(minutes * 60000 + 350)
try {
  await page.clock.install()
  await click('Practice')
  await click('Mock interview')
  await page.getByRole('combobox', { name: 'Duration' }).selectOption('15')
  await click('Start interview')
  await page.locator('dialog textarea').fill('Keep this answer at timeout.')
  await skip(15)
  await see('Answers submitted')
  await see('Keep this answer at timeout.')
  assert.equal(await page.locator('dialog textarea').count(), 0)
  const save = page.getByRole('button', { name: 'Save & view results' })
  assert.ok(await save.isDisabled())
  await page.locator('dialog select').selectOption('1')
  await save.click()
  await see('0% complete and correct')
  await click('Done')
  await click('HSK exam')
  await click('HSK 3')
  await click('Start mock exam')
  await see('Listening · 1 / 80')
  await click('Finish section')
  await skip(40)
  await see('Reading · 41 / 80')
  assert.equal(await page.locator('.navigator button').count(), 30)
  assert.equal(await page.locator('.review,.feedback,.guide').count(), 0)
  await skip(30)
  await see('Writing · 71 / 80')
  await click('Next')
  for (const word of ['我', '比', '他', '高', '多了']) {
    await page.locator('.bank').getByRole('button', { name: word, exact: true }).click()
  }
  await skip(15)
  await see('Answers submitted')
  await save.click()
  await see('12 / 300 · Keep practising')
  assert.deepEqual(errors, [])
  console.log(
    'Interview expiry, partial ratings, HSK section locks, alternate word order and scoring passed',
  )
} catch (error) {
  console.error(errors, (await page.locator('body').innerText()).slice(-800))
  throw error
} finally {
  await app.close()
}
