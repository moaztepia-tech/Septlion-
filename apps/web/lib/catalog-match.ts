// Finds the catalog product a buyer is talking about, so the composer can show it as a card.
// Buyers name the goods («دقيق», «دقيق للمخابز»), not always the brand («زولانا خبازو»), so a
// product is known by its name and by the opening words of its description («دقيق القمح للمخابز من …»).
// Arabic is normalised (diacritics, alef, ya, ta marbuta, the article) and matched by whole words.
export type MatchableProduct = {name: string; description?: string | null};
const norm = (s: string) => s.toLowerCase()
  .replace(/[ً-ْـ]/g, '')
  .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
const words = (s: string) => norm(s).split(' ').map(w => w.replace(/^(وال|بال|فال|كال|لل|ال)(?=\S{2,})/, '')).filter(w => w.length >= 3);
// «دقيق القمح للمخابز من ZOLLANA، للخبز…» → «دقيق القمح للمخابز»
const kind = (d?: string | null) => (d || '').split(/[،,.:;]|\sمن\s/)[0].split(/\s+/).slice(0, 5).join(' ');
export function matchCatalogProduct<T extends MatchableProduct>(products: T[], ...texts: Array<string | undefined>): T | null {
  for (const text of texts) {
    if (!text || !text.trim()) continue;
    const said = new Set(words(text));
    let best: T | null = null, score = 0;
    for (const p of products) {
      const name = words(p.name), type = words(kind(p.description));
      // The product itself must be named: the first word of its name («زولانا») or of its kind («دقيق»).
      if (!(name[0] && said.has(name[0])) && !(type[0] && said.has(type[0]))) continue;
      const s = 2 * name.filter(w => said.has(w)).length + type.filter(w => said.has(w)).length;
      if (s > score) { best = p; score = s; }
    }
    if (best) return best;
  }
  return null;
}
