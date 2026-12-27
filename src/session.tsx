import { Hanzi, needsHanzi, Recall } from './mandarin'
import { Byte } from './byte'
import { saveDraft, clearDraft, shortcuts } from './resume'
import { Mark, Details } from './notebook'
import { reward, isSelf } from './learning'
import type { Stats, Prefs } from './engine'
let audio: AudioContext | undefined
function beep(good: boolean) {
  try {
    audio ??= new AudioContext()
    const o = audio.createOscillator(),
      g = audio.createGain(),
      t = audio.currentTime
    o.frequency.setValueAtTime(good ? 620 : 240, t)
    o.frequency.exponentialRampToValueAtTime(good ? 940 : 170, t + 0.1)
    g.gain.setValueAtTime(0.05, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.17)
    o.connect(g).connect(audio.destination)
    o.start()
    o.stop(t + 0.18)
  } catch {
    /* System audio is optional. */
  }
}
import { useEffect, useState, useRef } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  X,
  Check,
  Timer,
  Heart,
  Sword,
  RotateCcw,
  Trophy,
  Flag,
  Zap,
  Eye,
  CircleAlert,
} from 'lucide-react'
import { grade, outcome, type Round, type Question, type Snapshot } from './engine'
import { formats, getSubject } from './bank'
import { Guide, Review, Voice as GuideAudio } from './study'
import { tint } from './icons'

function Guardian({ health }: { health: number }) {
  return (
    <span className="boss-hud">
      <motion.svg
        aria-hidden
        width="43"
        height="38"
        viewBox="0 0 22 19"
        key={health}
        initial={health < 5 ? { x: -5, rotate: -12 } : false}
        animate={{ x: 0, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 680, damping: 10 }}
      >
        <path fill="#ff8a64" d="M0 0h2v3h2v2h3v4H2V7H0zm22 0h-2v3h-2v2h-3v4h5V7h2z" />
        <path fill="#8549e8" d="M7 2h8v2h2v2h2v3h2v8h-3v-2h-2v4H6v-4H4v2H1V9h2V6h2V4h2z" />
        <path fill="#c296ff" d="M7 2h8v2H7zM5 4h2v2H5zm10 0h2v2h-2z" />
        <path fill="#24123a" d="M4 8h14v6h-2v2H6v-2H4z" />
        <path fill="#ffc14f" d="M6 9h2v1h2v3H8v-1H6zm10 0h-2v1h-2v3h2v-1h2z" />
        <path fill="#fff" d="M7 14h2v3H7zm6 0h2v3h-2z" />
      </motion.svg>
      <span>
        Guardian · {health} HP
        <span className="health">
          {[0, 1, 2, 3, 4].map((n) => (
            <i key={n} className={n < health ? 'alive' : ''} />
          ))}
        </span>
      </span>
    </span>
  )
}

type Props = {
  stats: Stats
  prefs: Prefs
  round: Round
  update: (s: Snapshot) => void
  close: () => void
  play: (r: Round) => void
}
export function Session(props: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [studying, study] = useState(!!props.round.notes?.length)
  const [quit, ask] = useState(false)
  const [run, replay] = useState(0)
  const [ended, end] = useState(false)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  function exit() {
    if (ended) props.close()
    else ask(!quit)
  }
  return (
    <dialog
      className="session"
      onKeyDown={shortcuts}
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault()
        exit()
      }}
    >
      <div className="session-inner">
        <div className="flex justify-between items-center">
          <h3>{props.round.title}</h3>
          <button className="icon-btn" aria-label="Exit session" onClick={exit}>
            <X />
          </button>
        </div>
        {quit && !ended && (
          <div className="panel exit">
            <span>Leave this round? Submitted answers are saved.</span>
            <button className="secondary" onClick={() => ask(false)}>
              Stay
            </button>
            <button className="primary" onClick={props.close}>
              Leave
            </button>
          </div>
        )}
        {studying ? (
          <section className="panel builder stack lesson-notes">
            <div className="eyebrow">Learn · {props.round.questions.length} practice items</div>
            <h2>Study notes</h2>
            {props.round.notes?.map((n) => (
              <div className="note" key={n.title}>
                <h3>{n.title}</h3>
                <p>{n.concept}</p>
                <p>{n.example}</p>
                {n.formula && <pre>{n.formula}</pre>}
              </div>
            ))}
            <button
              className="primary"
              onClick={() => {
                study(false)
                dialog.current?.scrollTo(0, 0)
              }}
            >
              Start practice <ArrowRight size={17} />
            </button>
          </section>
        ) : (
          <Run
            key={run}
            {...props}
            end={() => {
              end(true)
              ask(false)
            }}
            restart={() => {
              end(false)
              replay(run + 1)
            }}
          />
        )}
      </div>
    </dialog>
  )
}

