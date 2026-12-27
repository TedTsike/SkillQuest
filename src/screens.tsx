import { Insight, Activity } from './insights'
import { rank, ranks } from './learning'
import { badges } from './badges'
import { useState } from 'react'
import { ArrowRight, Check, Target, Flame, Zap, Trophy, Brain } from 'lucide-react'
import { subjects, lessons, levels, initialFocus, type Lesson } from './bank'
import { type Round, type Snapshot, type Stats } from './engine'
import { TrackIcon, tint } from './icons'
type Legacy = { name: string; lessons: { topic: string; questions: { id: string }[] }[] }
const legacy = Object.values(
  import.meta.glob<Legacy>('./content/*.json', { eager: true, import: 'default' }),
)

export function Learn({
  subject,
  focus,
  choose,
  stats,
  start,
}: {
  subject: string
  focus: typeof initialFocus
  choose: (id: string) => void
  stats: Stats
  start: (l: Lesson) => void
}) {
  const [difficulty, setDifficulty] = useState('')
  const current = subjects.find((s) => s.id === subject)
  const [search, find] = useState('')
  const options = lessons
    .filter(
      (l) =>
        (!subject || l.subject.id === subject) &&
        [l.topic, ...l.notes.map((n) => n.title)]
          .join(' ')
          .toLowerCase()
          .includes(search.toLowerCase()),
    )
    .map((l) => ({
      ...l,
      questions: l.questions.filter((q) => !difficulty || q.difficulty === Number(difficulty)),
    }))
    .filter((l) => l.questions.length)
  return (
    <div className="stack">
      <div className="filters">
        {[{ id: '', name: 'All subjects' }, ...subjects].map((s) => (
          <button
            key={s.id}
            aria-pressed={s.id === subject}
            onClick={() => {
              choose(s.id)
              setDifficulty('')
              find('')
            }}
          >
            {s.name}
          </button>
        ))}
      </div>
      <div className="section-head compact">
        <h2>{current?.name ?? 'All lessons'}</h2>
        <input
          aria-label="Search topics"
          placeholder="Search topics & concepts"
          value={search}
          onChange={(e) => find(e.target.value)}
        />
        <select
          aria-label="Difficulty"
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
        >
          <option value="">All difficulties</option>
          {(current?.id === 'zh' ? levels.slice(0, 3) : levels).map((v, i) => (
            <option key={v} value={i}>
              {current?.id === 'zh' ? 'HSK ' + (i + 1) : v}
            </option>
          ))}
        </select>
      </div>
      {!options.length && <p>No units match. Try a different topic or level.</p>}
      <div className="lesson-grid">
        {options.map((l) => {
          const percent = stats.percent(l.questions)
          return (
            <button
              key={l.topic}
              className="panel lesson"
              style={tint(l.subject.color)}
              onClick={() => start(l)}
            >
              <div className="flex items-center gap-3">
                <TrackIcon id={l.subject.id} />
                <span>{l.subject.name}</span>
              </div>
              <h3>{l.topic}</h3>
              <p>
                Unit {l.index + 1} · {l.questions.length} questions
              </p>
              <div className="bar">
                <i style={{ width: percent + '%' }} />
              </div>
              <div className="flex justify-between items-center">
                <p>
                  {
                    ranks[
                      rank(
                        percent,
                        l.questions.some((q) => stats.memory.items.has(q.id)),
                      )
                    ]
                  }{' '}
                  · {percent}%
                </p>
                <b>
                  {percent === 100 ? 'Review' : percent ? 'Resume' : 'Start'}{' '}
                  <ArrowRight size={16} />
                </b>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
export function Progress({
  play,
  data,
  stats,
}: {
  data: Snapshot
  stats: Stats
  play: (r: Round) => void
}) {
  const legacyProgress = legacy.map((path) => ({
    name: path.name,
    solved: path.lessons.flatMap((l) => l.questions).filter((q) => stats.solved.has(q.id)).length,
  }))
  const [path, set] = useState(
    subjects.find((s) => s.id === data.prefs.focus?.preset)?.id ??
      (data.prefs.focus?.preset.startsWith('h') ? 'zh' : 'py'),
  )

  const achievements = badges(data, stats)
  return (
    <>
      <div className="grid grid-cols-4 gap-4">
        {[
          { name: 'Total XP', n: stats.xp, Icon: Zap },
          { name: 'Day streak', n: stats.streak, Icon: Flame },
          { name: 'Attempts', n: stats.attempts, Icon: Brain },
          {
            name: 'Accuracy',
            n: stats.attempts ? Math.round((stats.correct / stats.attempts) * 100) + '%' : '—',
            Icon: Target,
          },
        ].map(({ name, n, Icon }) => (
          <section className="panel metric" key={name}>
            <p>
              <Icon size={17} />
              {name}
            </p>
            <h2>{n}</h2>
          </section>
        ))}
      </div>
      <Insight {...{ stats, data, play }} />
      <div className="mt-5 grid grid-cols-2 gap-5">
        <Activity {...{ stats, data }} />
        <section className="panel metric mastery">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h3>Topic mastery</h3>
            <select value={path} aria-label="Path" onChange={(e) => set(e.target.value)}>
              {subjects.map((s) => (
                <option value={s.id} key={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          {lessons
            .filter((l) => l.subject.id === path)
            .map((l) => {
              const n = stats.percent(l.questions)
              return (
                <button
                  className="topic"
                  key={l.topic}
                  onClick={() =>
                    play({
                      mode: 'practice',
                      title: l.topic,
                      questions: [...l.questions]
                        .sort(
                          (a, b) =>
                            (stats.memory.items.get(a.id)?.score ?? 15) -
                            (stats.memory.items.get(b.id)?.score ?? 15),
                        )
                        .slice(0, 8),
                    })
                  }
                  style={tint(l.subject.color)}
                >
                  <span>
                    {l.topic} ·{' '}
                    {
                      ranks[
                        rank(
                          n,
                          l.questions.some((q) => stats.memory.items.has(q.id)),
                        )
                      ]
                    }
                    <b>{n}%</b>
                  </span>
                  <div className="bar">
                    <i style={{ width: n + '%' }} />
                  </div>
                </button>
              )
            })}
        </section>
      </div>
      <div className="section-head">
        <h2>Achievements</h2>
        <p>
          {achievements.filter((a) => a.earned).length} / {achievements.length} unlocked
        </p>
      </div>
      <div className="lesson-grid">
        {achievements.map(({ name, hint, Icon, earned }) => (
          <div key={name} className={'panel row ' + (earned ? 'earned' : 'locked')}>
            <span className="tile">
              <Icon />
            </span>
            <div>
              <h3>{name}</h3>
              <p>{hint}</p>
            </div>
            {earned ? <Check /> : <Trophy />}
          </div>
        ))}
      </div>
      {legacyProgress.some((p) => p.solved > 0) && (
        <details className="panel legacy">
          <summary>Original starter lessons · preserved progress</summary>
          <p>
            Starter XP and attempt history still count. The expanded units track mastery separately.
          </p>
          {legacyProgress.map((p) => (
            <p key={p.name}>
              {p.name} · {p.solved} / 12 mastered
            </p>
          ))}
        </details>
      )}
    </>
  )
}
