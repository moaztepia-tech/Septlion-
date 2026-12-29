import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {toEnglish, toFrench, homeIn, arabicLeft} from '../scripts/home-languages.mjs';
import {WORDS as ENGLISH} from '../scripts/english-words.mjs';
import {WORDS as FRENCH} from '../scripts/french-words.mjs';

const read = p => readFile(new URL('../' + p, import.meta.url), 'utf8');
const AR = /[\u0600-\u06FF]/;
const page = lang => homeIn(lang, {title: 'T', desc: 'D', head: '', feed: '', more: '<p>More</p>'});
const BOTH = {en: toEnglish, fr: toFrench};

test('the English and French homes are the Arabic home, left to right, with no Arabic left in the markup', () => {
  assert.deepEqual(Object.keys(FRENCH), Object.keys(ENGLISH));
  assert.ok(page('fr').includes('<html lang="fr" dir="ltr">') && page('fr').includes('Que vous faut-il'));
  assert.deepEqual(arabicLeft(page('fr')), []);
  const html = page('en');
  assert.ok(html.includes('<html lang="en" dir="ltr">'));
  assert.ok(html.includes('id="askForm"') && html.includes('What can we supply?'));
  assert.ok(html.includes('id="feed"') && html.includes('id="rfq"'));
  assert.ok(html.includes('src="/septlion-bridge.js"'));
  assert.deepEqual(arabicLeft(html), []);
});

test('the English home refuses to guess when the client has changed', () => {
  assert.throws(() => homeIn('en', {title: 'T', desc: 'D', head: '', feed: '', more: ''}, '<html></html>'), /Home page in another language/);
});

test('scripts written into the page still parse', async () => {
  const {Script} = await import('node:vm');
  for (const lang of ['en', 'fr']) for (const [, code] of page(lang).matchAll(/<script>([\s\S]*?)<\/script>/g)) assert.doesNotThrow(() => new Script(code));
});

test('messages of the request form are translated', async () => {
  const bridge = await read('sites/customer-client/public/septlion-bridge.js');
  const errors = [...bridge.matchAll(/throw new Error\('([^']+)'\)/g)].map(m => m[1]).filter(t => AR.test(t));
  assert.ok(errors.length > 10);
  for (const to of Object.values(BOTH)) assert.deepEqual(errors.filter(t => AR.test(to(t))), []);
});

test('every destination of the client has an English name', async () => {
  const client = await read('sites/customer-client/public/index.html');
  const rows = [...client.match(/const DEST=\[(.*?)\]\];/)[1].matchAll(/'([^']+)','([^']+)','[^']*'/g)];
  assert.ok(rows.length > 60);
  for (const to of Object.values(BOTH)) assert.deepEqual(rows.flatMap(r => [r[1], r[2]]).filter(t => AR.test(to(t))), []);
  const land = client.match(/const LAND=\{(.*?)\}/)[1], transit = client.match(/const TRANSIT=\{(.*?)\};/)[1];
  for (const to of Object.values(BOTH)) assert.deepEqual([...land.matchAll(/:'([^']+)'/g)].map(m => 'براً عبر ' + m[1]).filter(t => AR.test(to(t))), []);
  for (const to of Object.values(BOTH)) assert.deepEqual([...transit.matchAll(/:'([^']+)'/g)].map(m => 'الشحن ' + m[1] + '.').filter(t => AR.test(to(t))), []);
});

test('numbers and catalog wording', () => {
  assert.equal(toEnglish('حاوية واحدة'), '1 container');
  assert.equal(toEnglish('🇸🇦 السعودية — جدة الإسلامي'), '🇸🇦 Saudi Arabia — Jeddah Islamic Port');
  assert.equal(toEnglish('زولانا خبازو — 50 كجم'), 'Zollana Khabbazo — 50 kg');
  assert.equal(toEnglish('2,200 شرنك (22,000 عبوة)'), '2,200 shrink packs (22,000 bags)');
  assert.equal(toEnglish('من 0.60 إلى 0.65%'), '0.60–0.65%');
  assert.equal(toEnglish('نحو ٤٨٠ شوالًا'), 'about 480 sacks');
  assert.equal(toEnglish('Hello'), 'Hello');
  assert.equal(toFrench('من 0.60 إلى 0.65%'), '0,60–0,65\u00a0%');
  assert.equal(toFrench('2,200 شرنك (22,000 عبوة)'), '2\u202f200\u00a0packs (22\u202f000\u00a0sachets)');
  assert.equal(toFrench('🇸🇳 السنغال — داكار'), '🇸🇳 Sénégal — Dakar');
  // A visitor's own Arabic words stay as typed.
  assert.equal(toEnglish('أريد شحنة مستعجلة جداً'), 'أريد شحنة مستعجلة جداً');
});

test('the quotation sheet reads in English and French: terms, crossings, cities, levels and counts', async () => {
  const client = await read('sites/customer-client/public/index.html');
  const part = client.slice(client.indexOf('const LV_NAMES'), client.indexOf('const DEST=')) + client.slice(client.indexOf('const CROSS='), client.indexOf('function optsRender')) + client.slice(client.indexOf('function submitRfq'), client.indexOf('const x={id', client.indexOf('function submitRfq')));
  const texts = [...part.replace(/\/\/.*$/gm, '').matchAll(/'([^'\n]*[\u0600-\u06FF][^'\n]*)'/g)].map(m => m[1]).filter(t => !/^(التسليم في |نحمّل على شاحنتك في |نسلّم على السفينة في |النقل علينا حتى | وننهي .*|، .*| طن|الشاحنة نحو |الحاوية |عبوة|LC — .*|TT — .*)$/.test(t));
  assert.ok(texts.length > 60);
  texts.push('التسليم في المصنع، على شاحنتك', 'نحمّل على شاحنتك في مصر وننهي تخليص التصدير، والنقل وتخليص الاستيراد عليك', 'نسلّم على السفينة في مصر، والشحن البحري والتأمين عليك', '240 طن · 9,600 شوال', 'الشاحنة نحو 40 طن', 'الحاوية 24 طن', 'S2 · المتقدم', 'شاحنة (نحو 40 طن للشاحنة)');
  for (const to of Object.values(BOTH)) assert.deepEqual(texts.filter(t => AR.test(to(t))), []);
  assert.equal(toEnglish('التسليم في المصنع، على شاحنتك'), 'At the factory, on your truck');
});
