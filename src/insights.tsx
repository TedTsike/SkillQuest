import { ChineseStats } from './mandarin'
import { useState } from 'react'
import { ArrowRight, Compass } from 'lucide-react'
import { readiness, targets, ratio, accuracy } from './readiness'
import { isSelf, rank, ranks, addDays } from './learning'
import { bank, subjects } from './bank'
import { titles } from './badges'
import { tint } from './icons'
import type { Round, Snapshot, Stats, Attempt } from './engine'
type Props = { stats: Stats; data: Snapshot }
const time = (ms: number) =>
  ms >= 3600000
    ? Math.floor(ms / 3600000) + 'h ' + Math.floor((ms % 3600000) / 60000) + 'm'
    : ms >= 60000
      ? Math.floor(ms / 60000) + 'm ' + Math.floor((ms % 60000) / 1000) + 's'
      : Math.round(ms / 1000) + 's'
export function Activity({ stats, data }: Props) {
  const [view, select] = useState('XP')
  const days = stats.week.map((d) => {
    const a = data.history.find((x) => x.day === d.day)
    const v = view === 'XP' ? d.xp : a ? Math.round((100 * a.good) / a.total) : 0
    return { ...d, v, label: view === 'XP' ? v : a ? v + '%' : '—' }
  })
  const max = view === 'XP' ? Math.max(10, ...days.map((d) => d.v)) : 100
  const week = stats.memory.log.filter((a) => a.day >= days[0].day)
  const prior = stats.memory.log.filter(
    (a) => a.day >= addDays(days[0].day, -7) && a.day < days[0].day,
  )
  return (
    <section className="panel metric">
      <div className="flex justify-between items-center">
        <h3>This week</h3>
        <div className="filters">
          {['XP', 'Accuracy'].map((v) => (
            <button key={v} aria-pressed={view === v} onClick={() => select(v)}>
              {v}
            </button>
          ))}
        </div>
      </div>
      <p>
        {week.length} attempts · {time(week.reduce((n, a) => n + (a.elapsed ?? 0), 0))} recorded
      </p>
      <div className="chart">
        {days.map((d, i) => (
          <div key={i} title={d.day}>
            {d.label}
            <i style={{ height: (90 * d.v) / max }} />
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i]}
          </div>
        ))}
      </div>
      <p>
        Accuracy {accuracy(week)} · Last week {accuracy(prior)}
      </p>
    </section>
  )
}
export function Insight({ stats, data, play }: Props & { play: (r: Round) => void }) {
  const m = stats.memory,
    preset = data.prefs.focus?.preset ?? ''
  const [target, choose] = useState(targets[preset] ? preset : 'ml')
  const r = readiness(target, bank, m)
  const first = [...m.items.values()]
  const relevant = m.due
  const timed = m.log.filter((a) => a.elapsed != null)
  const self = (a: Attempt) => a.self ?? (m.byId.has(a.question) && isSelf(m.byId.get(a.question)!))
  const recent = m.log.filter((a) => a.day >= addDays(m.today, -29))
  const answered = recent.filter((a) => a.response !== '[]')
  const weak = [...r.groups].sort((a, b) => (a.value ?? 0.65) - (b.value ?? 0.65))[0]
  return (
    <>
      <section className="panel metric insights">
        <div className="flex items-center justify-between gap-4">
          <h3 className="flex items-center gap-2">
            <Compass size={19} />
            Readiness
          </h3>
          <select
            aria-label="Readiness target"
            value={target}
            onChange={(e) => choose(e.target.value)}
          >
            {Object.entries(targets).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        {target.startsWith('h') && <ChineseStats {...{ stats, target }} />}
        <div className="read-grid">
          <div>
            <h2>{r.score === null ? 'Insufficient evidence' : r.score + ' / 100'}</h2>
            <p>
              {r.recent} distinct core items in 30 days · {Math.round(r.coverage * 100)}% coverage
            </p>
            <p>
              First attempts {ratio(r.first, r.seen)} · {r.runs.length} mock sessions
              {r.latest.length ? ' · Latest ' + accuracy(r.latest) + ' correct' : ''}
            </p>
            {r.latest.length > 0 && (
              <details>
                <summary>Mock history</summary>
                {r.runs
                  .slice(-10)
                  .reverse()
                  .map((run) => (
                    <p key={run[0].id}>
                      {run[0].day} · {accuracy(run)} of {run.length} items correct ·{' '}
                      {run.filter(self).length} self-rated
                    </p>
                  ))}
              </details>
            )}
            <small>
              {r.upToDate ? 'Includes recent mock results.' : 'Take a mock to add timed evidence.'}{' '}
              A study indicator only. It cannot predict a pass.
            </small>
          </div>
          <div className="dimension-grid">
            {r.groups.map((g) => (
              <button
                key={g.name}
                disabled={!g.revision.length}
                title="Practice this area"
                onClick={() => play({ mode: 'practice', title: g.name, questions: g.revision })}
              >
                <span>
                  {g.name} <b>{g.value === null ? '—' : Math.round(g.value * 100) + '%'}</b>
                </span>
                <div className="bar">
                  <i style={{ width: (g.value ?? 0) * 100 + '%' }} />
                </div>
                <small>
                  {g.n} items · {g.self} self-rated
                </small>
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-4 flex-wrap justify-between">
          <details>
            <summary>How the index works</summary>
            <p>
              Each area needs 3 different recent items. The index needs 12 core items and evidence
              in 60% of areas. It blends difficulty-weighted recent answers, first attempts, concept
              and item coverage, retention and the latest mock. Hints reduce credit. Shared coding
              and maths tasks supplement technical tracks. Select a skill to practise it.
            </p>
          </details>
          {weak.revision.length > 0 && (
            <button
              className="secondary"
              onClick={() => play({ mode: 'practice', title: weak.name, questions: weak.revision })}
            >
              {weak.value === null ? 'Build evidence' : 'Revise'} · {weak.name}
              <ArrowRight size={15} />
            </button>
          )}
        </div>
      </section>
      <section className="panel metric insights">
        <h3>Learning record</h3>
        <div className="facts">
          {[
            ['Unique questions', first.length],
            ['First attempt', ratio(first.filter((x) => x.first).length, first.length)],
            ['Answer time', timed.length ? time(timed.reduce((n, a) => n + a.elapsed!, 0)) : '—'],
            ['Reviews · all topics', m.completed + ' done · ' + relevant.length + ' due'],
            [
              'Streak shield',
              stats.protection.saved
                ? data.prefs.shield
                  ? 'Ready'
                  : 'Earned · off'
                : 'Build 5 days',
            ],
          ].map(([label, value]) => (
            <div key={label}>
              <small>{label}</small>
              <h3>{value}</h3>
            </div>
          ))}
        </div>
        <p>
          Last 30 days · Auto-graded {accuracy(answered.filter((a) => !self(a)))} · Self-assessed{' '}
          {accuracy(answered.filter(self))} · {recent.length - answered.length} skipped · Answer
          time starts with version 3.
        </p>
        <details>
          <summary>Accuracy by task and retention rules</summary>
          {Object.entries({
            Recognition: ['choice', 'multi', 'binary', 'reading', 'listening', 'match'],
            Recall: ['flash', 'blank', 'arrange', 'written'],
            Maths: ['calc'],
            Coding: ['coding', 'output', 'completion'],
            Applied: ['scenario', 'design', 'debug', 'interview', 'compare'],
          }).map(([label, types]) => {
            const a = recent.filter((x) =>
              types.includes(x.variant || m.byId.get(x.question)?.type || ''),
            )
            return (
              <p key={label}>
                {label} · {accuracy(a)} · {a.length} responses
              </p>
            )
          })}
          <p>
            Retention reflects the first attempt, the last five study days per item and successful
            spaced reviews. Harder and productive items carry more weight. Unseen items count as
            zero. Developing begins at 40, Proficient at 65 and Mastered at 85.
          </p>
        </details>
        <div className="retention">
          {subjects.map((s, i) => {
            const score = stats.percent(s.questions),
              solved = s.questions.filter((q) => stats.solved.has(q.id)).length
            return (
              <div key={s.id} style={tint(s.color)}>
                <span>
                  {s.name} <b>{score}%</b>
                </span>
                <div className="bar">
                  <i style={{ width: score + '%' }} />
                </div>
                <small>
                  {
                    ranks[
                      rank(
                        score,
                        s.questions.some((q) => m.items.has(q.id)),
                      )
                    ]
                  }{' '}
                  · {solved >= 10 ? titles[i] : solved + '/10 for title'}
                </small>
              </div>
            )
          })}
        </div>
      </section>
    </>
  )
}
