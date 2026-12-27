import { useState } from 'react'
import { Bookmark, BookmarkCheck, RotateCcw } from 'lucide-react'
import { bank, catalog, levels, subjects, formats } from './bank'
import { type Question, type Round, type Stats, type Snapshot } from './engine'
import { type Learning, rank, ranks, isSelf, concept } from './learning'
import { Review, Voice } from './study'
export function Mark({
  q,
  m,
  update,
}: {
  q: Question
  m: Learning
  update: (s: Snapshot) => void
}) {
  const on = m.marked.has(q.id)
  const [error, set] = useState(false)
  return (
    <button
      className="mark"
      aria-pressed={on}
      aria-label={on ? 'Remove bookmark' : 'Bookmark'}
      onClick={async () => {
        try {
          update(await window.quest.bookmark({ id: q.id, active: !on }))
          set(false)
        } catch {
          set(true)
        }
      }}
    >
      {on ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}
      {error ? 'Retry' : on ? 'Saved' : 'Save'}
    </button>
  )
}
export function Details({ m, q }: { m: Learning; q: Question }) {
  const p = m.items.get(q.id),
    c = m.concepts.get(concept(q))
  return (
    <details className="history">
      <summary>Review history · {ranks[rank(p?.score ?? 0, !!p)]}</summary>
      {[p, c].map(
        (x, i) =>
          x && (
            <p key={i}>
              <b>{i ? 'Concept · ' + q.subtopic : 'Question'}</b> · {ranks[rank(x.score)]} ·{' '}
              {x.good} correct / {x.wrong} missed · {x.streak} consecutive · {x.hints} hints ·{' '}
              {x.timed ? Math.round(x.elapsed / x.timed / 1000) + 's average' : 'No timing'} · Last{' '}
              {x.last} · Next {x.due} · {x.rating || 'Unrated'}
            </p>
          ),
      )}
    </details>
  )
}
export function Notebook({
  stats,
  play,
  update,
}: {
  stats: Stats
  play: (r: Round) => void
  update: (s: Snapshot) => void
}) {
  const m = stats.memory
  const [status, filter] = useState('Active mistakes'),
    [subject, set] = useState(''),
    [topic, pick] = useState(''),
    [level, difficulty] = useState('')
  const [limit, expand] = useState(15)
  const all = catalog.filter((q) => m.items.has(q.id) || m.marked.has(q.id))
  const topics = [
    ...new Set(all.filter((q) => !subject || q.subject === subject).map((q) => q.topic!)),
  ]
  const pool = all
    .filter((q) => {
      const x = m.items.get(q.id)
      if (
        (subject && subject !== q.subject) ||
        (topic && topic !== q.topic) ||
        (level && +level !== q.difficulty)
      )
        return false
      switch (status) {
        case 'Bookmarks':
          return m.marked.has(q.id)
        case 'Due now':
          return x && x.due <= m.today
        case 'Mastered mistakes':
          return x?.wrong && x.score >= 85
        case 'All mistakes':
          return x?.wrong
        case 'All studied':
          return !!x
        default:
          return x?.wrong && x.score < 85
      }
    })
    .sort((a, b) => (m.items.get(a.id)?.due ?? '').localeCompare(m.items.get(b.id)?.due ?? ''))
  const start = (questions: Question[]) =>
    play({ mode: 'practice', title: 'Notebook review', questions })
  return (
    <section className="panel builder stack notebook">
      <h2>Mistake notebook</h2>
      <p>
        Review your full history across study plans. Mastered items leave the active list and stay
        in your history.
      </p>
      <div className="grid grid-cols-2 gap-4">
        <label>
          Review status
          <select value={status} onChange={(e) => filter(e.target.value)}>
            {[
              'Active mistakes',
              'Due now',
              'Bookmarks',
              'Mastered mistakes',
              'All mistakes',
              'All studied',
            ].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Subject
          <select
            value={subject}
            onChange={(e) => {
              set(e.target.value)
              pick('')
              difficulty('')
            }}
          >
            <option value="">All subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Topic
          <select value={topic} onChange={(e) => pick(e.target.value)}>
            <option value="">All topics</option>
            {topics.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          Difficulty
          <select value={level} onChange={(e) => difficulty(e.target.value)}>
            <option value="">All levels</option>
            {levels.map((x, i) =>
              subject === 'zh' && i === 3 ? null : (
                <option key={x} value={i}>
                  {subject === 'zh' ? 'HSK ' + (i + 1) : x}
                </option>
              ),
            )}
          </select>
        </label>
      </div>
      <div className="flex justify-between items-center">
        <p>{pool.length} items</p>
        <button
          className="primary"
          disabled={!pool.length}
          onClick={() => start(pool.slice(0, 10))}
        >
          Review set · {Math.min(pool.length, 10)}
        </button>
      </div>
      {!pool.length && <p>No matching items. Missed answers appear here automatically.</p>}
      {pool.slice(0, limit).map((q) => {
        const p = m.items.get(q.id),
          a = p?.miss ?? p?.latest
        const match = a?.variant === 'match'
        return (
          <article key={q.id} className="entry stack">
            <div className="flex items-center justify-between">
              <small>
                {q.topic} · {formats[q.type]}
              </small>
              <Mark {...{ q, m, update }} />
            </div>
            <h3>{match ? 'Match the reading and meaning of ' + q.simplified : q.prompt}</h3>
            {q.code && <pre>{q.code}</pre>}
            {q.type === 'listening' && <Voice q={q} />}
            <p>
              {q.subtopic} · {p?.wrong ?? 0} mistakes · {p ? 'Next ' + p.due : 'Unseen'}
            </p>
            {a && (
              <p>
                {p?.miss ? 'Last mistake' : 'Last answer'} ·{' '}
                {a.variant === 'match' ? 'Chinese Match · ' : ''}
                {JSON.parse(a.response).join(' · ') || 'Unanswered'} ·{' '}
                {(a.self ?? isSelf(q)) ? 'Self-assessed' : 'Auto-graded'}
              </p>
            )}
            <details>
              <summary>Solution & explanation</summary>
              <Review q={match ? { ...q, answer: [q.pinyin!, q.english!] } : q} />
              <p>{q.why}</p>
            </details>
            {p && <Details {...{ m, q }} />}
            <button className="secondary" onClick={() => start([q])}>
              <RotateCcw size={16} />
              Retry
            </button>
          </article>
        )
      })}
      {pool.length > limit && (
        <button className="secondary" onClick={() => expand(limit + 15)}>
          Show more
        </button>
      )}
    </section>
  )
}
