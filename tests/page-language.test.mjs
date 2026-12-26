import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import ts from 'typescript';

const WEB = fileURLToPath(new URL('../apps/web/', import.meta.url)), ARABIC = /[\u0600-\u06FF]/;
const compiled = new Map();
/** A module of the app as a data: address, with the app modules it uses inside it. */
function load(file) {
  if (!compiled.has(file)) {
    const js = ts.transpileModule(readFileSync(file, 'utf8'), {compilerOptions: {module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022}}).outputText
      .replace(/from '(\.[^']+)'/g, (_, m) => `from '${load(path.resolve(path.dirname(file), m) + '.ts')}'`).replace(/from 'react'/, `from 'data:text/javascript,export const useEffect=()=>{},useLayoutEffect=()=>{},useState=()=>[]'`);
    compiled.set(file, 'data:text/javascript;base64,' + Buffer.from(js).toString('base64'));
  }
  return compiled.get(file);
}
const {initialPageLang, pageTranslator} = await import(load(WEB + 'lib/page-language.ts'));

/** Every Arabic text of the buyer pages and of what they are made of, with «7» in place of a value. */
function pageTexts() {
  // The team's own tools, the request chat (its own French list) and lists of names are not buyer pages.
  const OWN = /\/(ops-console|demand-link|requirement-composer|composer-draft|composer-fr|catalog-en|dial-codes|requirement-input|page-words|page-language|site-menu)\.tsx?$/;
  const queue = ['reorder', 'request', 'offer-document', 'commit', 'receive', 'my-septlion', 'requests', 'offer', 'product', 'notifications', 'documents', 'execution', 'account'].map(p => `${WEB}app/${p}/page.tsx`), seen = new Set(), texts = new Map();
  const add = (text, file) => {const t = text.replace(/\s+/g, ' ').trim(); if (ARABIC.test(t)) texts.set(t, path.relative(WEB, file));};
  /** «'نسخة ' + n + ' جاهزة'» is one text for the visitor. */
  const joined = node => {
    if (ts.isStringLiteralLike(node)) return [node.text];
    if (ts.isParenthesizedExpression(node)) return joined(node.expression);
    if (ts.isConditionalExpression(node)) return [...joined(node.whenTrue), ...joined(node.whenFalse)];
    if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) return joined(node.left).flatMap(a => joined(node.right).map(b => a + b));
    return ['7'];
  };
  while (queue.length) {
    const file = queue.pop();
    if (seen.has(file) || OWN.test(file)) continue;
    seen.add(file);
    const tree = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.ES2022, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    (function walk(node) {
      if (ts.isImportDeclaration(node)) {
        const found = ['.tsx', '.ts'].map(e => path.resolve(path.dirname(file), node.moduleSpecifier.text) + e).find(existsSync);
        if (node.moduleSpecifier.text.startsWith('.') && found) queue.push(found);
        return;
      }
      if (ts.isCallExpression(node) && ['t', 'say'].includes(node.expression.getText(tree))) return; // has its languages beside it
      if (ts.isJsxText(node)) return add(node.text, file);
      if (ts.isStringLiteralLike(node)) return add(node.text, file);
      if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
        const whole = joined(node); if (whole.some(t => ARABIC.test(t))) {whole.forEach(t => add(t, file)); return;}
      }
      ts.forEachChild(node, walk);
    })(tree);
  }
  return texts;
}
test('every text of the buyer pages has its English and its French', () => {
  const texts = pageTexts();
  assert.ok(texts.size > 300, 'read ' + texts.size);
  for (const lang of ['en', 'fr']) {
    const say = pageTranslator(lang), ignored = /^([٠-٩]+|[۰-۹]+|مرحباً SEPTLION،|عرض سعر سبتليون|ع|العربية)$/;
    assert.deepEqual([...texts].filter(([t]) => !ignored.test(t) && ARABIC.test(say(t))).map(([t, f]) => f + ': ' + t), [], lang);
  }
});
test('values keep their numbers, names and a visitor\'s own words', () => {
  const en = pageTranslator('en'), fr = pageTranslator('fr');
  assert.equal(en('قبول النسخة 2 وتثبيت الطلب'), 'Accept version 2 and order');
  assert.equal(fr('قبول النسخة 2 وتثبيت الطلب'), 'Accepter la version 2 et commander');
  assert.equal(en(' متابعة الطلب ←'), ' Continue ←');
  assert.equal(fr('1 حاوية · CFR · بورتسودان'), '1 conteneur · CFR · Port-Soudan');
  assert.equal(en('7 حاويات'), '7 containers');
  assert.equal(en('شركة النيل للأغذية'), 'شركة النيل للأغذية');
  assert.equal(fr('SPT-2026-1'), 'SPT-2026-1');
});
test('a page opens in the language of the visitor', () => {
  const from = (referrer, device = 'en-US', saved = null, search = '') => initialPageLang(search, referrer, [device], saved);
  assert.equal(from('', 'ar-EG'), 'ar');
  assert.equal(from('', 'fr-SN'), 'fr');
  assert.equal(from('', 'en-SD'), 'ar');
  assert.equal(from(''), 'en');
  assert.equal(from('https://www.septlion.com/fr/', 'ar'), 'fr');
  assert.equal(from('https://www.septlion.com/markets/kenya/ar/'), 'ar');
  assert.equal(from('https://www.septlion.com/about/fr/', 'ar', 'en'), 'en');
  assert.equal(from('https://www.septlion.com/fr/', 'ar', 'en', '?lang=ar'), 'ar');
  assert.equal(from('https://example.com/fr/', 'ar'), 'ar');
});
