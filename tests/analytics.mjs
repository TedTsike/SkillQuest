import { globSync, readFileSync } from 'node:fs'
import { statistics } from '../src/engine.ts'
import { readiness } from '../src/readiness.ts'
const read = (f) => JSON.parse(readFileSync(f))
const pool = globSync('src/units/*/*.json').flatMap((f) => read(f).questions)
const catalog = pool.concat(globSync('src/papers/*.json').flatMap(read))
const log = Array.from({ length: 5000 }, (_, i) => ({
  id: i + 1,
  question: pool[i % pool.length].id,
  correct: i % 2,
  day: '2025-12-01',
  mode: 'practice',
  elapsed: 4200,
}))
const stats = () =>
  statistics(
    {
      history: [{ day: '2025-12-01', xp: 25000, total: 5000, good: 2500 }],
      questions: pool.map((q) => ({ id: q.id, solved: true })),
      log,
    },
    new Date(2025, 11, 2),
    catalog,
  )
const m = stats().memory
for (const [name, f] of [
  ['Statistics (includes memory)', stats],
  ['HSK 3 readiness', () => readiness('h3', pool, m)],
]) {
  for (let i = 0; i < 5; i++) f()
  const times = Array.from({ length: 31 }, () => {
    const start = performance.now()
    f()
    return performance.now() - start
  })
  console.log(name, times.sort((a, b) => a - b)[15].toFixed(2), 'ms')
}
