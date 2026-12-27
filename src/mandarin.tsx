import { useEffect, useRef, useState } from 'react'
import type { Question, Stats } from './engine'
import { bank } from './bank'
import { accuracy } from './readiness'
import { skill, key } from './learning'
import { Voice } from './study'
import spelling from './spelling.json'
export const needsHanzi = (q: Question) =>
  q.subject === 'zh' && q.type === 'blank' && !!q.answer[0].match(/^\p{Script=Han}+$/u)
export function Hanzi({
  value,
  set,
  disabled = false,
  auto = true,
}: {
  value: string
  set: (s: string) => void
  disabled?: boolean
  auto?: boolean
}) {
  const composing = useRef(false),
    input = useRef<HTMLInputElement>(null)
  const [native, switched] = useState(false),
    [manual, toggle] = useState(!auto)
  const [show, expand] = useState(false)
  const [editing, edit] = useState(false)
  const chars = editing
    ? ''
    : (Object.getOwnPropertyDescriptor(
        spelling,
        value
          .trim()
          .toLowerCase()
          .replace(/[1-5]$/, '')
          .replaceAll('ü', 'v'),
      )?.value as string) || ''
  useEffect(
    () => () => {
      void window.quest.ime(false)
    },
    [],
  )
  function focus() {
    if (!manual) void window.quest.ime(true).then(switched)
  }
  function select(s: string) {
    set(s)
    input.current?.focus()
  }
  return (
    <div className="hanzi">
      <div className="flex gap-2 items-center">
        <input
          ref={input}
          lang="zh-CN"
          autoComplete="off"
          aria-label="Chinese character"
          placeholder="输入汉字 · or type pinyin"
          value={value}
          disabled={disabled}
          onFocus={focus}
          onBlur={() => {
            void window.quest.ime(false)
            switched(false)
          }}
          onCompositionStart={() => {
            composing.current = true
            edit(true)
          }}
          onCompositionEnd={(e) => {
            composing.current = false
            edit(false)
            set(e.currentTarget.value)
          }}
          onChange={(e) => {
            set(e.target.value)
            expand(false)
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing || composing.current || e.keyCode === 229) {
              e.stopPropagation()
              return
            }
            if (e.key === 'Enter') {
              e.preventDefault()
              e.stopPropagation()
              if (chars) select(chars[0])
            }
            if (chars && /^[1-9]$/.test(e.key) && chars[+e.key - 1]) {
              e.preventDefault()
              select(chars[+e.key - 1])
            }
          }}
        />
        <button
          type="button"
          className="secondary"
          disabled={disabled}
          onMouseDown={(e) => e.preventDefault()}
          onClick={async () => {
            const next = !manual
            toggle(next)
            input.current?.focus()
            switched(await window.quest.ime(!next))
          }}
        >
          {native ? '中文' : 'EN'} · {manual ? 'Manual' : native ? 'Auto' : 'Offline'}
        </button>
      </div>
      <small>
        Windows + Space switches keyboards. For offline input, type one syllable and choose a
        character. Use v for ü.
      </small>
      {chars && !disabled && (
        <div className="candidates">
          {[...chars.slice(0, show ? chars.length : 12)].map((c, i) => (
            <button
              type="button"
              key={c}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => select(c)}
            >
              {i < 9 && <small>{i + 1} </small>}
              {c}
            </button>
          ))}
          {chars.length > 12 && !show && <button onClick={() => expand(true)}>More</button>}
        </div>
      )}
    </div>
  )
}
const vocab = bank.filter((q) => q.hsk && q.id.includes('.word'))
const examples = bank.filter((q) => q.type === 'arrange')
export function Recall({ q, revealed }: { q: Question; revealed: boolean }) {
  const [side, change] = useState(q.prompt.startsWith('Recall') ? 1 : 0)
  const cue = [q.simplified, q.english, q.pinyin, q.simplified][side]
  const sample =
    examples.find((x) => x.hsk! <= q.hsk! && x.answer.includes(q.simplified!)) ??
    examples.find((x) => x.answer.includes(q.simplified!))
  const parts = [...q.simplified!].map((c) => vocab.find((x) => x.simplified === c)).filter(Boolean)
  return (
    <div className="recall">
      <div className="flex items-center justify-between">
        <b>Active recall · HSK {q.hsk}</b>
        <select
          aria-label="Recall direction"
          value={side}
          disabled={revealed}
          onChange={(e) => change(+e.target.value)}
        >
          {['Meaning', 'English → Chinese', 'Recognise characters', 'Pronunciation'].map((s, i) => (
            <option value={i} key={s}>
              {s}
            </option>
          ))}
        </select>
      </div>
      {!revealed ? (
        <>
          <h2 lang="zh-CN">{cue}</h2>
          <p>
            {
              [
                'Recall the English meaning before revealing.',
                'Say the word and picture its characters.',
                'Picture the characters for this reading, then recall the meaning.',
                'Say the word aloud with its tones.',
              ][side]
            }
          </p>
          <small>Revealing the card earns no XP. Rate your own recall afterwards.</small>
        </>
      ) : (
        <>
          <h2 lang="zh-CN">{q.simplified}</h2>
          <b>{q.pinyin}</b>
          <p>{q.english}</p>
          {!q.example && <Voice q={q} />}
          {q.example && (
            <div className="usage">
              <b>{q.example[0]}</b>
              <p>{q.example[1]}</p>
              <p>{q.example[2]}</p>
              <small>{q.example[3]}</small>
              <br />
              <Voice q={q} />
            </div>
          )}
          <p>
            {q.topic?.split(' · ').at(-1)} · {q.simplified!.split('').join(' · ')}
          </p>
          {parts.length > 0 && q.simplified!.length > 1 && (
            <small>
              Related standalone readings ·{' '}
              {parts.map((x) => x!.simplified + ' ' + x!.pinyin).join(' / ')}
            </small>
          )}
          {!q.example && sample && (
            <div className="usage">
              <b>{sample.simplified}</b>
              <p>{sample.pinyin}</p>
              <p>{sample.english}</p>
              <small>{sample.why.split(sample.simplified!)[0]}</small>
            </div>
          )}
        </>
      )}
    </div>
  )
}
export function ChineseStats({ stats, target }: { stats: Stats; target: string }) {
  const m = stats.memory
  const words = vocab.filter((q) => key(q) === target)
  const attempts = m.log.filter((a) => {
    const q = m.byId.get(a.question)
    return q && key(q) === target
  })
  const weak = attempts
    .filter((a) => !a.correct && skill(m.byId.get(a.question)!) === 'Grammar')
    .slice(-3)
  return (
    <details className="chineseStats" open>
      <summary>Mandarin · practice and mock results</summary>
      <p>
        Vocabulary attempted ·{' '}
        {new Set(words.filter((q) => m.items.has(q.id)).map((q) => q.simplified)).size} of{' '}
        {new Set(words.map((q) => q.simplified)).size} new entries
      </p>
      {['Listening', 'Reading', 'Grammar', ...(target === 'h3' ? ['Writing'] : [])].map((s) => {
        const rows = attempts.filter((a) => skill(m.byId.get(a.question)!) === s)
        return (
          <p key={s}>
            {s} · Practice {accuracy(rows.filter((a) => a.mode !== 'exam'))} · Mocks{' '}
            {accuracy(rows.filter((a) => a.mode === 'exam'))}
          </p>
        )
      })}
      {weak.length > 0 && (
        <p>
          Review these patterns · {weak.map((a) => m.byId.get(a.question)?.simplified).join(' / ')}
        </p>
      )}
    </details>
  )
}
