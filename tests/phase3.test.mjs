import { test } from 'node:test'
import assert from 'node:assert/strict'
import { globSync, readFileSync, mkdirSync, mkdtempSync, readdirSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { openStore } from '../electron/store.cjs'
import { outcome } from '../src/engine.ts'
import { model, plan, streakWithShield, rank, reward, skill } from '../src/learning.ts'
import { readiness, targets } from '../src/readiness.ts'
const bank = globSync('src/units/*/*.json').flatMap(
  (file) => JSON.parse(readFileSync(file)).questions,
)
const day = '2026-12-15'
const q = bank[0]
function attempt(question = q, correct = 1, date = day, extra = {}) {
  return {
    id: 1,
    question: question.id,
    mode: 'practice',
    day: date,
    correct,
    elapsed: 4500,
    response: '["answer"]',
    ...extra,
  }
}
const state = (log = [], date = day) => model({ log }, bank, date)
const item = (log) => state(log).items.get(q.id)
test('Spacing responds to hints, rating, actual due dates, early repeats and lapses', () => {
  const first = attempt(),
    again = attempt(q, 1, '2026-12-16'),
    third = attempt(q, 1, '2026-12-19')
  assert.equal(item([first]).due, '2026-12-16')
  assert.equal(item([first, again]).interval, 3)
  assert.equal(item([first, again, third]).interval, 7)
  assert.equal(item([first, again, { ...third, rating: 'Hard' }]).interval, 4)
  assert.equal(item([first, again, { ...third, rating: 'Easy' }]).interval, 12)
  for (const x of [{ correct: 0, rating: 'Easy' }, { hint: 1 }, { rating: 'Again' }]) {
    const a = item([first, again, { ...third, ...x }])
    assert.equal(a.interval, 1)
    assert.equal(a.retained, 0)
  }
  assert.equal(item([first, again, attempt(q, 1, '2026-12-17')]).due, '2026-12-19')
  const mastered = item([first, again, third, attempt(q, 1, '2026-12-26')])
  assert.equal(rank(mastered.score), 4)
  assert.equal(mastered.reviews, 3)
  assert.equal(rank(item(Array(60).fill(first)).score), 2)
  assert.equal(state([first]).percent(bank.filter((x) => x.subject === q.subject)) < 1, true)
})
test('Mistakes leave active review after spaced success and history survives a lapse', () => {
  const log = [
    attempt(q, 0, '2026-12-01'),
    ...['02', '05', '12', '28'].map((d) => attempt(q, 1, '2026-12-' + d)),
  ]
  assert.ok(item(log).mastered && item(log).score >= 85)
  const lost = item([...log, attempt(q, 0, '2026-12-29')])
  assert.equal(lost.wrong, 2)
  assert.ok(lost.mastered && lost.score < 85)
  assert.equal(lost.streak, 0)
  assert.ok(lost.miss)
})
test('Deterministic plan, duration, upcoming target, due work and strict subject/topic exclusions', () => {
  const focus = { preset: 'h3', duration: 15, topics: [], weights: {}, date: '' }
  const h = bank.filter((x) => x.hsk === 3)
  const m = state([
    ...h.slice(0, 20).map((x) => attempt(x, 0, '2026-12-10')),
    attempt(q, 0, '2026-11-10'),
  ])
  const normal = plan(bank, focus, m)
  assert.deepEqual(normal, plan(bank, focus, m))
  assert.ok(normal.questions.every((x) => x.hsk === 3))
  assert.ok(normal.counts[0] > 0)
  const urgent = plan(bank, { ...focus, date: '2026-12-18' }, m)
  assert.ok(urgent.urgent && urgent.counts[0] >= normal.counts[0])
  assert.ok(urgent.questions.reduce((n, x) => n + x.seconds, 0) <= 900)
  const ml = plan(bank, { ...focus, preset: 'ml' }, m).questions
  assert.ok(ml.length && ml.every((x) => x.subject === 'ml'))
  const custom = plan(
    bank,
    { ...focus, preset: 'custom', weights: { ml: 0, h3: 4 }, topics: [h[0].topic] },
    m,
  )
  assert.ok(
    custom.questions.length && custom.questions.every((x) => x.hsk === 3 && x.topic === h[0].topic),
  )
  assert.equal(new Set(custom.questions.map((x) => x.id)).size, custom.questions.length)
})
test('Readiness requires distinct recent evidence, responds to results and weights mock interviews', () => {
  for (const t of Object.keys(targets)) {
    assert.equal(readiness(t, bank, state()).score, null)
  }
  assert.equal(readiness('ai', bank, state(Array(50).fill(attempt()))).score, null)
  const rows = bank.filter((x) => x.subject === 'ai').slice(0, 100)
  const poor = readiness('ai', bank, state(rows.map((x) => attempt(x, 0))))
  const good = readiness('ai', bank, state(rows.map((x) => attempt(x))))
  assert.notEqual(poor.score, null)
  assert.ok(good.score > poor.score)
  assert.equal(
    readiness(
      'ai',
      bank,
      state(
        rows.map((x) => attempt(x)),
        '2027-02-01',
      ),
    ).score,
    null,
  )
  const scored = readiness(
    'ai',
    bank,
    state([
      ...rows.map((x) => attempt(x)),
      attempt(q, 0, day, { mode: 'interview', target: 'ai', session: 'mock' }),
    ]),
  )
  assert.ok(scored.score < good.score)
  assert.ok(good.groups.some((x) => x.name === 'Coding' && x.value === null))
  assert.equal(skill(bank.find((x) => x.hsk === 3 && x.type === 'arrange')), 'Writing')
})
test('Daily XP cap, difficult answers, review rewards, hints and earned streak protection', () => {
  const m = state()
  assert.ok(reward({ ...q, difficulty: 3 }, m) > reward(q, m))
  assert.ok(reward(q, m, true) < reward(q, m))
  assert.ok(reward(q, state([attempt(q, 0, '2026-12-14')])) > reward(q, m))
  const db = openStore(':memory:')
  const a = { id: q.id, correct: true, mode: 'practice', answer: ['x'], reward: 20 }
  db.record(a)
  db.record({ ...a, mode: 'lesson' })
  assert.equal(db.read().history[0].xp, 20)
  db.record({ ...a, id: 'other', session: 'a' })
  db.record({ ...a, id: 'final', session: 'a', correct: false, complete: true })
  assert.equal(db.read().history[0].xp, 45)
  db.batch({ mode: 'exam', items: [{ ...a, id: 'exam1', session: 'b' }] })
  assert.equal(db.read().history[0].xp, 85)
  db.close()
  const days = ['01', '02', '03', '04', '05', '07'].map((d) => '2026-12-' + d)
  assert.equal(streakWithShield(days, days.at(-1), true).streak, 6)
  assert.equal(streakWithShield(days, days.at(-1), false).streak, 1)
  assert.equal(streakWithShield(days, '2026-12-09', true).streak, 0)
})
test('Survival ends on third miss. Speed keeps scoring past the deck. Boss stops on victory.', () => {
  assert.equal(outcome('survival', 5, 7, 7).done, false)
  assert.equal(outcome('survival', 7, 10, 7).done, true)
  assert.equal(outcome('sprint', 9, 10, 5).done, false)
  assert.equal(outcome('boss', 5, 5, 7).won, true)
})
test('Phase 2 database is backed up before schema changes. Old and new state survive restart.', () => {
  mkdirSync('test-output', { recursive: true })
  const dir = mkdtempSync('test-output/migration-'),
    file = dir + '/learning.sqlite'
  const old = new DatabaseSync(file)
  old.exec(`CREATE TABLE attempts(id INTEGER PRIMARY KEY,question TEXT NOT NULL,response TEXT NOT NULL,correct INTEGER NOT NULL,xp INTEGER NOT NULL,mode TEXT NOT NULL,day TEXT NOT NULL,created INTEGER NOT NULL);
 CREATE TABLE settings(id INTEGER PRIMARY KEY,prefs TEXT NOT NULL);
 CREATE TABLE games(id INTEGER PRIMARY KEY,mode TEXT NOT NULL,score INTEGER NOT NULL,won INTEGER NOT NULL,created INTEGER NOT NULL);
 INSERT INTO settings VALUES(1,'{"name":"Test","theme":"light","motion":false}');
 INSERT INTO games VALUES(1,'boss',5,1,1);`)
  old
    .prepare('INSERT INTO attempts VALUES(1,?,?,?,?,?,?,?)')
    .run(q.id, '["x"]', 0, 0, 'lesson', '2026-11-01', 10)
  old.close()
  let db = openStore(file)
  const backup = readdirSync(dir).find((f) => f.includes('.pre-v3-'))
  const copy = new DatabaseSync(dir + '/' + backup, { readOnly: true })
  assert.equal(copy.prepare('SELECT question FROM attempts').get().question, q.id)
  assert.equal(
    copy.prepare("SELECT name FROM sqlite_master WHERE name='review_details'").get(),
    undefined,
  )
  copy.close()
  const saved = db.read()
  assert.equal(saved.games[0].wins, 1)
  assert.equal(saved.prefs.name, 'Test')
  assert.equal(model(saved, bank, day).due[0].id, q.id)
  db.bookmark({ id: q.id, active: true })
  db.record({
    id: q.id,
    mode: 'practice',
    correct: true,
    answer: ['yes'],
    elapsed: 6000,
    hint: true,
  })
  db.rate({ attempt: 2, rating: 'Hard' })
  db.close()
  db = openStore(file)
  const result = db.read()
  db.close()
  assert.equal(result.log.length, 2)
  assert.deepEqual(result.bookmarks, [q.id])
  assert.equal(result.log[1].rating, 'Hard')
  assert.equal(result.log[1].elapsed, 6000)
  assert.equal(result.log[1].hint, 1)
  assert.equal(readdirSync(dir).filter((f) => f.includes('pre-v3')).length, 1)
})
