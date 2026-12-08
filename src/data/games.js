export const LANGS = {
  EN: 'English',
  JP: '日本語',
  TH: 'ไทย',
  KR: '한국어',
  CN: '中文',
  FR: 'Français',
  DE: 'Deutsch',
}

export const GAMES = [
  { id: 'onepiece', name: 'One Piece', langs: ['JP', 'EN'], hint: 'OP01-001', gradient: 'from-red-600 to-orange-400' },
  { id: 'pokemon', name: 'Pokémon', langs: ['EN', 'JP', 'TH', 'KR', 'CN'], hint: 'SV8-001', gradient: 'from-yellow-400 to-amber-600' },
  { id: 'yugioh', name: 'Yu-Gi-Oh!', langs: ['EN', 'JP', 'KR'], hint: 'LOB-EN001', gradient: 'from-purple-700 to-indigo-500' },
  { id: 'lorcana', name: 'Lorcana', langs: ['EN', 'FR', 'DE', 'JP'], hint: '1-001', gradient: 'from-sky-500 to-indigo-700' },
  { id: 'vanguard', name: 'Vanguard', langs: ['JP', 'EN', 'TH'], hint: 'DZ-BT01-001', gradient: 'from-blue-700 to-cyan-400' },
]

export const gameById = Object.fromEntries(GAMES.map((g) => [g.id, g]))
