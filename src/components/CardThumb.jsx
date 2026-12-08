import { gameById } from '../data/games.js'

// Placeholder card art (gradient per game) until real images exist.
export default function CardThumb({ card, className = '', style }) {
  const game = gameById[card.gameId]
  return (
    <div style={style}
      className={`relative aspect-[5/7] shrink-0 overflow-hidden rounded-lg bg-gradient-to-br shadow-lg shadow-black/40 ${game.gradient} ${className}`}>
      <div className="absolute inset-[6%] rounded-[4px] border border-white/30" />
      <span className="absolute bottom-[6%] left-[6%] rounded bg-black/60 px-1 text-[9px] font-bold leading-tight text-white">
        {card.rarity}
      </span>
    </div>
  )
}
