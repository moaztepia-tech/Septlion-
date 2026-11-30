import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import ts from 'typescript';
const source=await readFile(new URL('../apps/web/lib/catalog-match.ts',import.meta.url),'utf8');
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
const {matchCatalogProduct,matchCatalogProducts}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
const P=[{name:'دقيق قمح للمخابز'},{name:'دقيق قمح متعدد الاستخدامات'},{name:'سكر أبيض ICUMSA 45'},{name:'زيت عباد الشمس'}];
test('the buyer\'s words find the catalog product, Arabic spelling forgiven',()=>{
 assert.equal(matchCatalogProduct(P,'عندكم سكر؟')?.name,'سكر أبيض ICUMSA 45');
 assert.equal(matchCatalogProduct(P,'ابغى دقيق ٣ كونتينر للمخابز')?.name,'دقيق قمح للمخابز');
 assert.equal(matchCatalogProduct(P,'أحتاج الزيت')?.name,'زيت عباد الشمس');
 assert.equal(matchCatalogProduct(P,'السُّكَّر')?.name,'سكر أبيض ICUMSA 45');
});
test('no card for words that only share a detail, or for products we do not list',()=>{
 assert.equal(matchCatalogProduct(P,'أبيض'),null);
 assert.equal(matchCatalogProduct(P,'أحتاج أرز بسمتي'),null);
 assert.equal(matchCatalogProduct(P,'',undefined),null);
 assert.equal(matchCatalogProduct([], 'سكر'),null);
});
test('the extracted product is tried before the buyer\'s last message',()=>{
 assert.equal(matchCatalogProduct(P,'زيت عباد الشمس','عندكم سكر؟')?.name,'زيت عباد الشمس');
 assert.equal(matchCatalogProduct(P,'أرز','عندكم سكر؟')?.name,'سكر أبيض ICUMSA 45');
});
test('buyers who name the goods, not the brand, see the closest product',()=>{
 const Z=[{name:'زولانا أساسي',description:'دقيق القمح متعدد الاستخدامات من ZOLLANA، للطهي والخبز.'},{name:'زولانا خبازو',description:'دقيق القمح للمخابز من ZOLLANA، للخبز والمخبوزات.'},{name:'زولانا كامل',description:'دقيق القمح الكامل من ZOLLANA، للخبز الكامل.'}];
 assert.equal(matchCatalogProduct(Z,'ابغى دقيق ٣ كونتينر')?.name,'زولانا أساسي');
 assert.equal(matchCatalogProduct(Z,'عندكم دقيق مخابز؟')?.name,'زولانا خبازو');
 assert.equal(matchCatalogProduct(Z,'دقيق قمح كامل')?.name,'زولانا كامل');
 assert.equal(matchCatalogProduct(Z,'زولانا خبازو')?.name,'زولانا خبازو');
 assert.equal(matchCatalogProduct(Z,'أحتاج خبز'),null);
 assert.equal(matchCatalogProduct(Z,'أحتاج سكر'),null);
});
test('a general word shows every matching product, the closest first',async()=>{
 const {matchCatalogProducts}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
 const Z=[{name:'زولانا أساسي',description:'دقيق القمح متعدد الاستخدامات من ZOLLANA'},{name:'زولانا خبازو',description:'دقيق القمح للمخابز من ZOLLANA'},{name:'زولانا كامل',description:'دقيق القمح الكامل من ZOLLANA'},{name:'زيت عباد الشمس'}];
 assert.deepEqual(matchCatalogProducts(Z,'ابغى دقيق').map(p=>p.name),['زولانا أساسي','زولانا خبازو','زولانا كامل']);
 assert.deepEqual(matchCatalogProducts(Z,'دقيق مخابز').map(p=>p.name),['زولانا خبازو','زولانا أساسي','زولانا كامل']);
 assert.deepEqual(matchCatalogProducts(Z,'سكر'),[]);
});

test('a product named in full is the only match',()=>{
 const Z=[{name:'زولانا أساسي',description:'دقيق القمح متعدد الاستخدامات من ZOLLANA'},{name:'زولانا خبازو',description:'دقيق القمح للمخابز من ZOLLANA'},{name:'زولانا كامل',description:'دقيق القمح الكامل من ZOLLANA'}];
 assert.deepEqual(matchCatalogProducts(Z,'زولانا خبازو').map(p=>p.name),['زولانا خبازو']);
 assert.equal(matchCatalogProducts(Z,'زولانا').length,3);
});
