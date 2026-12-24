import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import ts from 'typescript';
const source=await readFile(new URL('../supabase/functions/track-visit/visit.ts',import.meta.url),'utf8');
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
const m=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
const index=await readFile(new URL('../supabase/functions/track-visit/index.ts',import.meta.url),'utf8');
const sql=await readFile(new URL('../supabase/migrations/20261124010000_site_visit_counter.sql',import.meta.url),'utf8');

test('paths keep only the page, never query strings or odd input',()=>{
 assert.equal(m.cleanPath('/'),'/');
 assert.equal(m.cleanPath('/discover/?email=a@b.c#x'),'/discover');
 assert.equal(m.cleanPath('/demand/wheat-flour-japan/'),'/demand/wheat-flour-japan');
 assert.equal(m.cleanPath('https://evil.example/'),null);
 assert.equal(m.cleanPath('/<script>'),null);
 assert.equal(m.cleanPath('/'+'a'.repeat(300)),null);
});
test('referrer keeps only the outside site name',()=>{
 assert.equal(m.cleanReferrer('https://www.google.com/search?q=flour'),'google.com');
 assert.equal(m.cleanReferrer('https://www.septlion.com/discover'),null);
 assert.equal(m.cleanReferrer('javascript:alert(1)'),null);
 assert.equal(m.cleanReferrer(''),null);
});
test('bots are not counted; devices and countries are read safely',()=>{
 assert.ok(m.isBot('Googlebot/2.1'));assert.ok(m.isBot(''));
 assert.ok(!m.isBot('Mozilla/5.0 (Linux; Android 10; K) Chrome/155.0 Mobile Safari/537.36'));
 assert.equal(m.deviceOf('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) Mobile'),'mobile');
 assert.equal(m.deviceOf('Mozilla/5.0 (Windows NT 10.0; Win64; x64)'),'desktop');
 assert.equal(m.countryOf(new Headers({'cf-ipcountry':'eg'})),'EG');
 assert.equal(m.countryOf(new Headers({'cf-ipcountry':'XX'})),null);
 assert.equal(m.countryOf(new Headers()),null);
});
test('no IP address or cookie is stored, and only septlion.com is accepted',()=>{
 assert.ok(!/insert\([^)]*\bip\b/.test(index));
 assert.match(index,/SHA-256/);
 assert.ok(!/cookie/i.test(index.replace(/No cookies/i,'')));
 assert.match(index,/if \(!allowed\.has\(origin\)\)/);
 assert.ok(!/\bip\b/.test(sql.replace(/IP address/g,'')),'table has no ip column');
 assert.match(sql,/revoke all on core\."SiteVisit" from anon, authenticated/);
 assert.match(sql,/revoke all on function core\.site_visit_stats\(\) from public, anon, authenticated/);
});

