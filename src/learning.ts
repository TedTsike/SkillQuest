import type { Attempt, Question, Focus, Snapshot } from './engine'

export const ranks = ['Not started', 'Learning', 'Developing', 'Proficient', 'Mastered']
export const rank = (n: number, seen = true) =>
  !seen ? 0 : n >= 85 ? 4 : n >= 65 ? 3 : n >= 40 ? 2 : 1
const dayMs = 86400000
export const addDays = (s: string, n: number) =>
  new Date(Date.parse(s) + n * dayMs).toISOString().slice(0, 10)
export const key = (q: Question) => (q.hsk ? 'h' + q.hsk : q.subject!)
export const concept = (q: Question) => key(q) + '/' + (q.subtopic ?? q.topic ?? q.id)
export function eligible(q: Question, f: Focus) {
  if (f.preset === 'balanced') return true
  if (f.preset !== 'custom') return f.preset === key(q)
  return f.weights[key(q)] > 0 && (!f.topics.length || f.topics.includes(q.topic!))
}
export const isSelf = (q: Question) => !!q.points || q.type === 'flash'
export function skill(q: Question) {
  if (q.hsk) {
    if (q.section === 'Writing' || (q.type === 'arrange' && q.hsk === 3)) return 'Writing'
    if (q.type === 'listening') return 'Listening'
    if (q.type === 'arrange' || q.topic?.includes('Grammar') || q.prompt.includes('___'))
      return 'Grammar'
    return q.type === 'reading' ? 'Reading' : 'Vocabulary'
  }
  if (['coding', 'output', 'completion'].includes(q.type) || (q.type === 'debug' && q.code))
    return 'Coding'
  if (q.type === 'calc') return 'Maths'
  if (q.type === 'design') return 'System design'
  if (q.type === 'interview') return 'Communication'
  if (['multi', 'debug', 'scenario', 'written', 'binary'].includes(q.type)) return 'Problem-solving'
  return 'Theory'
}
const empty = () => ({
  attempts: 0,
  good: 0,
  wrong: 0,
  hints: 0,
  elapsed: 0,
  timed: 0,
  streak: 0,
  interval: 0,
  last: '',
  due: '',
  rating: '',
  reviews: 0,
  retained: 0,
  recent: [] as number[],
  score: 0,
  first: 0,
  latest: undefined as Attempt | undefined,
  miss: undefined as Attempt | undefined,
  mastered: false,
})
export type RecordState = ReturnType<typeof empty>
function tally(p: RecordState, a: Attempt) {
  if (!p.attempts) p.first = a.correct
  p.attempts++
  p.good += a.correct
  p.wrong += 1 - a.correct
  p.hints += a.hint || 0
  p.timed += Number(a.elapsed != null)
  p.elapsed += a.elapsed || 0
  p.latest = a
  p.streak = a.correct ? p.streak + 1 : 0
  if (!a.correct) p.miss = a
  p.rating = a.rating || ''
  p.last = a.day
}
function reviewAttempt(p: RecordState, a: Attempt) {
  const due = !!p.due && p.due <= a.day
  const clean = a.correct && !a.hint && a.rating !== 'Again'
  if (due) p.reviews++
  const newDay = p.last !== a.day
  // Only the first retrieval of a day contributes positive evidence. A lapse still resets it.
  if (newDay) p.recent.push(clean ? 1 : a.correct ? 0.5 : 0)
  else if (!clean) p.recent[p.recent.length - 1] = Math.min(p.recent.at(-1)!, a.correct ? 0.5 : 0)
  if (p.recent.length > 5) p.recent.shift()
  if (!clean) {
    p.interval = 1
    p.retained = 0
    p.due = addDays(a.day, 1)
  } else if (newDay && (!p.last || due)) {
    // A recognition game cannot establish spaced recall of the underlying flashcard.
    if (due && a.variant !== 'match') p.retained++
    const base = !p.last ? 1 : p.interval <= 1 ? 3 : Math.round(p.interval * 2.3)
    p.interval = Math.min(
      180,
      a.rating === 'Hard'
        ? Math.max(1, Math.ceil(base / 2))
        : a.rating === 'Easy'
          ? Math.ceil(base * 1.6)
          : base,
    )
    p.due = addDays(a.day, p.interval)
  }
  tally(p, a)
  const accuracy = p.recent.reduce((n, v) => n + v, 0) / p.recent.length
  p.score = Math.round(accuracy * 35 + Math.min(p.retained, 3) * 20 + 5 * p.first)
  p.mastered ||= p.score >= 85
  return due
}
export const weight = (q: Question) =>
  (1 + (q.difficulty ?? 0) * 0.2) * (['choice', 'binary', 'multi'].includes(q.type) ? 0.8 : 1)
