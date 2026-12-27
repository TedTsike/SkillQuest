import { useId } from 'react'
export function Byte({
  mood = 'hello',
  size = 64,
}: {
  mood?: 'hello' | 'cheer' | 'kind' | 'victory' | 'streak' | 'boss'
  size?: number
}) {
  const id = useId()
  const happy = mood !== 'kind' && mood !== 'hello'
  return (
    <svg
      viewBox="0 0 120 112"
      width={size}
      height={size}
      className={'byte ' + mood}
      role="img"
      aria-label={'Byte · ' + mood}
    >
      <defs>
        <linearGradient id={id} x2=".3" y2="1">
          <stop stopColor="#c1a2ff" />
          <stop offset="1" stopColor="#8053ec" />
        </linearGradient>
      </defs>
      <g stroke="#462884" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
        <path fill="#9564f1" d="M65 84Q96 105 101 70L112 64Q117 104 70 103Z" />
        <path
          fill="#5c3aa7"
          d="M52 74Q15 53 7 68L15 71L10 85L25 83L33 96ZM65 74Q99 46 108 55L99 61L105 76L91 75L85 91Z"
        />
        <path fill={'url(#' + id + ')'} d="M34 67Q14 110 42 105L48 102H71Q92 113 86 92L77 66Z" />
        <path stroke="none" fill="#ffe6ba" d="M40 99Q54 60 75 99Z" />
        <g className="byte-head">
          <path fill="#ffc460" d="M33 37Q15 32 24 6Q28 18 42 21ZM75 28Q91 18 90 5Q105 29 86 39Z" />
          <path fill="#b793ff" d="M33 32L9 23Q6 48 26 46M80 36L107 24Q110 47 88 47" />
          <path fill={'url(#' + id + ')'} d="M19 49C21 7 93 6 95 47Q102 82 58 82Q12 82 19 49Z" />
          <path
            fill="#f4d7ff"
            stroke="none"
            d="M28 63Q28 51 57 56Q86 51 86 63Q86 78 57 79Q28 78 28 63"
          />
          <path fill="#fff2a6" stroke="none" d="M57 21L63 29L57 35L51 29Z" />
          <g className="byte-eyes" fill="#231946" stroke="none">
            {[39, 74].map((x) =>
              happy ? (
                <path
                  key={x}
                  d={'M' + (x - 6) + ' 49q6 -12 12 0'}
                  stroke="#332253"
                  strokeWidth="4"
                  fill="none"
                />
              ) : (
                <g key={x}>
                  <ellipse cx={x} cy="46" rx="6" ry="8" />
                  <circle cx={x + 1} cy="43" r="2.3" fill="white" />
                </g>
              ),
            )}
          </g>
          <path d="M29 57h6M79 57h6" strokeWidth="5" stroke="#f59ac8" />
          <path d="M52 60h.4M61 60h.4" strokeWidth="2.8" />
          <path
            d={
              happy
                ? 'M47 66Q57 82 67 66Z'
                : mood === 'kind'
                  ? 'M52 68Q57 71 63 68'
                  : 'M48 67Q57 75 65 67'
            }
            fill={happy ? '#f77fb1' : 'none'}
          />
        </g>
        <path className="paw" fill="#ab82ff" d="M33 87Q22 88 19 75Q16 62 25 68Q33 59 36 73L40 80" />
        {happy && (
          <path
            fill="#ffd36b"
            stroke="none"
            d="M106 4L109 13L119 16L109 19L106 29L103 19L94 16L103 13Z"
          />
        )}
      </g>
    </svg>
  )
}
