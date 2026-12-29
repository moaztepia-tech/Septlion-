import test from 'node:test';
import assert from 'node:assert/strict';
import {MARKETS} from '../scripts/market-pages.mjs';
import {demandHtaccess, demandRedirects} from '../scripts/retire-demand-pages.mjs';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';

const ts = createRequire(new URL('../apps/web/package.json', import.meta.url))('typescript');
const source = await readFile(new URL('../apps/web/lib/buyer-reply.ts', import.meta.url), 'utf8');
const js = ts.transpileModule(source, {compilerOptions: {module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022}}).outputText;
const {replyLink} = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));

const go = p => { const r = demandRedirects().find(([from]) => new RegExp(from).test(p)); return r && r[1]; };

test('the reply to a buyer links to the page of their country, or to the request page', () => {
  for (const m of MARKETS) assert.equal(replyLink(m.slug.replace(/-/g, ' ')), `https://www.septlion.com/markets/${m.slug}/`, m.slug);
  assert.equal(replyLink('Doha, Qatar, Qatar'), 'https://www.septlion.com/markets/qatar/');
  assert.equal(replyLink('Canada'), 'https://www.septlion.com/require/');
});

test('retired demand pages lead to the country page in the same language, and the rest are gone', () => {
  assert.equal(go(''), 'https://www.septlion.com/markets/');
  assert.equal(go('wheat-flour-qatar/ar/'), 'https://www.septlion.com/markets/qatar/');
  assert.equal(go('all-purpose-flour-doha-qatar-qatar/'), 'https://www.septlion.com/markets/qatar/en/');
  assert.equal(go('wheat-flour-south-sudan/'), 'https://www.septlion.com/markets/south-sudan/');
  assert.equal(go('wheat-flour-niger/'), 'https://www.septlion.com/markets/niger/');
  for (const p of ['wheat-flour-romania/', 'wheat-flour-canada', 'feed.json', 'wheat-flour-india/ar/']) assert.equal(go(p), undefined, p);
  assert.ok(demandHtaccess().trimEnd().endsWith('RewriteRule ^ - [G,L]'));
});
