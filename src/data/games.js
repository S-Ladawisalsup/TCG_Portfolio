export const LANGS = {
  EN: 'English',
  JP: '日本語',
  TH: 'ไทย',
  KR: '한국어',
  CN: '中文',
  FR: 'Français',
  DE: 'Deutsch',
}

// `art`: background for the game picker — artwork from each franchise's anime, not card scans.
// Anime banners: AniList CDN (s4.anilist.co). Lorcana (Disney, no anime): Mickey in
// Steamboat Willie (1928), public domain since 2024, via Wikimedia Commons.
// Artwork © its respective owners.
const ANILIST = 'https://s4.anilist.co/file/anilistcdn/media/anime/banner/'
export const GAMES = [
  {
    id: 'onepiece', name: 'One Piece', langs: ['JP', 'EN', 'CN'], hint: 'OP01-001', gradient: 'from-red-600 to-orange-400',
    art: { src: `${ANILIST}21-wf37VakJmZqs.jpg`, position: '32% center', credit: 'One Piece (TV, 1999) — AniList banner' },
  },
  {
    id: 'pokemon', name: 'Pokémon', langs: ['EN', 'JP', 'TH', 'KR', 'CN'], hint: 'SV8-001', gradient: 'from-yellow-400 to-amber-600',
    art: { src: `${ANILIST}527-69bO9vmmewWm.jpg`, position: '50% 40%', credit: 'Pokémon (TV, 1997) — AniList banner' },
  },
  {
    id: 'yugioh', name: 'Yu-Gi-Oh!', langs: ['EN', 'JP', 'KR'], hint: 'LOB-EN001', gradient: 'from-purple-700 to-indigo-500',
    art: { src: `${ANILIST}481-Myzi3sutiRyp.jpg`, position: '50% center', credit: 'Yu-Gi-Oh! Duel Monsters (TV, 2000) — AniList banner' },
  },
  {
    id: 'lorcana', name: 'Lorcana', langs: ['EN', 'FR', 'DE', 'JP'], hint: '1-001', gradient: 'from-sky-500 to-indigo-700',
    art: { src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/50/Mickey_Mouse_-_Steamboat_Willie_%281928%29.jpg/960px-Mickey_Mouse_-_Steamboat_Willie_%281928%29.jpg', position: '58% 38%', credit: 'Steamboat Willie (1928), public domain — Wikimedia Commons' },
  },
  {
    id: 'vanguard', name: 'Vanguard', langs: ['JP', 'EN', 'TH'], hint: 'DZ-BT01-001', gradient: 'from-blue-700 to-cyan-400',
    art: { src: `${ANILIST}9539-cbmKfF6VCMgm.jpg`, position: '45% 35%', credit: 'Cardfight!! Vanguard (TV, 2011) — AniList banner' },
  },
]

export const gameById = Object.fromEntries(GAMES.map((g) => [g.id, g]))
