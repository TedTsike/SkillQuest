import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, mkdtempSync, mkdirSync } from 'node:fs'
import { openStore } from '../electron/store.cjs'
import { grade, outcome, statistics, shuffled } from '../src/engine.ts'
const files = readdirSync('src/content')
const questions = files.flatMap((f) =>
  JSON.parse(readFileSync('src/content/' + f)).lessons.flatMap((l) => l.questions),
)
test('Content and correct/incorrect grading for each question', () => {
  assert.equal(files.length, 5)
  assert.equal(questions.length, 60)
  assert.equal(new Set(questions.map((q) => q.id)).size, 60)
  assert.equal(new Set(questions.map((q) => q.type)).size, 7)
  for (const q of questions) {
    assert.ok(q.why && q.prompt && q.answer.length)
    if (q.options) {
      assert.ok(q.answer.every((a) => q.options.includes(a)))
      assert.equal(q.options.length, new Set(q.options).size)
    }
    assert.ok(grade(q, q.type === 'flash' ? ['known'] : q.answer), q.id)
    assert.ok(!grade(q, ['wrong']), q.id)
    if (q.type === 'multi')
      assert.ok(grade(q, [...q.answer].reverse()) && !grade(q, q.answer.slice(1)))
    if (q.type === 'arrange') assert.ok(!grade(q, [...q.answer].reverse()))
  }
  assert.deepEqual(new Set(shuffled(questions)), new Set(questions))
  assert.ok(
    !grade(
      questions.find((q) => q.id === 'py-1-3'),
      ['INT'],
    ),
  )
  assert.ok(
    grade(
      questions.find((q) => q.id === 'py-1-3'),
      [' int '],
    ),
  )
})
test('Boss and time trial win/loss conditions', () => {
  assert.deepEqual(outcome('boss', 4, 6, 7), { done: false, won: false })
  assert.deepEqual(outcome('boss', 4, 7, 7), { done: true, won: false })
  assert.deepEqual(outcome('boss', 5, 6, 7), { done: true, won: true })
  assert.deepEqual(outcome('sprint', 5, 9, 20), { done: false, won: true })
})
test('XP, mastery, streak rollover and local week boundaries', () => {
  const history = ['2026-12-30', '2026-12-31', '2027-01-01'].map((day) => ({
    day,
    xp: 100,
    good: 10,
    total: 10,
  }))
  const snapshot = { history, questions: [{ id: questions[0].id, solved: 1 }] }
  const stats = statistics(snapshot, new Date(2027, 0, 2))
  assert.equal(stats.streak, 3)
  assert.equal(stats.today, 0)
  assert.equal(stats.level, 2)
  assert.equal(stats.percent(questions.slice(0, 4)), 25)
  assert.equal(stats.week[0].day, '2026-12-28')
  assert.equal(statistics(snapshot, new Date(2027, 0, 3)).streak, 0)
})
test('Real SQLite settings, attempts, rollback and games survive restart', () => {
  mkdirSync('test-output', { recursive: true })
  const file = mkdtempSync('test-output/store-') + '/test.sqlite'
  let db = openStore(file)
  const prefs = { goal: 100, name: 'Test', theme: 'light', motion: false }
  db.save(prefs)
  const a = { id: 'py-1-1', answer: ['5'], correct: true, mode: 'lesson' }
  db.record(a)
  db.record({ ...a, answer: ['23'], correct: false })
  assert.throws(() => db.record({ ...a, finish: { score: 2, won: false } }))
  db.record({ ...a, mode: 'boss', finish: { score: 5, won: true } })
  db.timeout(3)
  db.close()
  db = openStore(file)
  const d = db.read()
  assert.deepEqual(d.prefs, prefs)
  assert.equal(d.questions.length, 1)
  assert.equal(d.questions[0].solved, 1)
  assert.equal(d.history[0].xp, 10) // Replaying this question today earns no extra XP.
  assert.equal(d.history[0].total, 3)
  assert.equal(d.games[0].wins, 1)
  assert.equal(d.games[1].best, 3)
  db.close()
})
