// Finds the catalog product a buyer is talking about, so the composer can show it as a card.
// Arabic is normalised (diacritics, alef, ya, ta marbuta, the article) and matched by whole words.
export type MatchableProduct = {name: string};
const norm = (s: string) => s.toLowerCase()
  .replace(/[ً-ْـ]/g, '')
  .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
const words = (s: string) => norm(s).split(' ').map(w => w.replace(/^(وال|بال|فال|كال|لل|ال)(?=\S{2,})/, '')).filter(w => w.length >= 3);
export function matchCatalogProduct<T extends MatchableProduct>(products: T[], ...texts: Array<string | undefined>): T | null {
  for (const text of texts) {
    if (!text || !text.trim()) continue;
    const said = new Set(words(text));
    let best: T | null = null, score = 0;
    for (const p of products) {
      const name = words(p.name);
      if (!name.length) continue;
      const hits = name.filter(w => said.has(w)).length;
      // The first word of the name (the product itself, e.g. «دقيق», «سكر») must be among the buyer's words.
      if (!said.has(name[0])) continue;
      const s = hits / name.length + hits;
      if (s > score) { best = p; score = s; }
    }
    if (best) return best;
  }
  return null;
}
