// The one menu of the public site: the same six places, in the same order, on every page and in
// every language. The customer client, the static pages and their footers all take it from here.
const LABELS = {
  ar: ['الرئيسية', 'المنتجات', 'الدول', 'الأدلة', 'من نحن', 'طلباتي'],
  en: ['Home', 'Products', 'Countries', 'Guides', 'About us', 'My requests'],
  fr: ['Accueil', 'Produits', 'Pays', 'Guides', 'Qui sommes-nous', 'Mes demandes'],
  pt: ['Início', 'Produtos', 'Países', 'Guias', 'Sobre nós', 'Os meus pedidos'],
};
const KEYS = ['home', 'products', 'countries', 'guides', 'about', 'orders'];
const ICONS = {
  home: 'm3 10 9-7 9 7v10h-6v-6H9v6H3z', products: 'M7 4h10l1 16H6zM9 9h6M9 13h6',
  countries: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  guides: 'M5 4h14v16H5zM9 9h6M9 13h6M9 17h3', about: 'M4 20V6l8-3 8 3v14M9 20v-5h6v5M9 9h1M14 9h1',
  orders: 'M7 4h10l2 3v13H5V7zM5 7h14M9 11h6M9 15h4',
};
/** Pages exist in Arabic, English and French; Portuguese country pages use the English ones. */
const page = lang => ['ar', 'en', 'fr'].includes(lang) ? lang : 'en';
export const homePath = lang => ({ar: '/', en: '/en/', fr: '/fr/'})[page(lang)];
export const countriesPath = lang => ({ar: '/markets/ar/', en: '/markets/', fr: '/markets/fr/'})[page(lang)];
export const guidesPath = lang => ({ar: '/guides/', en: '/guides/en/', fr: '/guides/fr/'})[page(lang)];
const aboutPath = lang => ({ar: '/about/', en: '/about/en/', fr: '/about/fr/'})[page(lang)];

/** @returns {{key: string, label: string, href: string}[]} */
export function siteMenu(lang) {
  const home = homePath(lang), href = {home, products: home + '#discover', countries: countriesPath(lang), guides: guidesPath(lang), about: aboutPath(lang), orders: home + '#orders'};
  return KEYS.map((key, i) => ({key, label: (LABELS[lang] || LABELS.en)[i], href: href[key]}));
}

const LANGUAGES = [['ar', 'ع', 'العربية'], ['en', 'EN', 'English'], ['fr', 'FR', 'Français']];
/** The same menu inside the customer client's side panel, with the other two languages beside the close button. */
export function homeMenu(html, lang) {
  const screen = {home: 'home', products: 'discover', orders: 'orders'};
  const items = siteMenu(lang).map(({key, label, href}) => {
    const inner = `<span class="tm-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[key]}"/></svg></span><span class="tm-tx"><b>${label}</b></span>`;
    return screen[key] ? `<button type="button" role="menuitem" data-go="${screen[key]}">${inner}</button>` : `<a role="menuitem" href="${href}">${inner}</a>`;
  }).join('\n    ');
  const list = /(<div class="tm-list" role="menu">)[\s\S]*?(\n  <\/div><\/nav><\/div>)/g, old = '<a class="tm-lang" href="/en/" lang="en" aria-label="English">EN</a>';
  if ((html.match(list) || []).length !== 1 || html.split(old).length !== 2) throw new Error('Home page: the side menu was not found exactly once');
  const switches = LANGUAGES.filter(([l]) => l !== lang).map(([l, short, name]) => `<a class="tm-lang" href="${homePath(l)}" lang="${l}" hreflang="${l}" aria-label="${name}" onclick="try{sessionStorage.setItem('septlion_lang','${l}')}catch(e){}">${short}</a>`).join('');
  return html.replace(list, (_, a, z) => `${a}\n    ${items}${z}`).replace(old, () => switches);
}
