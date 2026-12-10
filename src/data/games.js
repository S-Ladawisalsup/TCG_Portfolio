export const LANGS = {
  EN: 'English',
  JP: '日本語',
  TH: 'ไทย',
  KR: '한국어',
  CN: '中文',
  FR: 'Français',
  DE: 'Deutsch',
}

// `art`: background for the game picker — a well-known card's artwork, hotlinked from
// public card-image CDNs (TCGplayer, pokemontcg.io, YGOPRODeck, Lorcast). Artwork © its owners.
export const GAMES = [
  {
    id: 'onepiece', name: 'One Piece', langs: ['JP', 'EN'], hint: 'OP01-001', gradient: 'from-red-600 to-orange-400',
    // top crop: card scans carry a "SAMPLE" watermark across the middle
    art: { src: 'https://tcgplayer-cdn.tcgplayer.com/product/530122_400w.jpg', position: 'center 0%', credit: 'Monkey.D.Luffy OP05-119 (Alternate Art)' },
  },
  {
    id: 'pokemon', name: 'Pokémon', langs: ['EN', 'JP', 'TH', 'KR', 'CN'], hint: 'SV8-001', gradient: 'from-yellow-400 to-amber-600',
    art: { src: 'https://images.pokemontcg.io/base1/58.png', position: 'center 28%', credit: 'Pikachu (Base Set 58)' },
  },
  {
    id: 'yugioh', name: 'Yu-Gi-Oh!', langs: ['EN', 'JP', 'KR'], hint: 'LOB-EN001', gradient: 'from-purple-700 to-indigo-500',
    art: { src: 'https://images.ygoprodeck.com/images/cards_cropped/46986414.jpg', position: 'center 30%', credit: 'Dark Magician' },
  },
  {
    id: 'lorcana', name: 'Lorcana', langs: ['EN', 'FR', 'DE', 'JP'], hint: '1-001', gradient: 'from-sky-500 to-indigo-700',
    art: { src: 'https://cards.lorcast.io/card/digital/normal/crd_e74ef94562b9440e8dd95ada098728d6.avif?1709690747', position: 'center 28%', credit: 'Mickey Mouse – Brave Little Tailor' },
  },
  {
    id: 'vanguard', name: 'Vanguard', langs: ['JP', 'EN', 'TH'], hint: 'DZ-BT01-001', gradient: 'from-blue-700 to-cyan-400',
    art: { src: 'https://tcgplayer-cdn.tcgplayer.com/product/694078_400w.jpg', position: 'center 30%', credit: 'Blaster Blade' },
  },
]

export const gameById = Object.fromEntries(GAMES.map((g) => [g.id, g]))
