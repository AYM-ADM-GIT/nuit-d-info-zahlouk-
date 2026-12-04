export default function Waves({ className = '' }) {
  const base = 'M0,170 C240,70 480,270 720,170 C960,70 1200,270 1440,170 C1680,70 1920,270 2160,170 C2400,70 2640,270 2880,170'
  const path = (offset) =>
    `M0,${170 + offset} C240,${70 + offset} 480,${270 + offset} 720,${170 + offset} ` +
    `C960,${70 + offset} 1200,${270 + offset} 1440,${170 + offset} ` +
    `C1680,${70 + offset} 1920,${270 + offset} 2160,${170 + offset} ` +
    `C2400,${70 + offset} 2640,${270 + offset} 2880,${170 + offset} L2880,320 L0,320 Z`

  return (
    <div className={`hero-waves ${className}`} aria-hidden="true">
      <div className="wave wave--back">
        <svg viewBox="0 0 2880 320" preserveAspectRatio="none">
          <path d={path(0)} fill="#0e7490" />
        </svg>
      </div>
      <div className="wave wave--mid">
        <svg viewBox="0 0 2880 320" preserveAspectRatio="none">
          <path d={path(28)} fill="#0b5f79" />
        </svg>
      </div>
      <div className="wave wave--front">
        <svg viewBox="0 0 2880 320" preserveAspectRatio="none">
          <defs>
            <linearGradient id="waveFront" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#2ee6c5" stopOpacity="0.55" />
              <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#2ee6c5" stopOpacity="0.55" />
            </linearGradient>
          </defs>
          <path d={path(60)} fill="url(#waveFront)" />
          <path
            d={base}
            fill="none"
            stroke="#7ef3dd"
            strokeOpacity="0.7"
            strokeWidth="2.5"
          />
        </svg>
      </div>
    </div>
  )
}