const tz=await readFile(new URL('../supabase/functions/track-visit/tz-country.ts',import.meta.url),'utf8');
const tzJs=ts.transpileModule(tz,{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
const {TZ_COUNTRY}=await import('data:text/javascript;base64,'+Buffer.from(tzJs).toString('base64'));
const details=await readFile(new URL('../supabase/migrations/20261202010000_site_visit_details.sql',import.meta.url),'utf8');
test('country and city come from the header, or else from the browser time zone',()=>{
 assert.equal(m.countryOf(new Headers(),'Africa/Khartoum',TZ_COUNTRY),'SD');
 assert.equal(m.countryOf(new Headers(),'Asia/Riyadh',TZ_COUNTRY),'SA');
 assert.equal(m.countryOf(new Headers(),'Asia/Calcutta',TZ_COUNTRY),'IN');
 assert.equal(m.countryOf(new Headers({'cf-ipcountry':'EG'}),'Asia/Dubai',TZ_COUNTRY),'EG');
 assert.equal(m.countryOf(new Headers(),'Not/A_Zone',TZ_COUNTRY),null);
 assert.equal(m.countryOf(new Headers(),'<x>',TZ_COUNTRY),null);
 assert.equal(m.cityOf(new Headers(),'America/New_York'),'New York');
 assert.equal(m.cityOf(new Headers({'cf-ipcity':'Shubr%C4%81'}),'Africa/Cairo'),'Shubrā');
 assert.equal(m.cityOf(new Headers(),''),null);
});
test('language, source, seconds, system and browser are cleaned',()=>{
 assert.equal(m.cleanLang('ar-SD'),'ar-SD');assert.equal(m.cleanLang('<b>'),null);
 assert.equal(m.cleanSource('LinkedIn'),'linkedin');assert.equal(m.cleanSource('a b'),null);assert.equal(m.cleanSource(''),null);
 assert.equal(m.cleanSeconds(42.4),42);assert.equal(m.cleanSeconds(-1),null);assert.equal(m.cleanSeconds(1e9),14400);assert.equal(m.cleanSeconds('x'),null);
 assert.equal(m.osOf('Mozilla/5.0 (Linux; Android 10; K) Chrome/158.0 Mobile Safari/537.36'),'Android');
 assert.equal(m.osOf('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)'),'iOS');
 assert.equal(m.browserOf('Mozilla/5.0 (Windows NT 10.0) Chrome/150.0 Safari/537.36 Edg/150.0'),'Edge');
 assert.equal(m.browserOf('Mozilla/5.0 (iPhone) Version/18.0 Mobile/15E148 Safari/604.1'),'Safari');
});
test('visitor details stay private: no IP column and only the team service can read them',()=>{
 assert.ok(!/\bip\b/i.test(details.replace(/IP address/g,'')));
 assert.match(details,/revoke all on function core\.site_visit_today\(date\) from public, anon, authenticated/);
 assert.match(index,/TZ_COUNTRY/);
});

const stronger=await readFile(new URL('../supabase/migrations/20261202020000_site_visit_stronger.sql',import.meta.url),'utf8');
const bridgeJs=await readFile(new URL('../sites/customer-client/public/septlion-bridge.js',import.meta.url),'utf8');
const beacon=await readFile(new URL('../apps/web/components/visit-beacon.tsx',import.meta.url),'utf8');
test('returning-visitor id, scroll, clicked labels and request reference are cleaned',()=>{
 assert.equal(m.cleanUid('a1b2c3d4e5f6g7h8i9j0'),'a1b2c3d4e5f6g7h8i9j0');
 assert.equal(m.cleanUid('short'),null);assert.equal(m.cleanUid('<script>alert(1)</script>xx'),null);
 assert.equal(m.cleanScroll(140),100);assert.equal(m.cleanScroll(-3),null);
 assert.equal(m.cleanLabel('  ابدأ   طلب هذا المنتج '),'ابدأ طلب هذا المنتج');
 assert.equal(m.cleanLabel('Call +249912345678'),'Call +…');
 assert.equal(m.cleanLabel('x'.repeat(100)).length,60);assert.equal(m.cleanLabel(''),null);
 assert.equal(m.cleanRef('SL-2026-0042'),'SL-2026-0042');assert.equal(m.cleanRef('a b'),null);
});
test('team alerts: first page from outside Egypt, or anyone opening the request form',()=>{
 assert.equal(m.alertKind('/','SD',true),'abroad');
 assert.equal(m.alertKind('/','SD',false),null);
 assert.equal(m.alertKind('/','EG',true),null);
 assert.equal(m.alertKind('/',null,true),null);
 assert.equal(m.alertKind('/e/leave','SD',true),null);
 assert.equal(m.alertKind('/e/request-open','EG',false),'request');
 assert.equal(m.alertKind('/e/wa/markets/tunisia','TN',false),'contact');
 assert.equal(m.alertKind('/e/email/markets/djibouti',null,false),'contact');
 assert.equal(m.alertKind('/e/click','TN',false),null);
 assert.match(stronger,/revoke all on function core\.site_visit_alert\(text, text, text\) from public, anon, authenticated/);
 assert.match(stronger,/revoke all on function core\.site_visit_people\(date, boolean\) from public, anon, authenticated/);
 assert.match(index,/site_visit_alert/);
});
test('both trackers send the same fields and never read typed text',()=>{
 for(const src of [bridgeJs,beacon]){
  assert.match(src,/sl_vid/);assert.match(src,/'\/e\/leave'/);assert.match(src,/'\/e\/click'/);
  assert.match(src,/closest\('input,textarea,\[contenteditable\]'\)/);
  assert.ok(!/\.value\b/.test(src.slice(src.indexOf('sl_vid')-400,src.indexOf("'/e/click'")+200)),'no input values near the tracker');
 }
 assert.match(bridgeJs,/track\('\/e\/request-sent', \{ x: ref \}\)/);
});
test('the team dashboard reads visitors only through a team-checked function',async()=>{
 const team=await readFile(new URL('../supabase/migrations/20261202030000_team_site_visitors.sql',import.meta.url),'utf8');
 assert.match(team,/security definer/);assert.match(team,/organizationId" = 'septlion-operator'/);
 assert.match(team,/revoke all on function public\.team_site_visitors\(date, boolean\) from public, anon/);
 const card=await readFile(new URL('../apps/web/app/command-center/visitors-card.tsx',import.meta.url),'utf8');
 assert.match(card,/rpc<Person\[\]>\('team_site_visitors'/);
});
