import { Byte } from './byte'
import { clearDraft, loadDraft } from './resume'
import { useMemo } from 'react'
import { plan, rank, ranks } from './learning'
import { catalog, timedPool } from './bank'
import { useEffect, useState, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig, motion } from 'framer-motion'
import {
  Home,
  BookOpen,
  Dumbbell,
  Gamepad2,
  ChartNoAxesColumn,
  Settings,
  Sun,
  Moon,
  ArrowRight,
  Flame,
  Zap,
  Flag,
  ChevronRight,
  Pencil,
  Check,
  Timer,
  Layers,
  Shuffle,
  X,
  Sparkles,
} from 'lucide-react'
import '@fontsource-variable/inter'
import '@fontsource-variable/plus-jakarta-sans'
import './style.css'
import './phase2.css'
import './phase3.css'
import './phase4.css'
import {
  bank,
  lessons,
  subjects,
  eligible,
  initialFocus,
  draw,
  challenge,
  tracks,
  type Lesson,
} from './bank'
import { statistics, type Prefs, type Snapshot, type Round, type Stats } from './engine'
import { Brand, Avatar, TrackIcon, tint } from './icons'
import { Practice, FocusPanel } from './study'
import { Assessment } from './assessment'
import { Arcade } from './arcade'
import { Learn, Progress } from './screens'
import { Session } from './session'
import { Celebration } from './badges'

