// Links that open marketplace search pages in a new tab, so the user sees prices on the
// marketplace itself (no scraping, no API). Only One Piece for now.
//
// eBay: sold + completed listings ("last sold"), one link per grade.
// SNKRDUNK: English site; Japanese site for JP cards (prices in yen).
// PriceCharting: free price pages with Ungraded / Grade 9 / PSA 10 columns.

const ebaySold = (q) =>
  `https://www.ebay.com/sch/i.html?_nkw=${encodeURIComponent(q)}&LH_Sold=1&LH_Complete=1&_sop=13`

function onePieceQuery(card) {
  const parts = [card.code]
  if (/parallel|alt/i.test(card.variant ?? '')) parts.push('Parallel')
  if (card.lang === 'JP') parts.push('Japanese')
  if (card.lang === 'CN') parts.push('Chinese')
  return parts.join(' ')
}

export function marketLinks(card) {
  if (!card || card.gameId !== 'onepiece' || !card.code) return []
  const q = onePieceQuery(card)
  return [
    {
      group: 'eBay · ขายได้จริง (last sold)',
      links: [
        { label: 'Raw', href: ebaySold(`${q} -PSA -BGS -CGC -graded`) },
        { label: 'PSA 10', href: ebaySold(`${q} PSA 10`) },
        { label: 'PSA 9', href: ebaySold(`${q} PSA 9`) },
      ],
    },
    {
      group: 'ราคาอ้างอิงอื่น',
      links: [
        card.lang === 'JP'
          ? { label: 'SNKRDUNK (JP)', href: `https://snkrdunk.com/search?keyword=${encodeURIComponent(card.code)}` }
          : { label: 'SNKRDUNK', href: `https://snkrdunk.com/en/search/result?keyword=${encodeURIComponent(card.code)}` },
        { label: 'PriceCharting', href: `https://www.pricecharting.com/search-products?q=${encodeURIComponent(q)}&type=prices` },
      ],
    },
  ]
}
