import { DatabaseSync } from 'node:sqlite'
import { readdirSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { boot, errors, profile } from './launch.mjs'
import { dayKey } from '../electron/store.cjs'
import { addDays } from '../src/learning.ts'
const today = dayKey()
const db = new DatabaseSync(profile + '/learning.sqlite')
db.exec(`CREATE TABLE attempts(id INTEGER PRIMARY KEY,question TEXT NOT NULL,response TEXT NOT NULL,correct INTEGER NOT NULL,xp INTEGER NOT NULL,mode TEXT NOT NULL,day TEXT NOT NULL,created INTEGER NOT NULL);
CREATE TABLE settings(id INTEGER PRIMARY KEY,prefs TEXT NOT NULL);
CREATE TABLE games(id INTEGER PRIMARY KEY,mode TEXT NOT NULL,score INTEGER NOT NULL,won INTEGER NOT NULL,created INTEGER NOT NULL);`)
const focus = { preset: 'py', duration: 15, topics: [], weights: {}, date: '' }
db.prepare('INSERT INTO settings VALUES(1,?)').run(
  JSON.stringify({ name: 'QA', theme: 'light', focus }),
)
const insert = db.prepare('INSERT INTO attempts VALUES(NULL,?,?,?,?,?,?,?)')
insert.run(
  'py.v2.001.0',
  '["Tuple keys"]',
  0,
  0,
  'lesson',
  addDays(today, -3),
  Date.now() - 259200000,
)
insert.run('ml.v2.001.0', '["wrong"]', 0, 0, 'practice', addDays(today, -4), Date.now() - 345600000)
db.close()
let { app, page } = await boot()
const click = (name) => page.getByRole('button', { name, exact: true }).click()
try {
  assert.ok(readdirSync(profile).some((f) => f.includes('.pre-v3-')))
  await page.locator('.light').waitFor()
  await page.getByRole('button', { name: /Review due.*1 items?/ }).click()
  await page.locator('.options button').filter({ hasText: 'Sequence unpacking' }).click()
  await click('Check answer')
  await click('Easy')
  await page.getByText(new RegExp('Next review ' + addDays(today, 5))).waitFor()
  await click('See results')
  await page.getByText(/completion bonus/).waitFor()
  await click('Done')
  await page.getByRole('button', { name: /Daily practice/ }).click()
  await page.locator('.plan-info').waitFor()
  assert.match(await page.locator('.question .eyebrow').innerText(), /python/i)
  await click('Exit session')
  await click('Leave')
  await app.close()
  ;({ app, page } = await boot())
  assert.equal(await page.getByRole('button', { name: /Review due/ }).count(), 0)
  await click('Practice')
  await click('Notebook')
  await page.getByRole('combobox', { name: 'Review status' }).selectOption('Due now')
  await page.getByText(/1 items?$/, { exact: true }).waitFor()
  assert.match(await page.locator('.entry').innerText(), /Supervised learning/i)
  assert.deepEqual(errors, [])
  console.log(
    'Upgrade, exclusive scheduled queue, daily plan, confidence interval and restart passed',
  )
} finally {
  await app.close()
}