export function model(data: Snapshot, questions: Question[], today: string) {
  const byId = new Map(questions.map((q) => [q.id, q]))
  const items = new Map<string, RecordState>(),
    concepts = new Map<string, RecordState>()
  const marked = new Set(data.bookmarks ?? [])
  const log = data.log ?? []
  let completed = 0
  const counts = new Map<string, number>()
  for (const a of log) {
    const q = byId.get(a.question)
    if (!q) continue
    const p = items.get(q.id) ?? empty()
    const due = reviewAttempt(p, a)
    if (due && a.day === today) completed++
    items.set(q.id, p)
    const k = concept(q),
      c = concepts.get(k) ?? empty()
    tally(c, a)
    if (due) c.reviews++
    concepts.set(k, c)
  }
  for (const q of questions) {
    const k = concept(q),
      c = concepts.get(k),
      p = items.get(q.id)
    if (!c) continue
    c.score += (p?.score ?? 0) * weight(q)
    counts.set(k, (counts.get(k) ?? 0) + weight(q))
    if (p && (!c.due || p.due < c.due)) c.due = p.due
  }
  for (const [k, c] of concepts) c.score = Math.round(c.score / counts.get(k)!)
  const percent = (qs: Question[]) => {
    let sum = 0,
      total = 0
    for (const q of qs) {
      sum += (items.get(q.id)?.score ?? 0) * weight(q)
      total += weight(q)
    }
    return total ? Math.round((10 * sum) / total) / 10 : 0
  }
  return {
    items,
    concepts,
    marked,
    log,
    byId,
    percent,
    today,
    completed,
    due: questions
      .filter((q) => (items.get(q.id)?.due ?? '9999') <= today)
      .sort((a, b) => items.get(a.id)!.due.localeCompare(items.get(b.id)!.due)),
  }
}
export type Learning = ReturnType<typeof model>
export function reward(q: Question, m: Learning, hint = false) {
  const p = m.items.get(q.id),
    c = m.concepts.get(concept(q))
  if (p?.last === m.today && p.latest?.correct) return 0
  const review = !!p && p.due <= m.today
  if (p && p.score >= 85 && !review) return 0
  let mastery = 0
  if (review && !hint && q.type !== 'match' && !p.mastered) {
    const next = { ...p, recent: [...p.recent] }
    reviewAttempt(next, {
      ...p.latest!,
      day: m.today,
      correct: 1,
      hint: 0,
      rating: null,
      variant: null,
    })
    if (next.mastered) mastery = 10
  }
  const bonus =
    (review ? 5 : 0) +
    (p?.miss && !p.latest?.correct ? 5 : 0) +
    (c && c.wrong > c.good ? 3 : 0) +
    mastery
  return (hint ? 5 : 10) + (q.difficulty ?? 0) * 3 + bonus
}
export function streakWithShield(days: string[], today: string, enabled = false) {
  let streak = 0,
    saved = 0,
    run = 0,
    last = '',
    used = 0
  for (const day of days) {
    if (day > today) continue
    const gap = last ? (Date.parse(day) - Date.parse(last)) / dayMs : 0
    if (gap > 1) {
      run = 0
      if (enabled && gap === 2 && saved) {
        saved = 0
        used++
      } else streak = 0
    }
    run++
    streak++
    last = day
    if (run % 5 === 0) saved = 1
  }
  if (last && last < addDays(today, -1)) {
    if (enabled && saved && last === addDays(today, -2)) {
      saved = 0
      used++
    } else streak = 0
  }
  return { streak, saved, used }
}
// Stable order for the same date and evidence, with weighted rotation between tracks.
function hash(s: string) {
  let h = 17
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return h >>> 0
}
export function plan(bank: Question[], f: Focus, m: Learning) {
  const pool = bank.filter((q) => eligible(q, f))
  const urgent = !!f.date && f.date >= m.today && f.date <= addDays(m.today, 14)
  const target = urgent ? [0.4, 0.3, 0.1, 0.2] : [0.3, 0.25, 0.3, 0.15]
  const spent = [0, 0, 0, 0],
    counts = [0, 0, 0, 0],
    questions: Question[] = []
  const used = new Set<string>(),
    times = new Map<string, number>()
  const entries = pool
    .map((q) => {
      const p = m.items.get(q.id),
        c = m.concepts.get(concept(q))
      const weak =
        (c && (c.good / c.attempts < 0.8 || c.score < 40)) || (p && p.latest && !p.latest.correct)
      const due = p && p.due <= m.today
      const applied = [
        'design',
        'coding',
        'calc',
        'scenario',
        'arrange',
        'listening',
        'reading',
        'interview',
      ].includes(q.type)
      const lanes = due
        ? [0]
        : p?.last === m.today
          ? [4]
          : [...(weak ? [1] : []), ...(!p ? [2] : []), ...(applied ? [3] : []), 4]
      const priority = due
        ? Date.parse(p.due) / dayMs + (p!.latest?.correct ? 0 : -2)
        : (p?.latest && !p.latest.correct ? -150 : 0) + (c?.score ?? 0)
      return { q, lanes, priority, seed: hash(m.today + q.id) }
    })
    .sort((a, b) => a.priority - b.priority || a.seed - b.seed)
  const buckets = Array.from({ length: 5 }, (_, i) => {
    const groups = new Map<string, Question[]>()
    for (const { q, lanes } of entries)
      if (lanes.includes(i)) {
        const k = key(q)
        if (!groups.has(k)) groups.set(k, [])
        groups.get(k)!.push(q)
      }
    return groups
  })
  const duration = f.duration * 60
  let left = duration
  while (left > 0) {
    const order = [0, 1, 2, 3].sort(
      (a, b) => target[b] * duration - spent[b] - (target[a] * duration - spent[a]),
    )
    let chosen = false
    const rate = (k: string) =>
      (times.get(k) ?? 0) /
      (f.preset === 'custom'
        ? f.weights[k]
        : f.preset === 'balanced' && k.startsWith('h')
          ? 1 / 3
          : 1)
    for (const i of [...order, 4]) {
      const groups = buckets[i]
      for (const k of [...groups.keys()].sort((a, b) => rate(a) - rate(b))) {
        const queue = groups.get(k)!
        while (queue.length && (used.has(queue[0].id) || (queue[0].seconds ?? 60) > left))
          queue.shift()
        if (!queue.length) {
          groups.delete(k)
          continue
        }
        const q = queue.shift()!,
          time = q.seconds ?? 60
        questions.push(q)
        used.add(q.id)
        times.set(k, (times.get(k) ?? 0) + time)
        left -= time
        const lane = i === 4 ? 1 : i
        spent[lane] += time
        counts[lane]++
        chosen = true
        break
      }
      if (chosen) break
    }
    if (!chosen) break
  }
  return { questions, counts, urgent, minutes: Math.ceil((duration - left) / 60) }
}
