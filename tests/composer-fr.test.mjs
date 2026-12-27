import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import ts from 'typescript';
import {siteMenu as staticMenu} from '../scripts/site-menu.mjs';

const read = f => readFile(new URL('../apps/web/' + f, import.meta.url), 'utf8');
const compile = s => ts.transpileModule(s, {compilerOptions: {module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022}}).outputText;
const url = s => 'data:text/javascript;base64,' + Buffer.from(s).toString('base64');
const frUrl = url(compile(await read('lib/composer-fr.ts')));
const {FRENCH_KEYS, say} = await import(frUrl);
const {extractRequirement} = await import(url(compile(await read('lib/requirement-input.ts'))));
const {siteMenu} = await import(url(compile(await read('lib/site-menu.ts'))));
const {DIAL, dialFor, dialTooShort, joinDial, splitDial} = await import(url(compile(await read('lib/dial-codes.ts'))));

/** Every English text the chat hands to t(arabic, english) or say(lang, arabic, english), read from the code. */
function englishTexts(source, name) {
  const file = ts.createSourceFile(name, source, ts.ScriptTarget.ES2022, true, name.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS), found = [];
  const literals = n => ts.isStringLiteralLike(n) ? [n.text] : ts.isConditionalExpression(n) ? [...literals(n.whenTrue), ...literals(n.whenFalse)] : ts.isParenthesizedExpression(n) ? literals(n.expression) : [];
  (function walk(node) {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
      const at = {t: 1, say: 2}[node.expression.text];
      if (at && node.arguments.length === at + 1) found.push(...literals(node.arguments[at]));
    }
    ts.forEachChild(node, walk);
  })(file);
  return found;
}
test('every text of the request chat has its French', async () => {
  const used = [];
  for (const f of ['components/requirement-composer.tsx', 'components/supply-plan.tsx', 'lib/composer-draft.ts']) used.push(...englishTexts(await read(f), f));
  assert.ok(used.length > 100, 'read ' + used.length);
  assert.deepEqual([...new Set(used)].filter(x => x && !FRENCH_KEYS.includes(x)), []);
  assert.equal(say('fr', 'المنتج', 'Product'), 'Produit');
  assert.equal(say('en', 'المنتج', 'Product'), 'Product');
  assert.equal(say('ar', 'المنتج', 'Product'), 'المنتج');
});
test('a French sentence fills the same fields, with the names the team already uses', () => {
  assert.deepEqual(extractRequirement('5 conteneurs de farine boulangère vers Dakar, sacs de 50 kg, CIF'), {product: 'Wheat Flour', destination: 'dakar', quantity: '5 FCL', packing: '50kg', application: 'Bakery', incoterm: 'CIF'});
  assert.equal(extractRequirement('40 tonnes de sucre pour la Côte d’Ivoire').destination, "cote d'ivoire");
  assert.equal(extractRequirement('Soudan du Sud').destination, 'south sudan');
  assert.equal(extractRequirement('Port-Soudan').destination, 'port sudan');
  assert.equal(extractRequirement('Je veux un conteneur de riz au Bénin').quantity, '1 FCL');
  assert.equal(extractRequirement('par lettre de crédit').payment, 'L/C');
  assert.equal(extractRequirement('farine de blé complète').product, 'Whole Wheat Flour');
  assert.equal(extractRequirement('Guinée équatoriale').destination, 'equatorial guinea');
});
test('the platform shows the same menu as the static pages', () => {
  for (const lang of ['ar', 'en', 'fr']) assert.deepEqual(siteMenu(lang).map(({label, href}) => ({label, href})), staticMenu(lang).map(({label, href}) => ({label, href})));
});
test('the country code follows the destination or the time zone', () => {
  for (const [place, code] of [['dakar', '+221'], ["cote d'ivoire", '+225'], ['nigeria', '+234'], ['niger', '+227'], ['south sudan', '+211'], ['بورتسودان', '+249'], ['Africa/Dar_es_Salaam', '+255'], ['Somalia', '+252'], ['Mars', '']]) assert.equal(dialFor(place), code, place);
});
test('a WhatsApp number keeps its own country code, however it is written', () => {
  // The field shows only the part after the code, so each key press goes back through joinDial.
  const type = (code, text) => {
    let full = code;
    for (const key of text) {const [c, local] = splitDial(full); full = joinDial(c, local + key);}
    return full;
  };
  for (const [code, text, want] of [
    ['+249', '912345678', '+249912345678'], ['+249', '0912345678', '+249912345678'],
    ['+249', '+254712345678', '+254712345678'], ['+249', '00254712345678', '+254712345678'], ['+249', '254712345678', '+254712345678'],
    ['+249', '249912345678', '+249912345678'], ['+221', '+2250701020304', '+2250701020304'], ['+225', '0701020304', '+2250701020304'],
    ['+249', '+447911123456', '+447911123456'], ['+249', '+27821234567', '+27821234567'], ['', '256772123456', '+256772123456'], ['+1', '4155550100', '+14155550100'],
  ]) {
    assert.equal(type(code, text), want, text + ' typed after ' + code);
    assert.equal(joinDial(code, text), want, text + ' pasted after ' + code);
    assert.equal(dialTooShort(want), false, want);
  }
  assert.equal(joinDial('+254', '712345678'), '+254712345678', 'another country picked in the list');
  assert.ok(dialTooShort('+2499123') && dialTooShort('+254'));
  // Codes never start with one another, so the first match while typing is the right country.
  const codes = DIAL.map(([c]) => c);
  assert.deepEqual(codes.filter(c => codes.some(o => o !== c && o.startsWith(c))), []);
});