const navigation = [
  ['Home', Home],
  ['Learn', BookOpen],
  ['Practice', Dumbbell],
  ['Arcade', Gamepad2],
  ['Progress', ChartNoAxesColumn],
] as const
type Page = (typeof navigation)[number][0]
function Dashboard({
  data,
  onFocus,
  stats,
  learn,
  start,
  settings,
  play,
}: {
  data: Snapshot
  onFocus: () => void
  stats: Stats
  learn: (id: string) => void
  start: (lesson: Lesson) => void
  settings: () => void
  play: (round: Round) => void
}) {
  const focus = data.prefs.focus ?? initialFocus
  const pool = bank.filter((q) => eligible(q, focus))
  const daily = useMemo(() => plan(bank, focus, stats.memory), [focus, stats])
  const speed = timedPool(pool)
  const due = stats.memory.due.filter((q) => eligible(q, focus) && bank.includes(q))
  const cards = pool.filter((q) => q.type === 'flash')
  const activeLessons = lessons.filter((l) => eligible(l.questions[0], focus))
  const last = activeLessons.find((l) => l.questions.some((q) => q.id === data.lastLesson))
  const remaining = activeLessons.filter((l) => l.questions.some((q) => !stats.solved.has(q.id)))
  const current =
    remaining.find((l) => l === last) ??
    remaining.find((l) => l.subject === last?.subject) ??
    remaining[0] ??
    activeLessons[0] ??
    lessons[0]
  const active = current.questions.some((q) => stats.solved.has(q.id))
  const goal = data.prefs.goal
  return (
    <>
      <div className="spotlight">
        <div className="hero">
          <div className="eyebrow flex items-center gap-2">
            <Flag size={16} fill="currentColor" />{' '}
            {remaining.length ? 'Current quest' : 'Review quest'}
          </div>
          <h2>
            {current.subject.id === 'py' && current.index > 0
              ? 'Python programming'
              : current.subject.title}
          </h2>
          <div className="hero-detail">
            Lesson {current.index + 1} <b>•</b> {current.topic}
          </div>
          <button className="primary" onClick={() => start(current)}>
            {!remaining.length ? 'Review' : active ? 'Resume' : 'Start'} lesson{' '}
            <ArrowRight size={18} />
          </button>
        </div>
        <section className="panel goal">
          <div className="flex items-center justify-between">
            <h3>Daily goal</h3>
            <button
              className="icon-btn"
              aria-label="Edit daily goal"
              title="Edit daily goal"
              onClick={settings}
            >
              <Pencil size={16} />
            </button>
          </div>
          <div className="goal-ring">
            <svg className="circle" viewBox="0 0 110 110">
              <circle cx="55" cy="55" r="49" stroke="var(--track)" strokeWidth="9" fill="none" />
              <motion.circle
                cx="55"
                cy="55"
                r="49"
                stroke="var(--accent)"
                strokeWidth="9"
                strokeLinecap="round"
                fill="none"
                transform="rotate(-90 55 55)"
                pathLength="100"
                initial={false}
                transition={{ duration: data.prefs.motion ? 0.35 : 0 }}
                animate={{
                  strokeDasharray:
                    Math.max(0.01, Math.min(100, (stats.today / goal) * 100)) + ' 100',
                }}
              />
            </svg>
            {stats.today >= goal ? (
              <Check size={21} className="green" />
            ) : (
              <Zap size={20} fill="#ffd053" color="#ffc342" />
            )}
            <strong>{stats.today}</strong>
            <small>of {goal} XP</small>
          </div>
          <div className="days">
            {stats.week.map((d) => (
              <div
                key={d.day}
                title={d.day + ' · ' + d.xp + ' XP'}
                className={d.current ? 'current' : ''}
              >
                <span className={d.xp >= goal ? 'hit' : d.xp ? 'some' : ''}>
                  {d.xp >= goal ? <Check size={13} /> : d.label}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
      <div className="section-head">
        <h2>Learning paths</h2>
        <button onClick={() => learn('')}>
          View all <ArrowRight size={16} />
        </button>
      </div>
      <div className="paths">
        {subjects.map((s) => {
          const percent = stats.percent(s.questions)
          return (
            <button
              className="path panel"
              title={
                ranks[
                  rank(
                    percent,
                    s.questions.some((q) => stats.memory.items.has(q.id)),
                  )
                ] + ' · retention'
              }
              key={s.id}
              style={tint(s.color)}
              onClick={() => learn(s.id)}
            >
              <div className="flex items-start justify-between">
                <TrackIcon id={s.id} />
                <ChevronRight size={17} />
              </div>
              <h3>{s.name}</h3>
              <div className="flex justify-between items-center">
                <span>{s.id === 'zh' ? 'HSK 1–3' : s.lessons.length + ' lessons'}</span>
                <b>{percent}%</b>
              </div>
              <div className="bar">
                <i style={{ width: percent + '%' }} />
              </div>
            </button>
          )
        })}
      </div>
      <div className="section-head">
        <h2>Quick practice</h2>
        <button onClick={onFocus}>
          {tracks[focus.preset] ??
            (focus.preset === 'custom' ? 'Custom focus' : 'Balanced learning')}{' '}
          {focus.date
            ? ' · ' +
              Math.max(
                0,
                Math.ceil((new Date(focus.date + 'T23:59:59').getTime() - Date.now()) / 86400000),
              ) +
              ' days left'
            : ''}{' '}
          <Pencil size={14} />
        </button>
      </div>
      <div className="quick">
        <button
          className="panel row"
          onClick={() =>
            play({
              mode: 'practice',
              title: 'Daily practice',
              questions: daily.questions,
              summary: daily.counts.join(' / ') + ' · Due / reinforce / new / applied',
            })
          }
        >
          <span className="tile" style={tint('#ad89ff')}>
            <Shuffle />
          </span>
          <div>
            <h3>Daily practice</h3>
            <p>
              {daily.minutes} min · {daily.questions.length} items
              {daily.urgent ? ' · Revision' : ''}
            </p>
          </div>
          <ChevronRight />
        </button>
        <button
          className="panel row"
          onClick={() =>
            play({
              mode: 'practice',
              title: due.length ? 'Scheduled review' : cards.length ? 'Flashcards' : 'Quick review',
              questions: due.length
                ? due.slice(0, 15)
                : draw(cards.length ? cards : pool, 5, focus),
            })
          }
        >
          <span className="tile" style={tint('#42cbeb')}>
            <Layers />
          </span>
          <div>
            <h3>{due.length ? 'Review due' : cards.length ? 'Flashcards' : 'Quick review'}</h3>
            <p>
              {due.length || Math.min(5, cards.length || pool.length)}{' '}
              {due.length === 1 ? 'item' : 'items'}
            </p>
          </div>
          <ChevronRight />
        </button>
        <button
          className="panel row"
          disabled={!speed.length}
          onClick={() => play(challenge(focus))}
        >
          <span className="tile" style={tint('#ffac56')}>
            <Timer />
          </span>
          <div>
            <h3>Speed Round</h3>
            <p>{speed.length ? '60 seconds' : 'Change focus to play'}</p>
          </div>
          <ChevronRight />
        </button>
      </div>
    </>
  )
}
function FocusDialog({
  focus,
  apply,
  close,
}: {
  focus: typeof initialFocus
  apply: (f: typeof initialFocus) => void
  close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog className="panel focus-dialog stack" ref={ref} onCancel={close}>
      <div className="flex justify-between">
        <h2>Study plan</h2>
        <button aria-label="Close focus" className="icon-btn" onClick={close}>
          <X />
        </button>
      </div>
      <FocusPanel value={focus} apply={apply} />
    </dialog>
  )
}
function Preferences({
  restored,
  prefs,
  close,
  save,
}: {
  restored: (s: Snapshot) => void
  prefs: Prefs
  close: () => void
  save: (p: Prefs) => Promise<void>
}) {
  const [p, set] = useState(prefs)
  const [status, notify] = useState('')
  async function backup(op: 'local' | 'export' | 'restore') {
    notify('Working…')
    try {
      const result = await window.quest.backup(op)
      if (result === 'restored') {
        clearDraft()
        restored(await window.quest.read())
        return
      }
      notify(
        !result ? 'Cancelled' : result.includes('failed') ? result : 'Backup saved · ' + result,
      )
    } catch {
      notify('Could not open backup tools. Check your file permissions.')
    }
  }
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog
      className="panel settings"
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault()
          await save(p)
          close()
        }}
      >
        <div className="flex justify-between items-center">
          <h2>Settings</h2>
          <button type="button" aria-label="Close settings" className="icon-btn" onClick={close}>
            <X />
          </button>
        </div>
        <label>
          Display name
          <input
            value={p.name}
            maxLength={24}
            onChange={(e) => set({ ...p, name: e.target.value })}
          />
        </label>
        <label>
          Daily XP goal
          <select value={p.goal} onChange={(e) => set({ ...p, goal: Number(e.target.value) })}>
            {[30, 50, 100, 200].map((n) => (
              <option key={n} value={n}>
                {n} XP
              </option>
            ))}
          </select>
        </label>
        <label>
          Appearance
          <select
            value={p.theme}
            onChange={(e) => set({ ...p, theme: e.target.value as Prefs['theme'] })}
          >
            <option value="dark">Dark</option>
            <option value="light">Light</option>
          </select>
        </label>
        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            checked={p.motion}
            onChange={(e) => set({ ...p, motion: e.target.checked })}
          />
          Animations
        </label>
        <label className="flex gap-3 items-center">
          <input
            type="checkbox"
            checked={!!p.sound}
            onChange={(e) => set({ ...p, sound: e.target.checked })}
          />
          Answer sounds
        </label>
        <label className="flex gap-3 items-center">
          <input
            type="checkbox"
            checked={!!p.shield}
            onChange={(e) => set({ ...p, shield: e.target.checked })}
          />
          Streak protection
        </label>
        <p>
          Five consecutive study days earn one shield. When enabled, it bridges one missed day. You
          can hold one at a time.
        </p>
        <label className="flex gap-3 items-center">
          <input
            type="checkbox"
            checked={p.mascot !== false}
            onChange={(e) => set({ ...p, mascot: e.target.checked })}
          />
          Show Byte
        </label>
        <label className="flex gap-3 items-center">
          <input
            type="checkbox"
            checked={p.autoIME !== false}
            onChange={(e) => set({ ...p, autoIME: e.target.checked })}
          />
          Switch to Chinese for character fields
        </label>
        <details className="backups">
          <summary>Backup & recovery</summary>
          <p>
            Includes saved history, settings and bookmarks. Save your settings first. Backups are
            ordinary, unencrypted SQLite files.
          </p>
          <div className="flex gap-2 flex-wrap">
            {(['local', 'export', 'restore'] as const).map((op, i) => (
              <button
                type="button"
                disabled={status === 'Working…'}
                className="secondary"
                key={op}
                onClick={() => backup(op)}
              >
                {['Back up now', 'Export…', 'Restore…'][i]}
              </button>
            ))}
          </div>
          <p role="status">{status}</p>
        </details>
        <button className="primary" disabled={!p.name.trim()}>
          Save settings
        </button>
      </form>
    </dialog>
  )
}

