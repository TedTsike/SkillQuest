import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { boot, profile, errors } from './launch.mjs'
import { DatabaseSync } from 'node:sqlite'
import { strict as assert } from 'node:assert'
import fs from 'node:fs'
let { app, page } = await boot()
const click = (name) => page.getByRole('button', { name, exact: true }).click()
const shot = async (name) => {
  await page.waitForTimeout(360)
  await page.screenshot({ path: 'test-output/' + name + '.png' })
}
const first = (s) => page.locator(s).first()
const choose = (name, v) => page.getByRole('combobox', { name, exact: true }).selectOption(v)
const leave = async () => {
  await click('Exit session')
  await click('Leave')
}
const confirm = async () => {
  await click('Finish section')
  await click('Confirm submission')
}
const count = () => {
  const db = new DatabaseSync(profile + '/learning.sqlite', { readOnly: true })
  try {
    return db.prepare('SELECT COUNT(*) n FROM attempts').get().n
  } finally {
    db.close()
  }
}
const restore = async (response) => {
  await app.evaluate(
    ({ dialog }, { profile, response }) => {
      dialog.showOpenDialog = async () => ({ filePaths: [profile + '/export.sqlite'] })
      dialog.showMessageBox = async () => ({ response })
    },
    { profile, response },
  )
  await click('Restore…')
}
try {
  await shot('home4')
  await click('Settings')
  await first('.backups summary').click()
  await click('Back up now')
  await page.getByText(/Backup saved/).waitFor()
  assert.ok(fs.readdirSync(profile).some((x) => x.startsWith('SkillQuest-')))
  await app.evaluate(({ dialog }, dir) => {
    dialog.showSaveDialog = async () => ({ filePath: dir + '/export.sqlite' })
  }, profile)
  await click('Export…')
  await page.getByText(/export.sqlite/).waitFor()
  await click('Close settings')
  await click('Practice')
  await choose('Subject', 'zh')
  await choose('Question format', 'flash')
  await click('Start practice')
  for (const side of ['0', '1', '2', '3']) await choose('Recall direction', side)
  await click('Reveal answer')
  await first('.recall b').waitFor()
  assert.equal(count(), 0)
  await shot('flash4')
  await click('I knew it')
  await first('.confidence').waitFor()
  await leave()
  await click('HSK exam')
  await click('HSK 3')
  await choose('Unofficial mock paper', '2')
  await click('Start mock exam')
  await click('Play Mandarin')
  await page.waitForFunction(() => document.querySelector('audio')?.currentTime > 0)
  await page.evaluate(() => (document.querySelector('audio').playbackRate = 8))
  await click('Replay')
  await page.getByText('Two plays used').waitFor()
  assert.ok(await page.locator('.sound').isDisabled())
  await confirm()
  await confirm()
  await page.locator('.navigator button').nth(5).click()
  const input = first('.hanzi input')
  const win = await app.evaluate(({ BrowserWindow }) => {
    const win = BrowserWindow.getAllWindows()[0]
    win.focus()
    return [win.getNativeWindowHandle().readBigUInt64LE().toString(), String(process.pid)]
  })
  execFileSync(
    process.env.SystemRoot + '/Microsoft.NET/Framework64/v4.0.30319/csc.exe',
    [
      '/nologo',
      '/out:' + path.resolve('test-output/LayoutProbe.exe'),
      path.resolve('tests/LayoutProbe.cs'),
    ],
    { windowsHide: true },
  )
  const probe = () =>
    execFileSync('test-output/LayoutProbe.exe', win, { windowsHide: true }).toString()
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].focus())
  await page.bringToFront()
  const previous = probe()
  await input.focus()
  await page.waitForTimeout(700)
  const during = probe()
  console.log('Native input status', await first('.hanzi button').innerText())
  await input.pressSequentially('hang')
  await input.dispatchEvent('compositionstart')
  await input.press('Enter')
  assert.equal(await input.inputValue(), 'hang')
  await input.dispatchEvent('compositionend')
  await first('.candidates button').waitFor()
  await shot('input4')
  await page.locator('.candidates button').filter({ hasText: '行' }).first().click()
  assert.equal(await input.inputValue(), '行')
  await input.blur()
  await page.waitForTimeout(350)
  console.log('Layout before, focused, blurred', previous, during, probe())
  assert.equal(previous, probe())
  await shot('character4')
  await app.close()
  ;({ app, page } = await boot())
  await page.getByRole('button', { name: /Continue · HSK 3/ }).click()
  assert.equal(await first('.hanzi input').inputValue(), '行')
  await click('Submit answers')
  await click('Confirm submission')
  await click('Save & view results')
  await page.getByText('8 / 300 · Keep practising', { exact: true }).waitFor()
  await click('Done')
  assert.equal(count(), 81)
  await click('Settings')
  await first('.backups summary').click()
  await restore(0)
  await page.getByText('Cancelled', { exact: true }).waitFor()
  assert.equal(count(), 81)
  await restore(1)
  await first('.backups').waitFor({ state: 'hidden' })
  await page.getByText('Learning paths', { exact: true }).waitFor()
  assert.equal(count(), 0)
  assert.ok(fs.readdirSync(profile).some((x) => x.includes('before-restore')))
  await click('Practice')
  await choose('Subject', 'py')
  await choose('Question format', 'coding')
  await click('Start practice')
  await first('textarea').fill('print(42)')
  await app.close()
  ;({ app, page } = await boot())
  await page.getByRole('button', { name: /Continue · Custom practice/ }).click()
  assert.equal(await first('textarea').inputValue(), 'print(42)')
  await leave()
  await click('Settings')
  await page.getByLabel('Show Byte').uncheck()
  await click('Save settings')
  await click('Toggle theme')
  await click('Home')
  assert.ok(!(await first('.byte').isVisible()))
  await app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows()[0].setContentSize(1000, 690),
  )
  for (const nav of ['Home', 'Learn', 'Practice', 'Arcade', 'Progress']) {
    await click(nav)
    await shot('compact' + nav)
    assert.ok(
      await page.evaluate(
        () =>
          document.querySelector('main').scrollWidth <=
          document.querySelector('main').clientWidth + 1,
      ),
      nav,
    )
  }
  assert.deepEqual(errors, [])
  console.log(
    'Backup/export, cancellation, restore, recall, IME guard, Hanzi entry, timers, restart, layouts passed',
  )
} catch (e) {
  console.log(errors, (await first('body').innerText()).slice(-650))
  await shot('fail4')
  throw e
} finally {
  await app.close()
}
