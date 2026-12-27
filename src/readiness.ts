import type { Attempt, Question } from './engine'
import { type Learning, key, skill, weight, isSelf, concept, addDays } from './learning.ts'
export const roles: Record<string, string> = {
  py: 'Python developer',
  ml: 'Machine learning engineer',
  ai: 'AI engineer',
  ds: 'Data scientist',
  sec: 'AI security & safety',
  research: 'AI researcher',
}
export const targets = { ...roles, h1: 'HSK 1', h2: 'HSK 2', h3: 'HSK 3' } as Record<string, string>
export const ratio = (n: number, total: number) =>
  total ? Math.round((n * 100) / total) + '%' : '—'
export const accuracy = (a: Attempt[]) =>
  ratio(
    a.reduce((n, x) => n + x.correct, 0),
    a.length,
  )
export function readiness(target: string, bank: Question[], m: Learning) {
  const zh = target.startsWith('h')
  const native = (q: Question) =>
    target === 'research' ? ['ml', 'ai'].includes(q.subject!) : key(q) === target
  const core = bank.filter(native)
  const hasMath = core.some((q) => skill(q) === 'Maths'),
    hasCode = core.some((q) => skill(q) === 'Coding')
  const pool = bank.filter(
    (q) =>
      native(q) ||
      (!zh &&
        ((!hasCode && q.subject === 'py' && skill(q) === 'Coding') ||
          (!hasMath && q.subject === 'ds' && skill(q) === 'Maths'))),
  )
  const ids = new Set(pool.map((q) => q.id))
  const cutoff = addDays(m.today, -29)
  const mock = m.log.filter(
    (a) =>
      ['exam', 'interview'].includes(a.mode) &&
      (a.target === target ||
        (!a.target && zh && a.question.startsWith('mock.' + target[1] + '.'))),
  )
  const mockIds = new Set(mock.map((a) => a.id))
  const recent = m.log.filter(
    (a) => a.day >= cutoff && (ids.has(a.question) || mockIds.has(a.id)) && m.byId.has(a.question),
  )
  const unique = [...new Map(recent.map((a) => [a.question, a])).values()]
  const main = core.filter((q) => m.items.has(q.id))
  const first = main.reduce((sum, q) => sum + m.items.get(q.id)!.first, 0)
  const breadth = new Set(main.map(concept)).size / new Set(core.map(concept)).size
  const coverage = main.length / core.length
  const dimensions = zh
    ? ['Vocabulary', 'Grammar', 'Reading', 'Listening', ...(target === 'h3' ? ['Writing'] : [])]
    : ['Theory', 'Coding', 'Maths', 'Problem-solving', 'System design', 'Communication']
  const groups = dimensions.map((name) => {
    const records = unique.filter((a) => skill(m.byId.get(a.question)!) === name)
    const self = records.filter((a) => a.self ?? isSelf(m.byId.get(a.question)!)).length
    const value =
      records.length < 3
        ? null
        : records.reduce(
            (n, a) => n + (a.hint ? 0.5 : 1) * a.correct * weight(m.byId.get(a.question)!),
            0,
          ) / records.reduce((n, a) => n + weight(m.byId.get(a.question)!), 0)
    const revision = pool
      .filter((q) => skill(q) === name)
      .sort((a, b) => (m.items.get(a.id)?.score ?? 10) - (m.items.get(b.id)?.score ?? 10))
      .slice(0, 5)
    return { name, value, self, n: records.length, revision }
  })
  const runs = new Map<string, Attempt[]>()
  for (const a of mock) {
    const id = a.session || a.day + ' (legacy)'
    if (!runs.has(id)) runs.set(id, [])
    runs.get(id)!.push(a)
  }
  const latest = [...runs.values()].at(-1) ?? []
  const current = latest.length && latest[0].day >= cutoff ? latest : []
  const known = groups.filter((g) => g.value !== null)
  const avg = known.reduce((n, g) => n + g.value!, 0) / Math.max(1, known.length)
  const mockScore = current.reduce((n, a) => n + a.correct, 0) / Math.max(1, current.length)
  const recentCore = new Set(
    recent
      .filter((a) => ids.has(a.question) && native(m.byId.get(a.question)!))
      .map((a) => a.question),
  )
  const score =
    recentCore.size < 12 || known.length < Math.ceil(groups.length * 0.6)
      ? null
      : Math.round(
          100 *
            ((current.length ? 0.4 : 0.6) * avg +
              (0.15 * first) / main.length +
              0.1 * breadth +
              0.05 * coverage +
              (0.1 * m.percent(core)) / 100 +
              (current.length ? 0.2 * mockScore : 0)),
        )
  return {
    groups,
    score,
    coverage,
    breadth,
    latest,
    runs: [...runs.values()],
    first,
    seen: main.length,
    upToDate: !!current.length,
    recent: recentCore.size,
  }
}
