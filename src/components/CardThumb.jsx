import { useState } from 'react'
import { gameById } from '../data/games.js'

// The official card sites send `Cross-Origin-Resource-Policy: same-site`, so browsers
// refuse to show their images on other sites. images.weserv.nl (open-source image
// proxy/cache) fetches them server-side, serves them cross-origin, and resizes them
// (≈10 KB thumbnails instead of ≈150 KB PNGs). CN images (windoent) are resized the same way.
const PROXIED_HOSTS = /(^|\.)(onepiece-cardgame\.com|source\.windoent\.com|img\.yugipedia\.com|www\.takaratomy\.co\.jp)$/

export function imageSrc(url, width) {
  if (!url) return null
  try {
    if (PROXIED_HOSTS.test(new URL(url).hostname)) {
      return `https://images.weserv.nl/?url=${encodeURIComponent(url)}&w=${width}&output=webp`
    }
  } catch {
    /* not a URL */
  }
  return url
}

// Real card image when available; gradient placeholder otherwise (or if the image fails).
// Positioning (absolute, rotate…) belongs on a wrapper — this element is always `relative`.
export default function CardThumb({ card, className = '', size = 'thumb' }) {
  const [failedSrc, setFailedSrc] = useState(null)
  const [loadedSrc, setLoadedSrc] = useState(null)
  const game = gameById[card?.gameId]
  const raw = size === 'large' && card?.imageUrlLarge ? card.imageUrlLarge : card?.imageUrl
  const src = imageSrc(raw, size === 'large' ? 600 : 200)
  const showImage = src && failedSrc !== src
  return (
    <div
      className={`relative aspect-[5/7] shrink-0 overflow-hidden rounded-lg shadow-lg shadow-black/40 ${
        showImage ? `bg-neutral-800 ${loadedSrc === src ? '' : 'animate-pulse'}` : `bg-gradient-to-br ${game?.gradient ?? 'from-neutral-600 to-neutral-800'}`
      } ${className}`}>
      {showImage ? (
        <img src={src} alt={card.name ?? card.code} loading={size === 'large' ? 'eager' : 'lazy'} decoding="async"
          referrerPolicy="no-referrer" onError={() => setFailedSrc(src)} onLoad={() => setLoadedSrc(src)}
          className="absolute inset-0 size-full object-cover" />
      ) : (
        <>
          <div className="absolute inset-[6%] rounded-[4px] border border-white/30" />
          <span className="absolute bottom-[6%] left-[6%] rounded bg-black/60 px-1 text-[9px] font-bold leading-tight text-white">
            {card?.rarityShort ?? card?.rarity ?? '?'}
          </span>
        </>
      )}
    </div>
  )
}
