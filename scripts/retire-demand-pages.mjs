// The public /demand/ pages are retired: they were written from buying posts on other sites and
// brought no request. This replaces generate-demand-pages.mjs in the release. It writes only
// deploy/demand/.htaccess, so the pages already on the server stop answering without deleting them:
//   a country we have a page for  -> that country's page, in the same language
//   the list itself               -> /markets/
//   any other country             -> 410 Gone, with the site's "page not found" page
// To bring the pages back: run generate-demand-pages.mjs in deploy-hostinger.yml again, and empty this file.
import {mkdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {marketUrl, PAGES} from './market-pages.mjs';

const SITE = 'https://www.septlion.com';
const slugOf = m => m.names.en.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** [pattern, target] in order; the longest country name wins, so "south-sudan" is not "sudan". */
export function demandRedirects() {
  const other = {'dr-congo': ['democratic-republic-of-the-congo', 'drc'], congo: ['republic-of-the-congo']};
  const rows = PAGES.flatMap(m => [...new Set([m.slug, slugOf(m), ...(other[m.slug] || [])])].map(s => [s, m])).sort((a, b) => b[0].length - a[0].length);
  const to = (m, lang) => marketUrl(m, m.langs.includes(lang) ? lang : m.langs[0]);
  return [['^(index\\.html)?$', SITE + '/markets/'], ...rows.flatMap(([s, m]) => [[`^(.+-)?${s}/ar(/.*)?$`, to(m, 'ar')], [`^(.+-)?${s}(/.*)?$`, to(m, 'en')]])];
}
export const demandHtaccess = () => ['# Written by scripts/retire-demand-pages.mjs', 'Options -Indexes', 'RewriteEngine On', 'RewriteBase /demand/',
  // Not Guinea: no page of ours covers it.
  'RewriteRule ^(.+-)?papua-new-guinea(/.*)?$ - [G,L]',
  ...demandRedirects().map(([from, to]) => `RewriteRule ${from} ${to} [R=301,L]`), 'ErrorDocument 410 /404.html', 'RewriteRule ^ - [G,L]', ''].join('\n');

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = path.resolve(process.argv[2] || 'deploy', 'demand');
  await mkdir(dir, {recursive: true});
  await writeFile(path.join(dir, '.htaccess'), demandHtaccess());
  console.log(`Demand pages retired: ${demandRedirects().length} redirect rules.`);
}
