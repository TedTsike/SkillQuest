import { Byte } from './byte'
import {
  Star,
  Medal,
  Timer,
  Flame,
  BookOpen,
  GraduationCap,
  ShieldCheck,
  Repeat2,
  Trophy,
  Award,
} from 'lucide-react'
import { createPortal } from 'react-dom'
import { useEffect, useRef, useState } from 'react'
import type { Snapshot, Stats } from './engine'
import { subjects } from './bank'
export const titles = [
  'Python artisan',
  'Model builder',
  'AI architect',
  'Data storyteller',
  'Safety steward',
  'Mandarin explorer',
]
export function badges(data: Snapshot, stats: Stats) {
  const m = stats.memory
  return [
    { name: 'First step', hint: 'Answer a question', Icon: Star, earned: !!stats.attempts },
    {
      name: 'On fire',
      hint: '3-day streak',
      Icon: Flame,
      earned: data.history.some(
        (d, i, days) => i >= 2 && Date.parse(d.day) - Date.parse(days[i - 2].day) === 172800000,
      ),
    },
    {
      name: 'Scholar',
      hint: 'Solve 10 distinct questions',
      Icon: GraduationCap,
      earned: stats.solved.size >= 10,
    },
    {
      name: 'Pathfinder',
      hint: 'Solve every item on a path',
      Icon: BookOpen,
      earned: subjects.some(
        (s) =>
          s.questions.every((q) => stats.solved.has(q.id)) ||
          [...stats.solved].filter((id) => id.startsWith(s.id + '-')).length >= 12,
      ),
    },
    {
      name: 'Speedster',
      hint: 'Win a Speed Round',
      Icon: Timer,
      earned: data.games.some((g) => g.mode === 'sprint' && g.wins > 0),
    },
    {
      name: 'Conqueror',
      hint: 'Win a boss battle',
      Icon: Medal,
      earned: data.games.some((g) => g.mode === 'boss' && g.wins > 0),
    },
    {
      name: 'Long memory',
      hint: 'Reach mastery on a scheduled item',
      Icon: Repeat2,
      earned: [...m.items.values()].some((x) => x.mastered),
    },
    {
      name: 'Showtime',
      hint: 'Finish an exam or interview',
      Icon: Award,
      earned: m.log.some((a) => a.mode === 'exam' || a.mode === 'interview'),
    },
    {
      name: 'Steady pace',
      hint: 'Earn streak protection',
      Icon: ShieldCheck,
      earned: !!(stats.protection.saved || stats.protection.used),
    },
    ...subjects.map((s, i) => ({
      name: titles[i],
      Icon: Trophy,
      hint: 'Solve 10 different ' + s.name + ' questions',
      earned: s.questions.filter((q) => stats.solved.has(q.id)).length >= 10,
    })),
  ]
}
export function Celebration({ stats, data }: { stats: Stats; data: Snapshot }) {
  const unlocked = badges(data, stats)
    .filter((b) => b.earned)
    .map((b) => b.name)
  const past = useRef(unlocked)
  const [message, set] = useState('')
  useEffect(() => {
    const earned = unlocked.filter((name) => !past.current.includes(name))
    past.current = unlocked
    if (earned.length) set(earned.join(' · '))
  }, [data])
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => set(''), 3000)
      return () => clearTimeout(timer)
    }
  }, [message])
  const host = document.querySelector('dialog[open]') ?? document.querySelector('.shell')
  return host && message
    ? createPortal(
        <button className="prize" role="status" onClick={() => set('')}>
          {data.prefs.mascot === false ? <Trophy size={20} /> : <Byte mood="victory" size={38} />}
          Unlocked · {message}
        </button>,
        host,
      )
    : null
}
