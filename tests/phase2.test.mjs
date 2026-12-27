import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, globSync } from 'node:fs'
import { grade, outcome } from '../src/engine.ts'
import { openStore } from '../electron/store.cjs'
const bank = globSync('src/units/*/*.json').flatMap((f) => JSON.parse(readFileSync(f)).questions)
test('All six tracks and technical level quotas', () => {
  for (const [id, min] of Object.entries({
    py: 600,
    ml: 700,
    ai: 600,
    ds: 600,
    sec: 500,
    zh: 1000,
  })) {
    const qs = bank.filter((q) => q.subject === id)
    assert.ok(qs.length >= min)
    if (id !== 'zh')
      assert.deepEqual(
        [0, 1, 2, 3].map((k) => qs.filter((q) => q.difficulty === k).length),
        [0.2, 0.4, 0.3, 0.1].map((x) => Math.round(x * min)),
      )
  }
})
test('Scored assessments are atomic and focus changes preserve mastery', () => {
  const db = openStore(':memory:')
  const a = { answer: ['a'], id: bank[0].id, correct: true }
  db.batch({ items: [a, { ...a, id: bank[1].id, correct: false }], mode: 'interview' })
  assert.throws(() => db.batch({ items: [a, {}], mode: 'exam' }))
  const profile = db.read()
  const saved = db.save({
    ...profile.prefs,
    focus: { preset: 'h2', weights: {}, duration: 15, date: '', topics: [] },
  })
  assert.deepEqual(saved.questions, profile.questions)
  assert.equal(saved.history[0].total, 2)
  assert.equal(saved.history[0].xp, 10)
  db.close()
})
test('Rounding tolerance, sentence variants and small custom arcade pools', () => {
  const fraction = bank.find((q) => q.type === 'calc' && q.answer[0] === '0.6667')
  assert.ok(grade(fraction, ['0.666666']))
  assert.ok(!grade(fraction, ['0.66']))
  const order = bank.find((q) => q.accepted?.length)
  assert.ok(grade(order, Array.from(order.accepted[0])))
  assert.deepEqual(outcome('boss', 3, 3, 3), { won: true, done: true })
})
