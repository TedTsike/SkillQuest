import { useState } from 'react'
import {
  Timer,
  Heart,
  CodeXml,
  Languages,
  Blocks,
  Swords,
  ArrowRight,
  SlidersHorizontal,
} from 'lucide-react'
import {
  bank,
  eligible,
  closed,
  initialFocus,
  matching,
  subjects,
  timedPool,
  draw,
  challenge,
} from './bank'
import type { Round, Snapshot, Mode, Question } from './engine'
import { tint } from './icons'
export function Arcade({
  data,
  play,
  onFocus,
}: {
  data: Snapshot
  play: (r: Round) => void
  onFocus: () => void
}) {
  const focus = data.prefs.focus ?? initialFocus
  const [subject, select] = useState(''),
    [topic, choose] = useState(''),
    [minutes, time] = useState(1)
  const base = bank.filter((q) => eligible(q, focus))
  const pool = base.filter((q) => !subject || q.subject === subject)
  const graded = pool.filter(closed)
  const topics = [...new Set(graded.map((q) => q.topic!))]
  const chosen = topics.includes(topic) ? topic : topics[0]
  const boss = graded.filter((q) => q.topic === chosen)
  const games = [
    [
      'sprint',
      'Speed Round',
      Timer,
      '#ffb352',
      'Race the clock. Keep scoring until time runs out. Five hits earn a win.',
      timedPool(pool),
      'Start speed round',
    ],
    [
      'survival',
      'Survival',
      Heart,
      '#ff728f',
      'Keep going until your third mistake. Reach five correct for a win.',
      graded,
      'Start survival',
    ],
    [
      'detective',
      'Code Detective',
      CodeXml,
      '#65b2ff',
      'Trace Python outputs and catch exceptions in real snippets.',
      pool.filter((q) => q.code && ['debug', 'output'].includes(q.type)),
      'Start detective',
    ],
    [
      'match',
      'Chinese Match',
      Languages,
      '#42ceae',
      'Pair each character or word with its pinyin and English meaning.',
      pool.filter((q) => q.hsk && q.id.includes('.word')),
      'Start matching',
    ],
    [
      'builder',
      'Sentence Builder',
      Blocks,
      '#b398ff',
      'Rebuild each sentence from shuffled Mandarin tiles.',
      pool.filter((q) => q.type === 'arrange'),
      'Start building',
    ],
    [
      'boss',
      'Boss Battle',
      Swords,
      '#fc819f',
      'Face the guardian in one topic. Land up to five hits with three hearts.',
      boss,
      'Battle boss',
    ],
  ] as const
  function launch(mode: Mode, title: string, qs: Question[]) {
    if (mode === 'sprint') return play(challenge(focus, minutes, qs))
    const deck = mode === 'match' ? matching(qs) : qs
    let questions = draw(deck, mode === 'survival' ? deck.length : mode === 'boss' ? 7 : 5, focus)
    if (mode === 'boss') {
      const challengeLevel = (q: Question) =>
        (q.difficulty ?? 0) * 1000 + (q.seconds ?? 0) + q.answer.join('').length
      questions.sort((a, b) => challengeLevel(a) - challengeLevel(b))
    }
    if (questions.length)
      play({ mode, title: mode === 'boss' ? title + ' · ' + chosen : title, questions })
  }
  return (
    <>
      <div className="arcade-banner">
        <h2>Choose your challenge</h2>
        <p>Play within your study plan. Review every answer after the round.</p>
      </div>
      <div className="section-head compact arcade-controls">
        <select
          aria-label="Arcade subject"
          value={subject}
          onChange={(e) => select(e.target.value)}
        >
          <option value="">All focused subjects</option>
          {subjects
            .filter((s) => base.some((q) => q.subject === s.id))
            .map((s) => (
              <option value={s.id} key={s.id}>
                {s.name}
              </option>
            ))}
        </select>
        <button onClick={onFocus}>
          <SlidersHorizontal size={16} />
          Change focus
        </button>
      </div>
      <div className="lesson-grid arcade-grid">
        {games.map(([mode, title, Icon, color, desc, qs, btn]) => {
          const history = data.games.find((g) => g.mode === mode)
          const available =
            mode === 'match' ? new Set(qs.map((q) => q.pinyin)).size >= 2 : !!qs.length
          return (
            <section key={mode} className="panel game stack" style={tint(color)}>
              <div className="flex items-center justify-between">
                <span className="tile">
                  <Icon />
                </span>
                <small>
                  {history ? history.played + ' played · ' + history.wins + ' won' : 'Unplayed'}
                </small>
              </div>
              <h2>{title}</h2>
              <p>{desc}</p>
              {mode === 'sprint' ? (
                <select
                  aria-label="Round length"
                  value={minutes}
                  onChange={(e) => time(+e.target.value)}
                >
                  <option value="1">60 seconds</option>
                  <option value="2">120 seconds</option>
                </select>
              ) : mode === 'boss' && available ? (
                <select
                  aria-label="Boss topic"
                  value={chosen}
                  onChange={(e) => choose(e.target.value)}
                >
                  {topics.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              ) : (
                <b>
                  {available
                    ? mode === 'survival'
                      ? qs.length + ' in deck'
                      : Math.min(5, qs.length) + ' questions'
                    : 'Outside this selection'}
                </b>
              )}
              <button
                className="primary"
                disabled={!available}
                onClick={() => launch(mode, title, qs)}
              >
                {btn}
                <ArrowRight size={16} />
              </button>
            </section>
          )
        })}
      </div>
    </>
  )
}
