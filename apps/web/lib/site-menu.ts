import type {Lang} from './composer-fr';
// The site's one menu, for the platform's pages. Same places, order and words as
// scripts/site-menu.mjs, which writes it into the home and the static pages
// (tests/site-menu.test.mjs compares the two).
const LABELS: Record<Lang, string[]> = {
  ar: ['الرئيسية', 'المنتجات', 'الدول', 'الأدلة', 'من نحن', 'طلباتي'],
  en: ['Home', 'Products', 'Countries', 'Guides', 'About us', 'My requests'],
  fr: ['Accueil', 'Produits', 'Pays', 'Guides', 'Qui sommes-nous', 'Mes demandes'],
};
const HREFS: Record<Lang, string[]> = {
  ar: ['/', '/#discover', '/markets/ar/', '/guides/', '/about/', '/#orders'],
  en: ['/en/', '/en/#discover', '/markets/', '/guides/en/', '/about/en/', '/en/#orders'],
  fr: ['/fr/', '/fr/#discover', '/markets/fr/', '/guides/fr/', '/about/fr/', '/fr/#orders'],
};
export const SITE_ICONS = ['m3 10 9-7 9 7v10h-6v-6H9v6H3z', 'M7 4h10l1 16H6zM9 9h6M9 13h6', 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18', 'M5 4h14v16H5zM9 9h6M9 13h6M9 17h3', 'M4 20V6l8-3 8 3v14M9 20v-5h6v5M9 9h1M14 9h1', 'M7 4h10l2 3v13H5V7zM5 7h14M9 11h6M9 15h4'];
export const siteMenu = (lang: Lang) => LABELS[lang].map((label, i) => ({label, href: HREFS[lang][i], icon: SITE_ICONS[i]}));
export const LANGUAGES: [Lang, string, string][] = [['ar', 'ع', 'العربية'], ['en', 'EN', 'English'], ['fr', 'FR', 'Français']];
