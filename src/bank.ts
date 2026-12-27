import { eligible } from './learning'
export { eligible }
import type { Question, Focus, Round } from './engine'
import { shuffled } from './engine'
export const levels = ['Beginner', 'Intermediate', 'Advanced', 'Expert']
export const formats: Record<string, string> = {
  match: 'Chinese Match',
  choice: 'Multiple choice',
  multi: 'Multiple select',
  binary: 'True or false',
  blank: 'Fill in the blank',
  output: 'Code output',
  completion: 'Code completion',
  debug: 'Debugging',
  flash: 'Flashcards',
  arrange: 'Sentence arrangement',
  calc: 'Calculation',
  written: 'Short answer',
  interview: 'Interview',
  design: 'System design',
  compare: 'Concept comparison',
  coding: 'Coding lab',
  listening: 'Listening',
  reading: 'Reading',
  scenario: 'Scenario',
}
type Unit = { id: string; topic: string; notes: NonNullable<Round['notes']>; questions: Question[] }
const modules = import.meta.glob<Unit>('./units/*/*.json', { eager: true, import: 'default' })
export const papers = Object.values(
  import.meta.glob<Question[]>('./papers/*.json', { eager: true, import: 'default' }),
)
const specs = [
  ['py', 'Python', 'Python Fundamentals', '#54adff'],
  ['ml', 'Machine Learning', 'Machine Learning', '#ad83ff'],
  ['ai', 'Artificial Intelligence', 'Artificial Intelligence', '#33d5bb'],
  ['ds', 'Data Science', 'Data Science', '#ffab54'],
  ['sec', 'AI Security & Safety', 'AI Security & Safety', '#77c1f4'],
  ['zh', 'Mandarin Chinese', 'Mandarin Chinese', '#ff718d'],
]
export const subjects = specs.map(([id, name, title, color]) => {
  const units = Object.values(modules).filter((u) => u.questions[0].subject === id)
  return { id, name, title, color, lessons: units, questions: units.flatMap((u) => u.questions) }
})
export type Subject = (typeof subjects)[number]
export const lessons = subjects.flatMap((subject) =>
  subject.lessons.map((l, index) => ({ ...l, index, subject })),
)
export type Lesson = (typeof lessons)[number]
export const bank = subjects.flatMap((s) => s.questions)
export const getSubject = (q: Question) => subjects.find((s) => s.id === q.subject)!
export const tracks: Record<string, string> = {
  py: 'Python interviews',
  ml: 'Machine learning interviews',
  ai: 'AI engineer interviews',
  ds: 'Data scientist interviews',
  sec: 'AI security & safety',
  h1: 'HSK 1 preparation',
  h2: 'HSK 2 preparation',
  h3: 'HSK 3 preparation',
}
export const initialFocus: Focus = {
  preset: 'balanced',
  weights: Object.fromEntries(Object.keys(tracks).map((k) => [k, 1])),
  topics: [],
  duration: 30,
  date: '',
}
export const track = (q: Question) => (q.hsk ? 'h' + q.hsk : q.subject!)
export const closed = (q: Question) => !q.points && q.type !== 'flash'
export function draw(pool: Question[], n: number, f: Focus = initialFocus, solved?: Set<string>) {
  const groups = new Map<string, Question[]>()
  for (const q of shuffled(pool)) {
    const k = track(q)
    if (!groups.has(k)) groups.set(k, [])
    groups.get(k)!.push(q)
  }
  if (solved)
    for (const list of groups.values())
      list.sort((a, b) => Number(solved.has(b.id)) - Number(solved.has(a.id)))
  const result: Question[] = []
  while (result.length < n && groups.size) {
    const weight = (k: string) =>
      f.preset === 'custom'
        ? (f.weights[k] ?? 1)
        : k.startsWith('h') && f.preset === 'balanced'
          ? 1 / 3
          : 1
    let slot = Math.random() * [...groups.keys()].reduce((sum, k) => sum + weight(k), 0)
    for (const [k, list] of groups) {
      slot -= weight(k)
      if (slot <= 0) {
        result.push(list.pop()!)
        if (!list.length) groups.delete(k)
        break
      }
    }
  }
  return result
}

type Legacy = { id: string; lessons: { topic: string; questions: Question[] }[] }
const old = Object.values(
  import.meta.glob<Legacy>('./content/*.json', { eager: true, import: 'default' }),
)
export const catalog = [
  ...bank,
  ...papers.flat(),
  ...old.flatMap((s) =>
    s.lessons.flatMap((l) =>
      l.questions.map((q) => ({
        ...q,
        subject: s.id,
        topic: l.topic,
        subtopic: l.topic,
        difficulty: 0,
      })),
    ),
  ),
]
export const timedPool = (pool: Question[]) =>
  pool.filter((q) => closed(q) && !['arrange', 'calc'].includes(q.type))
export function challenge(f: Focus, minutes = 1, pool = bank): Round {
  const qs = timedPool(pool.filter((q) => eligible(q, f)))
  return { mode: 'sprint', title: 'Speed Round', minutes, questions: draw(qs, qs.length, f) }
}
export function matching(pool: Question[]) {
  const words = pool.filter(
    (q) => q.hsk && q.id.includes('.word') && q.simplified && q.pinyin && q.english,
  )
  return words
    .map((q) => {
      const options = [q]
      for (const other of shuffled(words)) {
        if (
          !options.some(
            (o) =>
              o.simplified === other.simplified ||
              o.pinyin === other.pinyin ||
              o.english === other.english,
          )
        )
          options.push(other)
        if (options.length >= 3) break
      }
      return {
        ...q,
        type: 'match',
        options: undefined,
        match: [shuffled(options.map((o) => o.pinyin!)), shuffled(options.map((o) => o.english!))],
        prompt: 'Match the reading and meaning of ' + q.simplified,
        answer: [q.pinyin!, q.english!],
      }
    })
    .filter((q) => q.match[0].length >= 2)
}