function Run({
  round: { mode, title, questions, minutes = 1, summary: planInfo, draft },
  stats,
  prefs,
  update,
  play,
  close,
  end,
  restart,
}: Props & { end: () => void; restart: () => void }) {
  const [position, move] = useState(0)
  const [score, points] = useState(0)
  const [answer, set] = useState<string[]>(draft?.answer ?? [])
  const [checked, mark] = useState<boolean | null>(null)
  const [revealed, reveal] = useState(false)
  const [missed, miss] = useState<Question[]>([])
  const [seconds, tick] = useState(minutes * 60)
  const [xp, award] = useState(0)
  const [answers, recorded] = useState<{ q: Question; correct: boolean; answer: string[] }[]>([])
  const session = useRef(crypto.randomUUID())
  const start = useRef(performance.now())
  const active = useRef(0)
  const hint = useRef(!!draft?.hint)
  const paused = useRef(false)
  function stopClock() {
    if (!paused.current) active.current += performance.now() - start.current
    paused.current = true
  }
  useEffect(() => {
    function visibility() {
      if (document.hidden) stopClock()
      else if (paused.current && !revealed) {
        start.current = performance.now()
        paused.current = false
      }
    }
    document.addEventListener('visibilitychange', visibility)
    return () => document.removeEventListener('visibilitychange', visibility)
  }, [revealed])
  const [complete, finish] = useState(false)
  const [error, report] = useState('')
  const [busy, wait] = useState(false)
  const lock = useRef(false)
  const deadline = useRef(Date.now() + minutes * 60000)
  const q = questions[position % questions.length]
  const subject = getSubject(q)
  const sprint = mode === 'sprint'
  const boss = mode === 'boss'
  const survival = mode === 'survival'
  const arcade = mode !== 'practice' && mode !== 'lesson'
  useEffect(() => {
    if (arcade) return
    const next = position + Number(checked !== null)
    if (complete || next >= questions.length) {
      clearDraft()
      return
    }
    if (
      !saveDraft(
        { mode, title, questions: questions.slice(next), summary: planInfo },
        { answer: checked === null ? answer : [], hint: checked === null && hint.current },
      )
    )
      report('Cannot save unfinished work. Graded answers are still recorded.')
  }, [position, checked, answer, complete])
  const m = stats.memory
  const state = m.items.get(q.id)
  const gained = state?.latest?.xp ?? 0
  const target = Math.min(5, questions.length)
  const count = answers.length
  const { won, done } = outcome(mode, score, count, questions.length)
  function summary() {
    document.querySelector('.session')?.scrollTo(0, 0)
    finish(true)
    end()
  }
  async function timeout() {
    if (lock.current) return
    lock.current = true
    tick(0)
    try {
      update(await window.quest.timeout(score))
      summary()
    } catch {
      report('Could not record your time trial. Try again.')
      lock.current = false
    }
  }
  useEffect(() => {
    if (!sprint || complete || done || error) return
    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000))
      tick(left)
      if (!left) void timeout()
    }, 125)
    return () => clearInterval(timer)
  }, [sprint, complete, done, error, score])
  const multi = q.type === 'multi'
  const order = q.type === 'arrange'
  const flash = q.type === 'flash'
  const valid =
    (!q.match || answer[1]) &&
    answer.length > 0 &&
    answer[0]?.trim() &&
    (!order || answer.length === q.answer.length)
  async function submit(values = answer) {
    if (lock.current || checked !== null) return
    if (sprint && Date.now() >= deadline.current) return timeout()
    lock.current = true
    wait(true)
    report('')
    stopClock()
    const correct = q.points ? values.at(-1) === 'rating=2' : grade(q, values)
    const next = score + Number(correct)
    const result = outcome(mode, next, position + 1, questions.length)
    try {
      const resultData = await window.quest.record({
        id: q.id,
        hint: hint.current,
        elapsed: active.current,
        self: isSelf(q),
        session: session.current,
        variant: q.match ? 'match' : undefined,
        reward: reward(q, m, hint.current),
        complete: result.done,
        mode,
        answer: values,
        correct,
        finish: arcade && result.done ? { score: next, won: result.won } : undefined,
      })
      update(resultData)
      award(
        resultData.log.filter((a) => a.session === session.current).reduce((n, a) => n + a.xp, 0),
      )
      recorded([...answers, { q, correct, answer: values }])
      if (prefs.sound) beep(correct)
      mark(correct)
      points(next)
      if (!correct) miss([...missed, q])
    } catch {
      report('Your answer could not be saved. Check disk space and retry.')
    } finally {
      wait(false)
      lock.current = false
    }
  }
  function advance() {
    if (done) return summary()
    hint.current = false
    active.current = 0
    paused.current = false
    start.current = performance.now()
    move(position + 1)
    mark(null)
    set([])
    reveal(false)
    document.querySelector('.session')?.scrollTo(0, 0)
  }
  if (complete)
    return (
      <motion.section
        initial={prefs.motion ? { scale: 0.97 } : false}
        animate={{ scale: 1 }}
        className="panel result stack"
      >
        <Byte mood={boss ? 'boss' : won ? 'victory' : 'cheer'} size={82} />
        {won ? <Trophy size={58} color="#ffbf49" /> : <Flag size={54} color="var(--accent)" />}
        <h2>
          {survival
            ? 'Survival complete'
            : boss
              ? won
                ? 'Boss defeated!'
                : missed.length >= 3
                  ? 'Out of hearts'
                  : 'Challenge ended'
              : sprint
                ? won
                  ? 'Speed Round complete!'
                  : seconds === 0
                    ? 'Time’s up!'
                    : 'Challenge ended'
                : won
                  ? 'Perfect round!'
                  : 'Round complete'}
        </h2>
        <p>
          {score} correct out of {count} answered ·{' '}
          {count ? Math.round((score * 100) / count) + '%' : '—'} accuracy
        </p>
        {xp > 0 && !sprint && <small>Includes a 5 XP completion bonus</small>}
        <b className="reward">
          <Zap fill="currentColor" /> +{xp} XP
        </b>
        <div className="flex gap-3 justify-center flex-wrap">
          {!arcade && missed.length > 0 && (
            <button
              className="secondary"
              onClick={() => {
                play({ title, mode, questions: missed })
                restart()
              }}
            >
              Retry missed ({missed.length})
            </button>
          )}
          {arcade && (
            <button className="secondary" onClick={restart}>
              <RotateCcw size={16} />
              Try again
            </button>
          )}
          <button className="primary" onClick={close}>
            Done <Check size={18} />
          </button>
        </div>
        {arcade &&
          answers.map(({ q, correct, answer }, i) => (
            <details className="entry" key={i}>
              <summary className={correct ? 'green' : 'pink'}>
                {correct ? '✓' : '×'} {i + 1}. {q.prompt}
              </summary>
              {q.code && <pre>{q.code}</pre>}
              <p>Your answer · {answer.join(' · ')}</p>
              <Review q={q} />
              <p>{q.why}</p>
              {q.type === 'listening' && <GuideAudio q={q} />}
              <Mark {...{ q, m, update }} />
            </details>
          ))}
      </motion.section>
    )
  return (
    <>
      {planInfo && <p className="plan-info">{planInfo}</p>}
      <div className="run-status">
        {boss || survival ? (
          <>
            {boss ? (
              <Guardian health={target - score} />
            ) : (
              <span>
                <Sword />
                {score} survived
              </span>
            )}
            <span className="pink" aria-label={3 - missed.length + ' hearts'}>
              {[0, 1, 2].map((n) => (
                <Heart key={n} fill={n < 3 - missed.length ? 'currentColor' : 'none'} />
              ))}
            </span>
          </>
        ) : sprint ? (
          <>
            <span>
              <Sword />
              {score} correct
            </span>
            <span className={seconds < 11 ? 'pink' : ''}>
              <Timer />
              {seconds}s
            </span>
          </>
        ) : (
          <>
            <span>
              Question {position + 1} of {questions.length}
            </span>
            <span className="reward">
              <Zap size={16} fill="currentColor" /> {xp} XP
            </span>
          </>
        )}
      </div>
      {!boss && !survival && (
        <div className="bar">
          <i
            style={{
              width: 100 * (sprint ? seconds / (minutes * 60) : count / questions.length) + '%',
            }}
          />
        </div>
      )}
      <motion.div
        key={position}
        initial={prefs.motion ? { opacity: 0.7, y: 5 } : false}
        animate={{ opacity: 1, y: 0 }}
        style={tint(subject.color)}
        className="panel question stack"
      >
        <div className="flex justify-between items-center">
          <div className="eyebrow">
            {subject.name} · {formats[q.type]}
            {q.hsk ? ' · HSK ' + q.hsk : ''}
          </div>
          {!arcade && <Mark {...{ q, m, update }} />}
        </div>
        {flash && q.hsk ? (
          <Recall q={q} revealed={revealed} />
        ) : (
          <h2 className={flash ? 'flash' : ''}>{q.prompt}</h2>
        )}
        {q.code && <pre>{q.code}</pre>}
        {multi && <p>Select all that apply.</p>}
        {!arcade && checked === null && !(flash && q.hsk) && (
          <Guide
            q={q}
            onHint={() => {
              hint.current = true
            }}
          />
        )}
        {arcade && q.type === 'listening' && <GuideAudio q={q} />}
        {q.points && (
          <>
            <label>
              Your response · manual comparison
              <textarea
                value={answer[0] ?? ''}
                disabled={revealed}
                onChange={(e) => set([e.target.value])}
              />
            </label>
            {!revealed ? (
              <button
                className="secondary"
                disabled={!valid}
                onClick={() => {
                  stopClock()
                  reveal(true)
                }}
              >
                Compare with reference
              </button>
            ) : (
              <>
                <Review q={q} />
                {checked === null && (
                  <div className="stack">
                    {q.rubric?.map((v, i) => (
                      <button
                        disabled={busy}
                        key={i}
                        className="secondary rubric"
                        onClick={() => submit([...answer, 'rating=' + i])}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </>
        )}
        {needsHanzi(q) && (
          <Hanzi
            value={answer[0] ?? ''}
            set={(v) => set([v])}
            disabled={busy || checked !== null}
            auto={prefs.autoIME}
          />
        )}
        {!q.options && !q.points && !flash && !q.match && !needsHanzi(q) && (
          <input
            aria-label="Your answer"
            placeholder="Type your answer"
            autoComplete="off"
            autoFocus
            disabled={checked !== null || busy}
            value={answer[0] ?? ''}
            onChange={(e) => set([e.target.value])}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing && valid) void submit()
            }}
          />
        )}
        {order && (
          <div className="tokens">
            {answer.length === 0 ? (
              <p>Select the words in order. Click a word again to remove it.</p>
            ) : (
              answer.map((item) => (
                <button
                  key={item}
                  disabled={checked !== null || busy}
                  onClick={() => set(answer.filter((a) => a !== item))}
                >
                  {item}
                </button>
              ))
            )}
          </div>
        )}
        {q.match &&
          q.match.map((choices, i) => (
            <div key={i}>
              <p>{i ? 'Meaning' : 'Pinyin'}</p>
              <div className="tokens">
                {choices.map((v) => (
                  <button
                    key={v}
                    disabled={busy || checked !== null}
                    aria-pressed={answer[i] === v}
                    onClick={() => {
                      const next = [...answer]
                      next[i] = v
                      set(next)
                    }}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
          ))}
        {q.options && (
          <div className={order ? 'tokens bank' : 'options'}>
            {q.options.map((item, i) => {
              const selected = answer.includes(item)
              return (
                <button
                  key={item}
                  aria-pressed={selected}
                  disabled={busy || checked !== null || (order && selected)}
                  className={
                    checked !== null && !order
                      ? q.answer.includes(item)
                        ? 'yes'
                        : selected
                          ? 'no'
                          : ''
                      : ''
                  }
                  onClick={() =>
                    set(
                      multi || order
                        ? selected
                          ? answer.filter((a) => a !== item)
                          : [...answer, item]
                        : [item],
                    )
                  }
                >
                  {!order && (
                    <span>{selected ? <Check size={16} /> : String.fromCharCode(65 + i)}</span>
                  )}
                  {item}
                </button>
              )
            })}
          </div>
        )}
        {flash &&
          (revealed ? (
            q.hsk ? null : (
              <div className="flash-answer">{q.answer[0]}</div>
            )
          ) : (
            <button
              className="secondary"
              onClick={() => {
                stopClock()
                reveal(true)
              }}
            >
              <Eye size={18} />
              Reveal answer
            </button>
          ))}
        {checked !== null && (
          <motion.div
            role="status"
            initial={prefs.motion ? { opacity: 0.3, y: 6 } : false}
            animate={{ opacity: 1, y: 0 }}
            className={'feedback ' + (checked ? 'yes' : 'no')}
          >
            {!sprint && <Byte size={52} mood={checked ? 'cheer' : 'kind'} />}
            <strong>
              {checked ? (
                <>
                  <Check /> {boss ? 'Hit!' : flash ? 'Remembered' : 'Correct!'} ·{' '}
                  <span className="xp-pop">+{gained} XP</span>
                </>
              ) : (
                <>
                  <CircleAlert />{' '}
                  {boss || survival ? 'Lost a heart' : flash ? 'Keep practicing' : 'Not quite'}
                </>
              )}
            </strong>
            {!checked && !flash && !q.points && (
              <div>Answer · {q.answer.join(order ? '' : ' · ')}</div>
            )}
            <p>{q.why}</p>
            {!q.points && !(flash && q.hsk) && <Review q={q} full={false} />}
          </motion.div>
        )}
        {checked !== null && !arcade && (
          <div className="confidence">
            <p>
              {isSelf(q) ? 'Self-assessed' : 'Auto-graded'} · Next review {state?.due}
            </p>
            <div className="filters">
              {['Again', 'Hard', 'Good', 'Easy'].map((r) => (
                <button
                  key={r}
                  disabled={busy}
                  aria-pressed={state?.rating === r}
                  onClick={async () => {
                    if (!state?.latest) return
                    wait(true)
                    try {
                      update(await window.quest.rate({ attempt: state.latest.id, rating: r }))
                    } catch {
                      report('Could not save confidence.')
                    } finally {
                      wait(false)
                    }
                  }}
                >
                  {r}
                </button>
              ))}
              <small>Optional confidence</small>
            </div>
            <Details {...{ q, m }} />
          </div>
        )}
        {error && (
          <button className="pink" onClick={() => report('')}>
            {error} ×
          </button>
        )}
        {checked !== null ? (
          <button autoFocus disabled={busy} className="primary" onClick={advance}>
            {done ? 'See results' : 'Continue'} <ArrowRight size={18} />
          </button>
        ) : q.points ? null : flash ? (
          revealed && (
            <div className="flex gap-3 justify-center">
              <button className="secondary" disabled={busy} onClick={() => submit(['again'])}>
                Still learning
              </button>
              <button className="primary" disabled={busy} onClick={() => submit(['known'])}>
                I knew it
              </button>
            </div>
          )
        ) : (
          <button className="primary" disabled={!valid || busy} onClick={() => submit()}>
            Check answer <Check size={18} />
          </button>
        )}
      </motion.div>
    </>
  )
}