function App({ initial }: { initial: Snapshot }) {
  const [data, update] = useState(initial)
  const [date, setDate] = useState(new Date())
  const [page, go] = useState<Page>('Home')
  const [subject, choose] = useState('')
  const [round, setRound] = useState<Round | null>(null)
  const [saved, resume] = useState(loadDraft)
  function play(next: Round | null) {
    if (!next || next.draft) {
      clearDraft()
      resume(null)
    } else if (saved && !round) {
      if (!confirm('Replace your unfinished session? Submitted answers will be kept.')) return
      clearDraft()
      resume(null)
    }
    setRound(next)
  }
  const [focusOpen, showFocus] = useState(false)
  const onFocus = () => showFocus(true)
  const [editing, edit] = useState(false)
  const [error, report] = useState('')
  const { prefs } = data
  const focus = prefs.focus ?? initialFocus

  const stats = useMemo(() => statistics(data, date, catalog), [data, date.toDateString()])
  const settings = () => edit(true)
  const learn = (id: string) => {
    choose(id)
    go('Learn')
  }
  const start = (lesson: Lesson) => {
    const todo = lesson.questions.filter((q) => !stats.solved.has(q.id))
    const pool = todo.length ? todo : lesson.questions
    play({ mode: 'lesson', title: lesson.topic, notes: lesson.notes, questions: pool.slice(0, 10) })
  }
  const save = async (p: Prefs) => {
    try {
      update(await window.quest.save(p))
    } catch {
      report('Could not save settings. Check your disk space and try again.')
    }
  }
  useEffect(() => {
    const timer = setInterval(
      () => setDate((d) => (d.toDateString() === new Date().toDateString() ? d : new Date())),
      30000,
    )
    return () => clearInterval(timer)
  }, [])
  useEffect(() => {
    document.querySelector('main')?.scrollTo(0, 0)
  }, [page, round])
  return (
    <MotionConfig reducedMotion={prefs.motion ? 'user' : 'always'}>
      <div
        className={
          'shell ' +
          prefs.theme +
          (prefs.motion ? '' : ' still') +
          (prefs.mascot === false ? ' no-byte' : '')
        }
      >
        <aside>
          <div className="brand">
            <Brand />
            Skill<span>Quest</span>
          </div>
          <nav>
            {navigation.map(([name, Icon]) => (
              <button
                key={name}
                aria-current={page === name ? 'page' : undefined}
                onClick={() => (name === 'Learn' ? learn('') : go(name))}
              >
                <Icon />
                {name}
              </button>
            ))}
          </nav>
          <button className="settings-btn" onClick={settings}>
            <Settings />
            Settings
          </button>
          <button className="profile" onClick={() => go('Progress')}>
            <div className="flex gap-3 items-center">
              <Avatar />
              <div className="min-w-0">
                <h3 className="truncate">{prefs.name}</h3>
                <p>Level {stats.level}</p>
              </div>
            </div>
            <div className="bar">
              <i style={{ width: (stats.xp % 200) / 2 + '%' }} />
            </div>
            <div className="xp-info">{stats.xp % 200} / 200 XP</div>
          </button>
        </aside>
        <main>
          <div className="container-inner">
            <header>
              <h1>
                {page === 'Home' ? (
                  <>
                    <span className="truncate">Welcome back, {prefs.name.split(' ')[0]}!</span>
                    {prefs.mascot === false ? (
                      <Sparkles color="#ffcf58" fill="#ffcf58" size={26} />
                    ) : (
                      <Byte mood={stats.streak > 2 ? 'streak' : 'hello'} size={51} />
                    )}
                  </>
                ) : (
                  page
                )}
              </h1>
              <div className="indicators">
                <button
                  onClick={() => go('Progress')}
                  title="Practice every day to grow your streak"
                >
                  <Flame size={21} fill="#ff8438" color="#ff9d52" />
                  {stats.streak} day streak
                </button>
                <button onClick={() => go('Progress')} title="Total experience">
                  <Zap size={19} fill="#ffd053" color="#ffca42" />
                  {stats.xp.toLocaleString()} XP
                </button>
                <div className="divider" />
                <button
                  className="icon-btn"
                  aria-label="Toggle theme"
                  title="Toggle theme"
                  onClick={() =>
                    save({ ...prefs, theme: prefs.theme === 'dark' ? 'light' : 'dark' })
                  }
                >
                  {prefs.theme === 'dark' ? <Sun /> : <Moon />}
                </button>
              </div>
            </header>
            {data.history.at(-1)?.day && data.history.at(-1)!.day > stats.memory.today && (
              <p role="alert">
                Some activity is dated in the future. Check your Windows clock before studying.
              </p>
            )}
            {page === 'Home' && saved && !round && (
              <div className="resume panel flex items-center justify-between">
                <button className="link" onClick={() => play(saved)}>
                  Continue · {saved.title} <ArrowRight size={16} />
                </button>
                <button
                  className="icon-btn"
                  aria-label="Discard unfinished session"
                  onClick={() => {
                    if (confirm('Discard unfinished work? Saved attempts will stay.')) {
                      clearDraft()
                      resume(null)
                    }
                  }}
                >
                  <X />
                </button>
              </div>
            )}
            <motion.div
              key={page}
              initial={prefs.motion ? { opacity: 0.65, y: 5 } : false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24 }}
            >
              {page === 'Home' && (
                <Dashboard {...{ data, stats, learn, start, settings, play, onFocus }} />
              )}
              {page === 'Learn' && <Learn {...{ subject, choose, stats, start, focus }} />}
              {page === 'Practice' && (
                <Practice
                  key={JSON.stringify(focus)}
                  {...{ play, stats, focus, onFocus, update }}
                />
              )}
              {page === 'Arcade' && (
                <Arcade key={JSON.stringify(focus)} {...{ play, data, onFocus }} />
              )}
              {page === 'Progress' && <Progress {...{ data, stats, play }} />}
            </motion.div>
          </div>
        </main>
        <Celebration {...{ stats, data }} />
        {editing && (
          <Preferences
            restored={(s) => {
              update(s)
              resume(null)
              edit(false)
              go('Home')
            }}
            prefs={prefs}
            close={() => edit(false)}
            save={save}
          />
        )}
        {focusOpen && (
          <FocusDialog
            focus={focus}
            close={() => showFocus(false)}
            apply={async (f) => {
              await save({ ...prefs, focus: f })
              showFocus(false)
            }}
          />
        )}
        {round?.assessment ? (
          <Assessment {...{ round, update, play, stats, prefs }} close={() => play(null)} />
        ) : (
          round && <Session {...{ round, update, play, stats, prefs }} close={() => play(null)} />
        )}
        {error && (
          <button className="toast" onClick={() => report('')}>
            {error} ×
          </button>
        )}
      </div>
    </MotionConfig>
  )
}
const root = createRoot(document.getElementById('root')!)
window.quest
  .read()
  .then((initial) => root.render(<App initial={initial} />))
  .catch(() =>
    root.render(
      <p style={{ color: 'white' }}>
        Could not open your learning records. Please restart SkillQuest.
      </p>,
    ),
  )
