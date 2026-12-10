import { useId } from 'react'

// Inline SVG flags (emoji flags don't render on Windows). 3:2 box, rounded by the wrapper.
// EN uses the UK flag as the symbol for the English language.
function UK() {
  const id = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 60 40" preserveAspectRatio="xMidYMid slice">
      <clipPath id={`${id}t`}><path d="M30,20 h30 v20 z v20 h-30 z h-30 v-20 z v-20 h30 z" /></clipPath>
      <rect width="60" height="40" fill="#012169" />
      <path d="M0,0 L60,40 M60,0 L0,40" stroke="#fff" strokeWidth="8" />
      <path d="M0,0 L60,40 M60,0 L0,40" clipPath={`url(#${id}t)`} stroke="#C8102E" strokeWidth="5" />
      <path d="M30,0 v40 M0,20 h60" stroke="#fff" strokeWidth="12" />
      <path d="M30,0 v40 M0,20 h60" stroke="#C8102E" strokeWidth="7" />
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
  EN: UK,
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
