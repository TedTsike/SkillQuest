import { roles } from './readiness'
import { Notebook } from './notebook'
import type { Snapshot } from './engine'
import { useEffect, useState, useRef } from 'react'
import {
  Volume2,
  Lightbulb,
  ArrowRight,
  SlidersHorizontal,
  BookOpenCheck,
  Clock3,
} from 'lucide-react'
import {
  bank,
  subjects,
  eligible,
  initialFocus,
  tracks,
  draw,
  track,
  lessons,
  levels,
  formats,
  papers,
} from './bank'
import { type Focus, type Question, type Round, type Stats, shuffled } from './engine'

export function Voice({ q, used = 0, count }: { q: Question; used?: number; count?: () => void }) {
  const [status, set] = useState('Play Mandarin')
  const ref = useRef<HTMLAudioElement>(null)
  useEffect(() => {
    set('Play Mandarin')
  }, [q.id])
  if (!q.audio) return null
  return (
    <>
      <audio
        ref={ref}
        key={q.id}
        src={'./speech/' + q.audio + '.flac'}
        preload="none"
        onEnded={() => set('Replay')}
        onError={() => set('Mandarin audio unavailable')}
      />
      <button
        type="button"
        className="secondary sound"
        disabled={status === 'Playing…' || used >= 2}
        onClick={async () => {
          try {
            const a = ref.current!
            a.currentTime = 0
            document.querySelectorAll('audio').forEach((x) => {
              if (x !== a) x.pause()
            })
            await a.play()
            count?.()
            set('Playing…')
          } catch {
            set('Mandarin audio unavailable')
          }
        }}
      >
        <Volume2 size={18} />
        {used >= 2 && status !== 'Playing…' ? 'Two plays used' : status}
      </button>
    </>
  )
}
export function Guide({ q, onHint }: { q: Question; onHint?: () => void }) {
  return (
    <div className="guide">
      {q.type === 'calc' && <p>Enter a number. Round non-integers to four decimal places.</p>}
      {q.type === 'listening' && <Voice q={q} />}
      <details
        onToggle={(e) => {
          if (e.currentTarget.open) onHint?.()
        }}
      >
        <summary>
          <Lightbulb size={15} />
          Hint
        </summary>
        <p>{q.hint}</p>
      </details>
    </div>
  )
}
export function Review({ q, full = true }: { q: Question; full?: boolean }) {
  return (
    <div className="review">
      {full && (
        <>
          <h4>Reference answer</h4>
          <pre>{q.answer.join(q.type === 'arrange' ? '' : ' · ')}</pre>
        </>
      )}
      {q.accepted?.length && <p>Also accepted · {q.accepted.join(' · ')}</p>}
      {q.points && (
        <>
          <h4>Essential points</h4>
          <ul>
            {q.points.map((point, i) => (
              <li key={i}>{point}</li>
            ))}
          </ul>
          <h4>Another valid approach</h4>
          <p>{q.alternative}</p>
          <h4>Common mistake</h4>
          <p>{q.mistake}</p>
        </>
      )}
      {q.hsk && q.type !== 'listening' && <Voice q={q} />}
      {q.reference && (
        <details>
          <summary>Further reading · {q.reference.title}</summary>
          <div className="source">{q.reference.url}</div>
        </details>
      )}
      <small>{q.validation}</small>
    </div>
  )
}
export function FocusPanel({ value, apply }: { value: Focus; apply: (f: Focus) => void }) {
  const [f, set] = useState(value)
  const count = bank.filter((q) => eligible(q, f)).length
  return (
    <div className="stack">
      <label>
        Learning focus
        <select value={f.preset} onChange={(e) => set({ ...f, preset: e.target.value })}>
          <option value="balanced">Balanced learning</option>
          {Object.entries(tracks).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
          <option value="custom">Custom selection</option>
        </select>
      </label>
      {f.preset === 'custom' && (
        <>
          <p>
            Weights are relative. Set a track to zero to exclude it. With no topics ticked, all
            topics in active tracks are included.
          </p>
          <div className="weight-grid">
            {Object.keys(tracks).map((k) => (
              <label key={k}>
                {subjects.find((s) => s.id === k)?.name ?? 'HSK ' + k[1]}
                <select
                  value={f.weights[k]}
                  onChange={(e) => set({ ...f, weights: { ...f.weights, [k]: +e.target.value } })}
                >
                  {Array.from({ length: 11 }, (_, i) => (
                    <option key={i} value={i}>
                      {i || 'Off'}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <details>
            <summary>Choose topics · {f.topics.length || 'All'}</summary>
            <button className="link" onClick={() => set({ ...f, topics: [] })}>
              Clear topic filter
            </button>
            <div className="checks">
              {lessons
                .filter((l) => f.weights[track(l.questions[0])] > 0)
                .map((l) => (
                  <label key={l.id}>
                    <input
                      type="checkbox"
                      checked={f.topics.includes(l.topic)}
                      onChange={(e) =>
                        set({
                          ...f,
                          topics: e.target.checked
                            ? [...f.topics, l.topic]
                            : f.topics.filter((x) => x !== l.topic),
                        })
                      }
                    />
                    {l.subject.name} · {l.topic}
                  </label>
                ))}
            </div>
          </details>
        </>
      )}
      <div className="grid grid-cols-2 gap-4">
        <label>
          Study each day
          <select value={f.duration} onChange={(e) => set({ ...f, duration: +e.target.value })}>
            {[15, 30, 45, 60].map((n) => (
              <option key={n} value={n}>
                {n} minutes
              </option>
            ))}
          </select>
        </label>
        <label>
          Target date (optional)
          <input type="date" value={f.date} onChange={(e) => set({ ...f, date: e.target.value })} />
        </label>
      </div>
      <p>
        {count.toLocaleString()} available questions · Progress is preserved across focus changes.
      </p>
      <button disabled={!count} className="primary" onClick={() => apply(f)}>
        Save focus
      </button>
    </div>
  )
}

function interview(role: string, minutes: number): Round {
  const pool = shuffled(
    bank.filter(
      (q) => q.subject === role || (role === 'research' && ['ml', 'ai'].includes(q.subject!)),
    ),
  )
  const steps = ['interview', 'coding', 'calc', 'scenario', 'design', 'compare', 'debug', 'written']
  const chosen: Question[] = []
  for (let i = 0; i < minutes / 3; i++) {
    const format = steps[i % steps.length]
    const next =
      pool.find((q) => q.type === format && !chosen.some((x) => x.subtopic === q.subtopic)) ??
      pool.find((q) => q.type === format && !chosen.includes(q)) ??
      shuffled(bank).find(
        (q) =>
          q.type === format &&
          !chosen.includes(q) &&
          (['calc', 'coding'].includes(format)
            ? q.subject === (format === 'coding' ? 'py' : 'ds')
            : false),
      )
    if (next) chosen.push(next)
  }
  return {
    title: roles[role] + ' interview',
    assessment: 'interview',
    target: role,
    mode: 'practice',
    minutes,
    questions: chosen,
  }
}
export const examTimes = [
  [18, 17],
  [28, 22],
  [40, 30, 15],
]
export function Practice({
  update,
  play,
  stats,
  focus,
  onFocus,
}: {
  play: (r: Round) => void
  update: (s: Snapshot) => void
  stats: Stats
  focus: Focus
  onFocus: () => void
}) {
  const [view, show] = useState('Practice')
  const [subject, choose] = useState('')
  const [level, setLevel] = useState('')
  const [topic, select] = useState('')
  const [format, setFormat] = useState('')
  const [fresh, toggle] = useState(false)
  const [role, job] = useState(roles[focus.preset] ? focus.preset : 'ml')
  const [minutes, time] = useState(30)
  const [form, setForm] = useState(1)
  const [exam, pick] = useState(focus.preset.startsWith('h') ? Number(focus.preset[1]) : 1)
  const pool = bank.filter(
    (q) =>
      eligible(q, focus) &&
      (!subject || subject === q.subject) &&
      (!topic || q.topic === topic) &&
      (!level || q.difficulty === Number(level)) &&
      (!format || q.type === format) &&
      (!fresh || (stats.memory.items.get(q.id)?.score ?? 0) < 85),
  )
  const choices = lessons.filter(
    (l) => eligible(l.questions[0], focus) && (!subject || l.subject.id === subject),
  )
  const mandarin = choices.every((l) => l.subject.id === 'zh')
  const due = stats.memory.due.filter((q) => pool.includes(q))
  const test = view === 'Test'
  const paper = papers.find((p) => p[0].hsk === exam && p[0].paper === form)!
  return (
    <div className="prep">
      <div className="filters">
        {['Practice', 'Test', 'Mock interview', 'HSK exam', 'Notebook'].map((x) => (
          <button aria-pressed={x === view} key={x} onClick={() => show(x)}>
            {x}
          </button>
        ))}
      </div>
      {view === 'Notebook' ? (
        <Notebook {...{ stats, play, update }} />
      ) : (
        <section className="panel builder stack">
          {view === 'Mock interview' ? (
            <>
              <span className="tile">
                <Clock3 />
              </span>
              <h2>Interview rehearsal</h2>
              <p>
                Explain your decisions in writing. Compare with model answers after submission.
                Coding and maths draw on shared foundations across roles.
              </p>
              <label>
                Interview role
                <select value={role} onChange={(e) => job(e.target.value)}>
                  {Object.entries(roles).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Duration
                <select value={minutes} onChange={(e) => time(+e.target.value)}>
                  {[15, 30, 60].map((n) => (
                    <option key={n} value={n}>
                      {n} minutes · {n / 3} questions
                    </option>
                  ))}
                </select>
              </label>
              <button className="primary" onClick={() => play(interview(role, minutes))}>
                Start interview <ArrowRight size={18} />
              </button>
            </>
          ) : view === 'HSK exam' ? (
            <>
              <span className="tile">
                <BookOpenCheck />
              </span>
              <h2>HSK 2.0 · Six-level curriculum</h2>
              <p>
                Original practice papers. These are unofficial simulations with locally recorded
                Mandarin and picture symbols. No hints or feedback until submission.
              </p>
              <div className="filters">
                {[1, 2, 3].map((h) => (
                  <button key={h} aria-pressed={exam === h} onClick={() => pick(h)}>
                    HSK {h}
                  </button>
                ))}
              </div>
              <label>
                Unofficial mock paper
                <select value={form} onChange={(e) => setForm(+e.target.value)}>
                  {[1, 2, 3].map((n) => (
                    <option key={n} value={n}>
                      Paper {n}
                    </option>
                  ))}
                </select>
              </label>
              {examTimes[exam - 1].map((n, i) => {
                const section = ['Listening', 'Reading', 'Writing'][i]
                return (
                  <div className="flex justify-between" key={section}>
                    <b>{section}</b>
                    <p>
                      {paper.filter((q) => q.section === section).length} questions · {n} min
                    </p>
                  </div>
                )
              })}
              <p>
                Listening includes answer transfer time. Skip the five-minute registration period.
                Each section is worth 100 points. Target {exam === 3 ? '180 / 300' : '120 / 200'}{' '}
                using estimated scores. Two plays per item. Printed pinyin at levels 1–2. HSK 3
                writing awards 12 points per ordered sentence and 8 per character.
              </p>
              <button
                className="primary"
                onClick={() =>
                  play({
                    title: 'HSK ' + exam + ' · Mock ' + form,
                    mode: 'practice',
                    assessment: 'exam',
                    target: 'h' + exam,
                    level: exam,
                    questions: paper,
                  })
                }
              >
                Start mock exam <ArrowRight size={18} />
              </button>
              <details>
                <summary>Untimed exam practice</summary>
                <p>
                  Practise one section of the selected paper with explanations and unlimited audio.
                  This exposes mock items and does not count as a mock attempt.
                </p>
                <div className="filters">
                  {['Listening', 'Reading', 'Writing'].slice(0, exam === 3 ? 3 : 2).map((name) => (
                    <button
                      key={name}
                      onClick={() =>
                        play({
                          mode: 'practice',
                          title: 'Exam practice · ' + name,
                          questions: paper.filter((q) => q.section === name),
                        })
                      }
                    >
                      {name}
                    </button>
                  ))}
                </div>
              </details>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <h2>{test ? 'Test yourself' : 'Build a practice set'}</h2>
                <button className="secondary" onClick={onFocus}>
                  <SlidersHorizontal size={16} />
                  Focus
                </button>
              </div>
              <p>
                {tracks[focus.preset] ??
                  (focus.preset === 'custom' ? 'Custom focus' : 'Balanced learning')}{' '}
                ·{' '}
                {test
                  ? 'Answers stay hidden until submission.'
                  : 'Get hints and explanations after each response.'}
              </p>
              <div className="grid grid-cols-2 gap-5">
                <label>
                  Subject
                  <select
                    value={subject}
                    onChange={(e) => {
                      choose(e.target.value)
                      select('')
                      setLevel('')
                      setFormat('')
                    }}
                  >
                    <option value="">All selected subjects</option>
                    {subjects
                      .filter((s) => s.questions.some((q) => eligible(q, focus)))
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                  </select>
                </label>
                <label>
                  Difficulty
                  <select value={level} onChange={(e) => setLevel(e.target.value)}>
                    <option value="">All levels</option>
                    {(mandarin ? levels.slice(0, 3) : levels).map((x, i) => (
                      <option value={i} key={x}>
                        {mandarin ? 'HSK ' + (i + 1) : x}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label>
                Topic
                <select value={topic} onChange={(e) => select(e.target.value)}>
                  <option value="">All topics</option>
                  {choices.map((l) => (
                    <option key={l.id}>{l.topic}</option>
                  ))}
                </select>
              </label>
              <label>
                Question format
                <select value={format} onChange={(e) => setFormat(e.target.value)}>
                  <option value="">All formats</option>
                  {Object.entries(formats)
                    .filter(
                      ([id]) =>
                        bank.some(
                          (q) =>
                            eligible(q, focus) &&
                            q.type === id &&
                            (!subject || q.subject === subject),
                        ) || format === id,
                    )
                    .map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                </select>
              </label>
              <label className="flex gap-3 items-center">
                <input type="checkbox" checked={fresh} onChange={(e) => toggle(e.target.checked)} />
                Only questions I haven’t mastered
              </label>
              <p>
                {pool.length
                  ? Math.min(pool.length, 10) + ' per set · ' + pool.length + ' available'
                  : 'No matches. Change the topic, level or format.'}
              </p>
              {!test && !!due.length && (
                <button
                  className="secondary"
                  onClick={() =>
                    play({
                      mode: 'practice',
                      title: 'Scheduled review',
                      questions: due.slice(0, 15),
                    })
                  }
                >
                  Review due · {due.length}
                </button>
              )}
              <button
                className="primary"
                disabled={!pool.length}
                onClick={() =>
                  play({
                    mode: 'practice',
                    assessment: test ? 'test' : undefined,
                    title: test ? 'Knowledge test' : 'Custom practice',
                    questions: draw(pool, 10, focus),
                  })
                }
              >
                Start {test ? 'test' : 'practice'} <ArrowRight size={17} />
              </button>
            </>
          )}
        </section>
      )}
    </div>
  )
}
