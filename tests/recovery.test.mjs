import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { openStore } from '../electron/store.cjs'
import { DatabaseSync } from 'node:sqlite'
test('Restore rejects bad files, protects existing progress and creates a pre-restore snapshot', () => {
  fs.mkdirSync('test-output', { recursive: true })
  const dir = fs.mkdtempSync('test-output/restore-') + '/'
  const file = dir + 'live.sqlite',
    db = openStore(file)
  const p = db.read().prefs
  db.save({ ...p, name: 'Offline', motion: false })
  const a = { mode: 'practice', id: 'py.v2.001.0', correct: true, answer: ['X'] }
  db.record(a)
  db.bookmark({ id: a.id, active: true })
  db.rate({ attempt: 1, rating: 'Hard' })
  const before = db.read()
  db.backup(dir + 'valid.sqlite')
  assert.throws(() => db.backup(dir + 'valid.sqlite'))
  db.record({ ...a, id: 'other' })
  fs.writeFileSync(dir + 'broken', 'bad file')
  assert.throws(() => db.restore(dir + 'broken', true))
  assert.throws(() => db.restore(file, true))
  const unrelated = new DatabaseSync(dir + 'empty.sqlite')
  unrelated.exec('CREATE TABLE test(a)')
  unrelated.close()
  assert.throws(() => db.restore(dir + 'empty.sqlite', true))
  const bad = dir + 'invalid.sqlite'
  db.backup(bad)
  const invalid = new DatabaseSync(bad)
  invalid.exec("UPDATE attempts SET response='broken'")
  invalid.close()
  assert.throws(() => db.restore(bad, true))
  assert.equal(db.restore(dir + 'valid.sqlite'), 1)
  assert.equal(db.read().log.length, 2)
  db.restore(dir + 'valid.sqlite', true)
  assert.deepEqual(db.read(), before)
  const copy = fs.readdirSync(dir).find((x) => x.includes('before-restore'))
  assert.equal(db.restore(dir + copy), 2)
  db.close()
})
test('Nine distinct HSK papers, weighted writing and display safeguards', () => {
  const papers = fs.globSync('src/papers/*.json').map((f) => JSON.parse(fs.readFileSync(f)))
  assert.equal(papers.length, 9)
  for (const p of papers) {
    const h = p[0].hsk
    assert.equal(p.length, [40, 60, 80][h - 1])
    for (const q of p) {
      if (h === 3) assert.equal(q.print, undefined)
      if (q.audio) assert.ok(fs.statSync('public/speech/' + q.audio + '.flac').size > 100)
    }
    if (h === 3)
      assert.equal(
        p
          .filter((q) => q.section === 'Writing')
          .reduce((a, q) => a + (q.type === 'arrange' ? 12 : 8), 0),
        100,
      )
  }
  assert.equal(new Set(papers.flat().map((q) => q.id)).size, 540)
})
