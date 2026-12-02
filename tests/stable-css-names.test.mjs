import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// A design change must replace only the stylesheet, not every page that links to it.
test('platform CSS keeps fixed file names and is never cached stale',async()=>{
 const config=await readFile(new URL('../apps/web/next.config.mjs',import.meta.url),'utf8');
 assert.match(config,/generateBuildId:async\(\)=>'septlion'/);
 assert.match(config,/p\.options\.filename='static\/css\/\[name\]\.css'/);
 assert.match(config,/p\.options\.chunkFilename='static\/css\/\[name\]\.css'/);
 const pack=await readFile(new URL('../scripts/hostinger-production.mjs',import.meta.url),'utf8');
 assert.ok(pack.includes('<FilesMatch "\\\\.(html|rsc|json|css)$">'));
});
