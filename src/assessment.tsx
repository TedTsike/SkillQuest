import { Hanzi, needsHanzi } from './mandarin'
import { shortcuts, saveDraft, clearDraft } from './resume'
import { isSelf, reward } from './learning'
import { Mark } from './notebook'
import type { Stats, Prefs } from './engine'
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ArrowLeft, X, Clock3, Check, Flag } from 'lucide-react'
import { grade, type Question, type Round, type Snapshot } from './engine'
import { bank, formats, getSubject } from './bank'
import { Review, Voice, examTimes } from './study'

type Props = {
  stats: Stats
  prefs: Prefs
  round: Round
  update: (v: Snapshot) => void
  play: (r: Round) => void
  close: () => void
}
const manual = (q: Question) => q.points || q.type === 'flash'
function Input({
  q,
  value,
  set,
  auto,
}: {
  q: Question
  value: string[]
  set: (v: string[]) => void
  auto?: boolean
}) {
  if (needsHanzi(q)) return <Hanzi value={value[0] ?? ''} set={(v) => set([v])} auto={auto} />
  if (manual(q))
    return (
      <label>
        {q.type === 'coding' ? 'Write a solution for manual review' : 'Your response'}
        <textarea value={value[0] ?? ''} onChange={(e) => set([e.target.value])} />
      </label>
    )
  if (!q.options)
    return (
      <label>
        {q.type === 'calc' ? 'Numeric answer · round to four decimals' : 'Your answer'}
        <input value={value[0] ?? ''} onChange={(e) => set([e.target.value])} />
      </label>
    )
  const order = q.type === 'arrange'
  return (
    <>
      {order && (
        <div className="tokens">
          {!value.length && <p>Select the tiles in order.</p>}
          {value.map((x) => (
            <button key={x} onClick={() => set(value.filter((t) => t !== x))}>
              <span className="option-copy">
                {q.print?.[x] && <small>{q.print[x]}</small>}
                {x}
              </span>
            </button>
          ))}
        </div>
      )}
      {q.type === 'multi' && <p>Select all that apply.</p>}
      <div className={order ? 'tokens bank' : 'options'}>
        {q.options.map((x, i) => (
          <button
            key={i}
            disabled={order && value.includes(x)}
            className={/\p{Extended_Pictographic}/u.test(x) ? 'picture' : ''}
            aria-pressed={value.includes(x)}
            onClick={() =>
              set(
                order || q.type === 'multi'
                  ? value.includes(x)
                    ? value.filter((t) => t !== x)
                    : [...value, x]
                  : [x],
              )
            }
          >
            {!order && (
              <span>{value.includes(x) ? <Check size={16} /> : String.fromCharCode(i + 65)}</span>
            )}
            <span className="option-copy">
              {q.print?.[x] && <small>{q.print[x]}</small>}
              {x}
            </span>
          </button>
        ))}
      </div>
    </>
  )
}
export function Assessment({ round: r, update, play, close, stats, prefs }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const d = r.draft
  const [listens, listen] = useState<Record<string, number>>(d?.listens ?? {})
  const [index, jump] = useState(d?.index ?? 0)
  const [section, part] = useState(d?.section ?? 0)
  const [phase, stage] = useState<'run' | 'review' | 'results'>(d?.phase ?? 'run')
  const [quit, ask] = useState(false)
  const [confirm, check] = useState(false)
  const [busy, save] = useState(false)
  const [error, report] = useState('')
  const [answers, set] = useState<string[][]>(() => d?.answers ?? r.questions.map(() => []))
  const [scores, rate] = useState<Record<number, number>>(d?.scores ?? {})
  const session = useRef(d?.session ?? crypto.randomUUID())
  const elapsed = useRef(d?.elapsed ?? r.questions.map(() => 0))
  const [xp, earned] = useState(0)
  useEffect(() => {
    if (phase !== 'run') return
    let since = performance.now()
    function count() {
      if (since) elapsed.current[index] += performance.now() - since
      since = document.hidden ? 0 : performance.now()
    }
    document.addEventListener('visibilitychange', count)
    return () => {
      count()
      document.removeEventListener('visibilitychange', count)
    }
  }, [phase, index])
  const exam = r.assessment === 'exam'
  const times = exam ? examTimes[r.level! - 1] : [r.minutes ?? 0]
  const [deadline, start] = useState(() => d?.deadline ?? Date.now() + times[0] * 60000)
  const [seconds, tick] = useState(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)))
  const group = (q: Question) => q.section ?? q.topic!
  const inSection = (q: Question) =>
    !exam || q.section === ['Listening', 'Reading', 'Writing'][section]
  const entries = r.questions.map((q, i) => ({
    q,
    i,
    filled: !!answers[i][0]?.trim(),
    correct: !!answers[i][0]?.trim() && (manual(q) ? scores[i] === 2 : grade(q, answers[i])),
  }))
  const visible = entries.filter(({ q }) => inSection(q))
  const open = entries.filter((x) => x.filled && manual(x.q))
  const last = section === times.length - 1
  const q = r.questions[index]
  const done = entries.filter((x) => x.correct).length
  const topics = Array.from(new Set(entries.map((x) => group(x.q))))
  const summary = topics.map((name) => {
    const all = entries.filter((x) => group(x.q) === name)
    const good = all.filter((x) => x.correct).length
    const points =
      name === 'Writing'
        ? all.reduce((n, x) => n + (x.correct ? (x.q.type === 'arrange' ? 12 : 8) : 0), 0)
        : (100 * good) / all.length
    return { name, good, n: all.length, score: points }
  })
  const score = summary.reduce((s, x) => s + Math.round(x.score), 0)
  const weak = entries.filter((x) => !x.correct)
  const revise = [...new Set(weak.map(({ q }) => (q.section ? q.topic : q.subtopic)))]
  useEffect(() => {
    if (phase === 'results') {
      clearDraft()
      return
    }
    if (
      !saveDraft(r, {
        answers,
        index,
        section,
        phase,
        scores,
        deadline,
        elapsed: elapsed.current,
        listens,
        session: session.current,
      })
    )
      report('Could not save a recovery copy.')
  }, [answers, index, section, phase, scores, deadline, listens])
  function advance(expired = false) {
    check(false)
    ask(false)
    if (last) {
      stage('review')
      return
    }
    const next = section + 1
    part(next)
    jump(r.questions.findIndex((x) => x.section === ['Listening', 'Reading', 'Writing'][next]))
    tick(times[next] * 60)
    start((expired ? deadline : Date.now()) + times[next] * 60000)
  }
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  useEffect(() => {
    ref.current?.scrollTo(0, 0)
  }, [phase, index])
  useEffect(() => {
    if (phase !== 'run' || !times[section]) return
    const id = setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      tick(left)
      if (!left) {
        clearInterval(id)
        advance(true)
      }
    }, 200)
    return () => clearInterval(id)
  }, [phase, deadline])
  async function submit() {
    save(true)
    try {
      const result = await window.quest.batch({
        mode: r.assessment!,
        items: entries.map((x) => ({
          id: x.q.id,
          elapsed: elapsed.current[x.i],
          self: !!(x.filled && isSelf(x.q)),
          session: session.current,
          target: r.target,
          reward: reward(x.q, stats.memory),
          answer:
            manual(x.q) && x.filled ? [...answers[x.i], 'rating=' + scores[x.i]] : answers[x.i],
          correct: x.correct,
        })),
      })
      update(result)
      earned(result.log.slice(-entries.length).reduce((n, a) => n + a.xp, 0))
      stage('results')
    } catch {
      report('Could not save this attempt. Try again.')
    } finally {
      save(false)
    }
  }
  function exit() {
    if (phase === 'results') close()
    else ask(!quit)
  }
  const focusTopic = weak[0]?.q
  const follow = !weak.length
    ? []
    : exam
      ? bank
          .filter(
            (x) =>
              x.hsk === r.level &&
              (focusTopic?.section === 'Listening'
                ? x.type === 'listening'
                : focusTopic?.section === 'Writing'
                  ? x.type === 'arrange'
                  : x.type === 'choice'),
          )
          .slice(0, 8)
      : bank
          .filter((x) => weak.some((w) => w.q.subtopic === x.subtopic) && !r.questions.includes(x))
          .slice(0, 8)
  const time =
    String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0')
  return (
    <dialog
      ref={ref}
      className="session"
      onKeyDown={shortcuts}
      onCancel={(e) => {
        e.preventDefault()
        exit()
      }}
    >
      <div className="session-inner assessment stack">
        <div className="flex justify-between items-center">
          <h3>{r.title}</h3>
          <button className="icon-btn" aria-label="Exit assessment" onClick={exit}>
            <X />
          </button>
        </div>
        {quit && (
          <div className="panel exit">
            <p>Discard this unfinished session?</p>
            <button className="secondary" onClick={() => ask(false)}>
              Stay
            </button>
            <button className="primary" disabled={busy} onClick={close}>
              Discard
            </button>
          </div>
        )}
        {phase === 'run' ? (
          <>
            <div className="run-status">
              <span>
                {q.section || getSubject(q).name} · {index + 1} / {entries.length}
              </span>
              {!!times[section] && (
                <span className={seconds <= 60 ? 'pink' : ''}>
                  <Clock3 />
                  {time}
                </span>
              )}
            </div>
            <div className="navigator">
              {visible.map((x) => (
                <button
                  key={x.i}
                  className={x.filled ? 'answered' : ''}
                  aria-pressed={index === x.i}
                  onClick={() => {
                    jump(x.i)
                    check(false)
                  }}
                >
                  {x.i + 1}
                </button>
              ))}
            </div>
            <section className="panel question stack" key={q.id}>
              <div className="eyebrow">
                {formats[q.type]} · {visible.filter((x) => x.filled).length} of {visible.length}{' '}
                answered
              </div>
              <h2>
                {q.print?.[q.prompt] && <small className="reading">{q.print[q.prompt]}</small>}
                {q.prompt}
              </h2>
              {q.code && <pre>{q.code}</pre>}
              {q.type === 'listening' && (
                <Voice
                  q={q}
                  used={exam ? (listens[q.id] ?? 0) : 0}
                  count={
                    exam ? () => listen((x) => ({ ...x, [q.id]: (x[q.id] ?? 0) + 1 })) : undefined
                  }
                />
              )}
              <Input
                auto={prefs.autoIME}
                q={q}
                value={answers[index]}
                set={(v) => set(answers.map((a, i) => (i === index ? v : a)))}
              />
              <div className="flex justify-between items-center">
                <button
                  disabled={index === visible[0].i}
                  className="secondary"
                  onClick={() => jump(index - 1)}
                >
                  <ArrowLeft size={17} />
                  Previous
                </button>
                {index !== visible.at(-1)?.i && (
                  <button className="primary" onClick={() => jump(index + 1)}>
                    Next <ArrowRight size={17} />
                  </button>
                )}
              </div>
            </section>
            {confirm ? (
              <div className="panel exit">
                <p>{visible.filter((x) => !x.filled).length} unanswered. Answers will lock.</p>
                <button className="secondary" onClick={() => check(false)}>
                  Cancel
                </button>
                <button className="primary" onClick={() => advance()}>
                  Confirm submission
                </button>
              </div>
            ) : (
              <button className="secondary" onClick={() => check(true)}>
                <Flag size={16} />
                {last ? 'Submit answers' : 'Finish section'}
              </button>
            )}
          </>
        ) : phase === 'review' ? (
          <>
            <h2>Answers submitted</h2>
            <p>
              {open.length
                ? 'Compare your written work against the reference. Mark complete only when you meet every essential point.'
                : 'Your answers are locked. Save this attempt to see the breakdown.'}
            </p>
            {open.map(({ q, i }) => (
              <section className="panel metric stack" key={i}>
                <h3>
                  {i + 1}. {q.prompt}
                </h3>
                <pre>{answers[i][0]}</pre>
                <Review q={q} />
                <p>{q.why}</p>
                <label>
                  Self-assessment
                  <select
                    value={scores[i] ?? ''}
                    onChange={(e) => rate({ ...scores, [i]: Number(e.target.value) })}
                  >
                    <option value="" disabled>
                      Choose a rating
                    </option>
                    {(q.rubric ?? ['Revise', 'Partial recall', 'Complete recall']).map((v, n) => (
                      <option key={n} value={n}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
              </section>
            ))}
            {error && <p className="pink">{error}</p>}
            <button
              className="primary"
              disabled={busy || open.some((x) => scores[x.i] === undefined)}
              onClick={submit}
            >
              Save & view results
            </button>
          </>
        ) : (
          <>
            <section className="panel builder stack">
              <div className="eyebrow">Session results · +{xp} XP</div>
              <h2>
                {exam
                  ? score +
                    ' / ' +
                    topics.length * 100 +
                    ' · ' +
                    (score >= topics.length * 60 ? 'Target reached' : 'Keep practising')
                  : Math.round((done * 100) / entries.length) + '% complete and correct'}
              </h2>
              {xp > 0 && (
                <small>Includes a {r.assessment === 'test' ? 5 : 20} XP completion bonus</small>
              )}
              <p>
                {done} correct · {weak.length} incorrect or incomplete
                {exam ? ' · Unofficial score estimate' : ''}
              </p>
              {summary.map((x) => (
                <div key={x.name}>
                  <div className="flex justify-between">
                    <b>{x.name}</b>
                    <p>
                      {x.good} / {x.n} · {Math.round(x.score)}%
                    </p>
                  </div>
                  <div className="bar">
                    <i style={{ width: x.score + '%' }} />
                  </div>
                </div>
              ))}
              {weak.length > 0 && (
                <>
                  <h3>Recommended revision</h3>
                  <p>{revise.join(' · ')}</p>
                  {exam && (
                    <p>
                      Review vocabulary and patterns from missed items —{' '}
                      {weak
                        .slice(0, 4)
                        .map((x) => x.q.simplified)
                        .join(' · ')}
                    </p>
                  )}
                </>
              )}
              <div className="flex gap-3">
                {follow.length > 0 && (
                  <button
                    className="secondary"
                    onClick={() =>
                      play({ mode: 'practice', questions: follow, title: 'Follow-up practice' })
                    }
                  >
                    Practise weak topics
                  </button>
                )}
                <button className="primary" onClick={close}>
                  Done
                </button>
              </div>
            </section>
            {entries.map(({ q, i, correct }) => (
              <details className="panel metric" key={q.id}>
                <summary className={correct ? 'green' : 'pink'}>
                  {correct ? '✓' : scores[i] === 1 ? 'Partial' : '×'} {i + 1}. {q.prompt}
                </summary>
                <Mark q={q} m={stats.memory} update={update} />
                <p>
                  {!answers[i][0]?.trim() ? 'Skipped' : manual(q) ? 'Self-assessed' : 'Auto-graded'}{' '}
                  · Your answer · {answers[i].join(' ') || 'Unanswered'}
                </p>
                {q.code && <pre>{q.code}</pre>}
                <Review q={q} />
                <p>{q.why}</p>
                {q.type === 'listening' && <Voice q={q} />}
              </details>
            ))}
          </>
        )}
      </div>
    </dialog>
  )
}
