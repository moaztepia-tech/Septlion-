import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import ts from 'typescript';
const source=await readFile(new URL('../apps/web/lib/catalog-en.ts',import.meta.url),'utf8');
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
const {catalogEnglish,hasArabic}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
test('the catalog values on the chat card read in English',()=>{
 for(const [ar,en] of [['زولانا خبازو','Zollana Khabbazo'],['زولانا أساسي','Zollana Asasi'],['دقيق القمح الكامل','Whole wheat flour'],
  ['شوال منسوج 50 كجم','50 kg woven sack'],['كيس ورقي 1 كجم · شرنك 10 × 1 كجم','1 kg paper bag · shrink pack 10 × 1 kg'],
  ['Protein 12.5% فأكثر','Protein min. 12.5%'],['Origin مصر','Origin Egypt'],['حلال','Halal'],
  ['Minimum: 20 قدماً container · 480 شوالاً · 24 t','Minimum: 20 ft container · 480 sacks · 24 t'],['2,200 شرنك (22,000 عبوة)','2,200 shrink packs (22,000 bags)'],['نحو 2,400 شوال','about 2,400 sacks']]){
  assert.equal(catalogEnglish(ar),en);assert.ok(!hasArabic(en));
 }
 assert.equal(catalogEnglish('5 containers to Mombasa'),'5 containers to Mombasa');
});
test('a buyer who writes in Arabic is answered in Arabic on an English phone',async()=>{
 assert.ok(hasArabic('7 حاويات دقيق'));assert.ok(!hasArabic('7 containers of flour'));
 const composer=await readFile(new URL('../apps/web/components/requirement-composer.tsx',import.meta.url),'utf8');
 assert.ok(composer.includes("hasArabic(firstMessage)?'ar'"));assert.ok(composer.includes('answerRequirement(before,seed,startLang)'));
});
