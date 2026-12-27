import { model, streakWithShield } from './learning.ts'
export interface Attempt {
  id: number
  question: string
  day: string
  created: number
  response: string
  correct: number
  xp: number
  mode: string
  elapsed: number | null
  hint: number
  self: number | null
  rating: string | null
  session: string | null
  target: string | null
  variant: string | null
}
interface Extra {
  complete?: boolean
  elapsed?: number
  hint?: boolean
  self?: boolean
  session?: string
  target?: string
  reward?: number
  variant?: string
}
export type Question = {
  example?: string[]
  paper?: number
  print?: Record<string, string>
  match?: string[][]
  subject?: string
  topic?: string
  subtopic?: string
  difficulty?: number
  hint?: string
  objective?: string
  seconds?: number
  hsk?: number
  pinyin?: string
  simplified?: string
  english?: string
  audio?: string
  section?: string
  validation?: string
  reference?: { title: string; url: string }
  points?: string[]
  alternative?: string
  mistake?: string
  rubric?: string[]
  tests?: string
  id: string
  type: string
  prompt: string
  code?: string
  options?: string[]
  accepted?: string[]
  answer: string[]
  why: string
}
export type Mode =
  'lesson' | 'practice' | 'sprint' | 'boss' | 'survival' | 'match' | 'builder' | 'detective'
export type Focus = {
  preset: string
  weights: Record<string, number>
  topics: string[]
  duration: number
  date: string
}
export interface Round {
  draft?: {
    answer?: string[]
    answers?: string[][]
    scores?: Record<number, number>
    index?: number
    section?: number
    phase?: 'run' | 'review'
    deadline?: number
    listens?: Record<string, number>
    elapsed?: number[]
    hint?: boolean
    session?: string
  }
  assessment?: 'test' | 'exam' | 'interview'
  target?: string
  summary?: string
  minutes?: number
  notes?: { title: string; concept: string; example: string; formula?: string }[]
  level?: number
  mode: Mode
  title: string
  questions: Question[]
}
export interface Prefs {
  name: string
  goal: number
  theme: 'dark' | 'light'
  motion: boolean
  sound?: boolean
  shield?: boolean
  mascot?: boolean
  autoIME?: boolean
  focus?: Focus
}
export type Day = { day: string; good: number; xp: number; total: number }
export interface Snapshot {
  log: Attempt[]
  bookmarks: string[]
  lastLesson?: string
  prefs: Prefs
  history: Day[]
  questions: { id: string; solved: number }[]
  games: { mode: Mode; played: number; wins: number; best: number }[]
}
declare global {
  interface Window {
    quest: {
      ime(on: boolean): Promise<boolean>
      backup(op: 'local' | 'export' | 'restore'): Promise<string>
      bookmark(a: { id: string; active: boolean }): Promise<Snapshot>
      rate(a: { attempt: number; rating: string }): Promise<Snapshot>
      batch: (value: {
        mode: string
        items: (Extra & { id: string; answer: string[]; correct: boolean })[]
      }) => Promise<Snapshot>
      read(): Promise<Snapshot>
      record(
        attempt: Extra & {
          id: string
          answer: string[]
          correct: boolean
          mode: Mode
          finish?: { score: number; won: boolean }
        },
      ): Promise<Snapshot>
      save(prefs: Prefs): Promise<Snapshot>
      timeout(score: number): Promise<Snapshot>
    }
  }
}
export function grade(q: Question, values: string[]) {
  if (q.type === 'calc')
    return !!values[0]?.trim() && Math.abs(Number(values[0]) - Number(q.answer[0])) < 0.000051
  if (q.type === 'arrange')
    return [q.answer.join(''), ...(q.accepted ?? [])].includes(values.join(''))
  if (q.type === 'flash') return values[0] === 'known'
  if (q.answer.length !== values.length) return false
  if (q.type === 'multi') return q.answer.every((item) => values.includes(item))
  if (q.type === 'blank') {
    const normalize = (s: string) =>
      q.id.startsWith('py-') || q.code ? s.trim() : s.trim().toLowerCase()
    return normalize(values[0]) === normalize(q.answer[0])
  }
  return q.answer.every((item, i) => values[i]?.trim() === item)
}
export function shuffled<T>(pool: T[]) {
  const result = [...pool]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
export function outcome(mode: Mode, correct: number, count: number, length: number) {
  if (mode === 'sprint') return { won: correct >= 5, done: false }
  if (mode === 'survival') return { won: correct >= 5, done: count - correct >= 3 }
  const won = mode === 'boss' ? correct >= Math.min(5, length) : count === correct
  const done = count === length || (mode === 'boss' && (won || count - correct >= 3))
  return { done, won }
}
export const keyOf = (d: Date) =>
  [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
export function statistics(data: Snapshot, date: Date, questions: Question[] = []) {
  const days = new Map(data.history.map((d) => [d.day, d]))
  const offset = (n: number) =>
    keyOf(new Date(date.getFullYear(), date.getMonth(), date.getDate() + n))
  const today = days.get(offset(0))?.xp ?? 0
  const protection = streakWithShield(
    data.history.map((d) => d.day),
    offset(0),
    data.prefs?.shield,
  )
  const streak = protection.streak
  const memory = model(data, questions, offset(0))
  const xp = data.history.reduce((s, d) => s + d.xp, 0)
  const attempts = data.history.reduce((s, d) => s + d.total, 0)
  const correct = data.history.reduce((s, d) => s + d.good, 0)
  const solved = new Set(data.questions.filter((q) => q.solved).map((q) => q.id))
  const week = Array.from('MTWTFSS', (label, index) => {
    const delta = index - ((date.getDay() + 6) % 7)
    const day = offset(delta)
    return { label, day, current: delta === 0, xp: days.get(day)?.xp ?? 0 }
  })
  return {
    memory,
    protection,
    xp,
    today,
    streak,
    attempts,
    correct,
    solved,
    week,
    level: 1 + Math.floor(xp / 200),
    percent: questions.length
      ? memory.percent
      : (qs: Question[]) =>
          qs.length
            ? Math.floor((1000 * qs.filter((q) => solved.has(q.id)).length) / qs.length) / 10
            : 0,
  }
}
export type Stats = ReturnType<typeof statistics>
