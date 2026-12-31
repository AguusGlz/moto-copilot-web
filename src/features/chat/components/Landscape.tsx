/** Ruta de montaña al amanecer. Es decorativa. */
export function Landscape() {
  return (
    <svg viewBox="0 0 900 250" aria-hidden className="block h-auto w-full rounded-[18px]">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8fc3c4" />
          <stop offset="1" stopColor="#f6d9c6" />
        </linearGradient>
      </defs>
      <rect width="900" height="250" fill="url(#sky)" />
      <circle cx="640" cy="112" r="34" fill="#fff3e6" />
      <path
        d="M0 150Q90 80 170 118T330 70Q410 40 500 112T690 96Q790 60 900 128V250H0Z"
        fill="#7aa9ab"
      />
      <path d="M330 70Q410 40 500 112Q450 104 420 128Q390 96 330 70Z" fill="#94bdbd" />
      <path d="M0 190Q130 118 260 166T520 142Q660 112 900 184V250H0Z" fill="#3f7579" />
      <path d="M0 222Q200 168 430 200T900 206V250H0Z" fill="#12373d" />
      <path
        d="M392 250Q470 214 430 200Q398 186 452 172Q500 160 470 149L476 148Q520 160 474 176Q436 189 476 201Q548 220 520 250Z"
        fill="#e9f0ef"
      />
      <path
        d="M455 250Q506 216 452 199"
        fill="none"
        stroke="#d63a17"
        strokeWidth="3"
        strokeDasharray="11 9"
      />
    </svg>
  )
}
