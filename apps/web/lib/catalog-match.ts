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
export const productKind = (d?: string | null) => (d || '').split(/[،,.:;]|\sمن\s/)[0].trim();
const kind = (d?: string | null) => (d || '').split(/[،,.:;]|\sمن\s/)[0].split(/\s+/).slice(0, 5).join(' ');
// Every product the buyer may mean, closest first (for «دقيق»: all three flours; for «دقيق مخابز»: the bakery flour first).
export function matchCatalogProducts<T extends MatchableProduct>(products: T[], ...texts: Array<string | undefined>): T[] {
  for (const text of texts) {
    if (!text || !text.trim()) continue;
    const said = new Set(words(text));
    const found: Array<{p: T; s: number; i: number; full: boolean}> = [];
    products.forEach((p, i) => {
      const name = words(p.name), type = words(kind(p.description));
      // The product itself must be named: the first word of its name («زولانا») or of its kind («دقيق»).
      if (!(name[0] && said.has(name[0])) && !(type[0] && said.has(type[0]))) return;
      found.push({p, i, full: name.every(w => said.has(w)), s: 2 * name.filter(w => said.has(w)).length + type.filter(w => said.has(w)).length});
    });
    // «زولانا خبازو» names one product in full: show that one, not every «زولانا».
    const full = found.filter(f => f.full);
    if (full.length === 1) return [full[0].p];
    if (found.length) return found.sort((a, b) => b.s - a.s || a.i - b.i).map(f => f.p);
  }
  return [];
}
export function matchCatalogProduct<T extends MatchableProduct>(products: T[], ...texts: Array<string | undefined>): T | null {
  return matchCatalogProducts(products, ...texts)[0] || null;
}
