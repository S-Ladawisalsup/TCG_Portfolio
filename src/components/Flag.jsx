// Inline SVG flags (emoji flags don't render on Windows). 3:2 box, rounded by the wrapper.
// EN uses the US flag (English cards are released in North America by Bandai America).
function US() {
  const h = 20 / 13
  const stars = []
  for (let r = 0; r < 9; r++) {
    const cols = r % 2 ? 5 : 6
    for (let c = 0; c < cols; c++) stars.push([1 + c * 2 + (r % 2), 0.6 + r * 1.15])
  }
  return (
    <svg viewBox="0 0 30 20" preserveAspectRatio="xMidYMid slice">
      <rect width="30" height="20" fill="#fff" />
      {Array.from({ length: 7 }, (_, i) => <rect key={i} y={i * 2 * h} width="30" height={h} fill="#B22234" />)}
      <rect width="12" height={7 * h} fill="#3C3B6E" />
      {stars.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="0.32" fill="#fff" />)}
    </svg>
  )
}

const star = (cx, cy, r, rot = 0) => {
  const pts = []
  for (let i = 0; i < 10; i++) {
    const a = ((rot - 90 + i * 36) * Math.PI) / 180
    const rr = i % 2 ? r * 0.382 : r
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(2)},${(cy + rr * Math.sin(a)).toFixed(2)}`)
  }
  return pts.join(' ')
}

const FLAGS = {
  JP: () => (
    <svg viewBox="0 0 30 20"><rect width="30" height="20" fill="#fff" /><circle cx="15" cy="10" r="6" fill="#BC002D" /></svg>
  ),
  EN: US,
  TH: () => (
    <svg viewBox="0 0 30 20">
      <rect width="30" height="20" fill="#A51931" />
      <rect y="3.33" width="30" height="13.33" fill="#F4F5F8" />
      <rect y="6.67" width="30" height="6.67" fill="#2D2A4A" />
    </svg>
  ),
  KR: () => (
    <svg viewBox="0 0 30 20">
      <rect width="30" height="20" fill="#fff" />
      <g transform="rotate(33.7 15 10)">
        <path d="M10,10 a5,5 0 0 1 10,0 z" fill="#CD2E3A" />
        <path d="M10,10 a5,5 0 0 0 10,0 z" fill="#0047A0" />
        <circle cx="12.5" cy="10" r="2.5" fill="#CD2E3A" />
        <circle cx="17.5" cy="10" r="2.5" fill="#0047A0" />
      </g>
      <g stroke="#000" strokeWidth="1">
        <path d="M4,4.5 l2.5,-2.5 M5,5.5 l2.5,-2.5 M22.5,2 l2.5,2.5 M23.5,1 l2.5,2.5 M4,15.5 l2.5,2.5 M22.5,18 l2.5,-2.5 M23.5,19 l2.5,-2.5" />
      </g>
    </svg>
  ),
  CN: () => (
    <svg viewBox="0 0 30 20">
      <rect width="30" height="20" fill="#EE1C25" />
      <polygon points={star(5, 5, 3)} fill="#FFFF00" />
      <polygon points={star(10, 2, 1, 23)} fill="#FFFF00" />
      <polygon points={star(12, 4, 1, 46)} fill="#FFFF00" />
      <polygon points={star(12, 7, 1, 70)} fill="#FFFF00" />
      <polygon points={star(10, 9, 1, 21)} fill="#FFFF00" />
    </svg>
  ),
  FR: () => (
    <svg viewBox="0 0 30 20">
      <rect width="10" height="20" fill="#002654" /><rect x="10" width="10" height="20" fill="#fff" /><rect x="20" width="10" height="20" fill="#CE1126" />
    </svg>
  ),
  DE: () => (
    <svg viewBox="0 0 30 20">
      <rect width="30" height="6.67" fill="#000" /><rect y="6.67" width="30" height="6.67" fill="#DD0000" /><rect y="13.33" width="30" height="6.67" fill="#FFCE00" />
    </svg>
  ),
}

export default function Flag({ code, className = 'h-4 w-6' }) {
  const F = FLAGS[code]
  if (!F) return null
  return (
    <span className={`inline-block shrink-0 overflow-hidden rounded-[3px] ring-1 ring-white/20 [&>svg]:block [&>svg]:size-full ${className}`} aria-hidden="true">
      <F />
    </span>
  )
}
