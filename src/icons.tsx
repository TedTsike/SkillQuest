import type { CSSProperties } from 'react'
export const tint = (color: string) => ({ '--tint': color }) as CSSProperties

export function Brand() {
  return (
    <svg width="38" height="40" viewBox="0 0 40 42" fill="none" aria-hidden>
      <path fill="#b69aff" d="M20 1 38 11 20 22 2 11Z" />
      <path fill="#8855ff" d="M2 11 20 21 20 41 2 31Z" />
      <path fill="#603ae3" d="M38 11 20 21 20 41 38 31Z" />
      <path fill="white" d="M23 7 10 23h8l-2 11 14-17h-9Z" />
    </svg>
  )
}

export function Avatar() {
  const rows = [
    '      kk       ',
    '    kkvvkk     ',
    '   kkvppvvk    ',
    '   kvvppvvvk   ',
    '  kkvvvvppvvk  ',
    '  kppyyyyyppk  ',
    ' kkvvvvvvvvvkk ',
    'kvvpppppppppvvk',
    ' kkdddddddddkk ',
    '  kddycddycddk ',
    '  kddywddywddk ',
    '  kdddddddddkk ',
    ' kkppvvvvvppkk ',
    'kkvvpppypppvvkk',
    'kvvvpvvyvvpvvvk',
  ]
  const colors: Record<string, string> = {
    k: '#211643',
    v: '#8050ed',
    p: '#bd94ff',
    d: '#30214c',
    y: '#ffbf47',
    c: '#fff3a5',
    w: '#ffe799',
  }
  return (
    <span className="avatar">
      <svg viewBox="0 0 15 15" shapeRendering="crispEdges">
        {rows.map((row, y) =>
          [...row].map((c, x) =>
            c === ' ' ? null : <rect key={x} x={x} y={y} width="1" height="1" fill={colors[c]} />,
          ),
        )}
      </svg>
    </span>
  )
}
export function TrackIcon({ id }: { id: string }) {
  return (
    <svg aria-hidden viewBox="0 0 64 64" fill="none" className="track-icon">
      {id === 'sec' && (
        <>
          <path fill="#65aeff" d="M32 2 57 12v17Q57 50 32 62 7 50 7 29V12Z" />
          <path fill="#b1daff" d="M32 2 7 12v17Q7 50 32 62Z" />
          <path d="M22 29v-5a10 10 0 1 1 20 0v5" stroke="#253366" strokeWidth="5" />
          <rect x="17" y="28" width="30" height="19" rx="4" fill="#253366" />
          <circle cx="32" cy="37" r="4" fill="#a3deff" />
        </>
      )}
      {id === 'py' && (
        <>
          <path
            fill="#57aeff"
            fillRule="evenodd"
            d="M31 3Q17 3 17 11v8h15v3H10Q3 22 3 35q0 11 9 11h3v-5Q15 31 25 31h13q9 0 9-9V11Q47 3 31 3ZM23 10a3 3 0 1 0 .01 0"
          />
          <path
            fill="#ffda59"
            fillRule="evenodd"
            transform="rotate(180 32 32)"
            d="M31 3Q17 3 17 11v8h15v3H10Q3 22 3 35q0 11 9 11h3v-5Q15 31 25 31h13q9 0 9-9V11Q47 3 31 3ZM23 10a3 3 0 1 0 .01 0"
          />
        </>
      )}
      {id === 'ml' && (
        <>
          <path
            stroke="#a577fb"
            strokeWidth="2.7"
            d="M9 18 32 8 55 20 32 56 9 46 32 8M9 18 32 56 55 44 32 8M9 18 32 32 9 46M55 20 32 32 55 44"
          />
          {[
            [9, 18],
            [9, 46],
            [32, 8],
            [32, 32],
            [32, 56],
            [55, 20],
            [55, 44],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={6.3} fill={i % 2 ? '#ae7bff' : '#d2b1ff'} />
          ))}
        </>
      )}
      {id === 'ai' && (
        <>
          <path stroke="#66f5db" strokeWidth="4" d="M32 8v11" />
          <circle cx="32" cy="7" r="5" fill="#91ffed" />
          <rect x="1" y="28" width="62" height="16" rx="5" fill="#11b9ab" />
          <rect x="7" y="16" width="50" height="40" rx="13" fill="#59ead6" />
          <rect x="13" y="23" width="38" height="23" rx="9" fill="#123542" />
          <path stroke="#7effe9" strokeWidth="5" strokeLinecap="round" d="M23 32v5m18-5v5" />
          <path stroke="#188f89" strokeWidth="3" strokeLinecap="round" d="M27 51h10" />
        </>
      )}
      {id === 'ds' && (
        <>
          <path
            stroke="#ffd193"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
            d="m6 30 15-13 12 5L54 6M43 6h11v11"
          />
          {[19, 30, 41].map((h, i) => (
            <rect
              key={h}
              x={6 + i * 19}
              width="13"
              y={59 - h}
              height={h}
              rx="3"
              fill={['#ff9747', '#ffb555', '#ffce76'][i]}
            />
          ))}
        </>
      )}
      {id === 'zh' && (
        <>
          <path stroke="#ffca65" strokeWidth="4" d="M32 1v9m0 36v15m-5-8v8m10-8v8" />
          <rect x="18" y="6" width="28" height="45" rx="5" fill="#ffc564" />
          <rect x="5" y="11" width="54" height="35" rx="16" fill="#ef4267" />
          <rect x="14" y="11" width="36" height="35" rx="13" fill="#ff7080" />
          <path d="M28 11q-8 16 0 35m8-35q8 16 0 35" stroke="#f44b67" strokeWidth="2" />
          <path stroke="#ffda80" strokeWidth="2.7" d="M10 17h44M10 40h44" />
        </>
      )}
    </svg>
  )
}
