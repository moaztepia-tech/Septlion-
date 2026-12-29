// Shared look for the static SEO pages (/en/, /markets/…): the same identity as the
// customer client at / — deep navy, Readex, the angled frame, light cut-corner cards and
// the same bottom bar. The logo is read from the client's page, so it cannot drift; Readex
// comes from the same address the client uses, Cairo is the fallback.
import {readFileSync} from 'node:fs';

export const CLIENT = readFileSync(new URL('../sites/customer-client/public/index.html', import.meta.url), 'utf8');
const LOGO_SHAPE = /<g id="lg-h">[\s\S]*?<\/g><\/g>/.exec(CLIENT)?.[0];
const READEX = CLIENT.match(/@font-face\{font-family:Readex;[^}]*\}/g);
if (!LOGO_SHAPE || READEX?.length !== 2) throw new Error('Home page: logo or Readex font not found');
const svg = (body, attrs = 'viewBox="0 0 24 24"') => `<svg ${attrs} aria-hidden="true">${body}</svg>`;
export const LOGO_DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${LOGO_SHAPE}</defs></svg>`;
export const LOGO = `<span class="lg" role="img" aria-label="SEPTLION سبتليون">${svg('<use href="#lg-h"/>', 'viewBox="-58.7 -32.2 1291.5 387.0"')}</span>`;
export const FRAME = '<svg class="frame" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 390 850"><defs><linearGradient id="edge" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#8FA6D6"/><stop offset=".25" stop-color="#3D5185"/><stop offset=".5" stop-color="#051945"/><stop offset=".8" stop-color="#3D5185"/><stop offset="1" stop-color="#8FA6D6"/></linearGradient></defs><path d="M195 3 L386 14 L386 828 L374 847 L16 847 L4 828 L4 14 Z"/><path class="inner" d="M195 10 L379 21 L379 825 L370 840 L20 840 L11 825 L11 21 Z"/></svg>';
export const ICONS = {
  home: svg('<path d="m3 10 9-7 9 7v10h-6v-6H9v6H3z"/>'),
  discover: svg('<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/>'),
  orders: svg('<rect x="5" y="4" width="14" height="17" rx="1"/><path d="M8 9h8M8 13h8M8 17h5"/>'),
  markets: svg('<path d="M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>'),
  mail: svg('<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7.5 8 6 8-6"/>'),
};

const FONT = (family, file, weight, range) =>
  `@font-face{font-family:${family};font-style:normal;font-weight:${weight};font-display:swap;src:url(/new-app/fonts/${file}.woff2) format('woff2');unicode-range:${range}}`;
const AR = 'U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0898-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC';
const LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';

export const fontFaces = [400, 600, 700, 800].flatMap(w => [FONT('Cairo', `cairo-arabic-${w}-normal`, w, AR), FONT('Cairo', `cairo-latin-${w}-normal`, w, LATIN)])
  .concat([500, 700, 800].map(w => FONT('Montserrat', `montserrat-latin-${w}-normal`, w, LATIN))).join('');

export const themeCss = `${fontFaces}${READEX.join('')}
:root{--bg:#051945;--bg2:#071f52;--surface:#0c1e3d;--surface2:#122a4e;--line:#2c4670;--line-soft:#1f3558;--line-hi:#6f8cb8;--text:#f3f6fd;--muted:#a9b9d4;--dim:#7f95b8;--sky:#b5c7e6;--ok:#9fd3b8;
--metal:linear-gradient(150deg,#b3c5e4 0%,#3a5480 26%,#102344 50%,#3b5784 76%,#b3c5e4 100%);--cut:polygon(14px 0,100% 0,100% calc(100% - 14px),calc(100% - 14px) 100%,0 100%,0 14px);
--font:Cairo,"Noto Sans Arabic",system-ui,sans-serif;--latin:Montserrat,Cairo,Arial,sans-serif;--r:14px;color-scheme:dark}
[hidden]{display:none!important}*{box-sizing:border-box}html{-webkit-text-size-adjust:100%;scroll-behavior:smooth}
body{margin:0;background:radial-gradient(1200px 600px at 85% -10%,#0d2a66 0%,transparent 60%),var(--bg);color:var(--text);font:400 16px/1.75 var(--font);-webkit-font-smoothing:antialiased;padding-bottom:84px}
a{color:inherit}img{max-width:100%}.wrap{width:min(1160px,calc(100% - 32px));margin-inline:auto}
:focus-visible{outline:2px solid var(--sky);outline-offset:3px;border-radius:6px}
[lang=en] h1,[lang=en] h2,[lang=en] h3,[lang=fr] h1,[lang=fr] h2,[lang=fr] h3,.latin{font-family:var(--latin);letter-spacing:-.01em}
.top{position:sticky;top:0;z-index:20;background:rgba(5,25,69,.86);backdrop-filter:saturate(1.4) blur(12px);-webkit-backdrop-filter:saturate(1.4) blur(12px);border-bottom:1px solid var(--line-soft)}
.top .wrap{display:flex;align-items:center;gap:20px;min-height:68px}.logo img{display:block;width:150px;height:auto}
.top nav{display:flex;align-items:center;gap:22px;margin-inline-start:auto;font-size:15px;color:var(--muted)}.top nav a{text-decoration:none;white-space:nowrap}.top nav a:hover{color:var(--text)}
.lang{border:1px solid var(--line);border-radius:999px;padding:4px 12px;color:var(--text)!important}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:50px;padding:12px 22px;border-radius:12px;font-weight:700;font-size:16px;text-decoration:none;border:1px solid var(--line-hi);color:var(--text);background:transparent;transition:transform .2s,background .2s}
.btn:hover{transform:translateY(-1px)}.btn.pri{background:#f3f6fd;color:#051945;border-color:#f3f6fd}.btn.pri:hover{background:#fff}
.btn svg{width:20px;height:20px;flex:none}.top .btn{min-height:40px;padding:8px 16px;font-size:14px}
.hero{padding:64px 0 36px;position:relative}.eyebrow{display:inline-flex;align-items:center;gap:8px;font-size:13px;font-weight:700;letter-spacing:.04em;color:var(--sky);text-transform:uppercase}
.eyebrow:before{content:"";width:22px;height:2px;background:var(--metal)}
h1{font-size:clamp(34px,6vw,64px);line-height:1.08;font-weight:800;margin:16px 0 18px;max-width:900px}[lang=ar] h1{line-height:1.3}
h1 em{font-style:normal;background:linear-gradient(90deg,#dfe8f7,#8fa6d6);-webkit-background-clip:text;background-clip:text;color:transparent}
.lead{font-size:clamp(17px,2.2vw,20px);color:var(--muted);max-width:760px;margin:0}.cta{display:flex;flex-wrap:wrap;gap:12px;margin-top:28px}
.facts{display:grid;grid-template-columns:repeat(4,1fr);gap:1px;margin-top:44px;background:var(--line-soft);border:1px solid var(--line-soft);border-radius:var(--r);overflow:hidden}
.facts div{background:var(--surface);padding:18px 20px}.facts span{display:block;font-size:12px;color:var(--dim);text-transform:uppercase;letter-spacing:.06em}.facts b{display:block;font-size:17px;margin-top:4px;line-height:1.4}
section.block{padding:56px 0 8px}.head{display:flex;align-items:end;justify-content:space-between;gap:20px;margin-bottom:22px}
h2{font-size:clamp(26px,3.6vw,38px);line-height:1.2;margin:8px 0 0;font-weight:800}.sub{color:var(--muted);margin:8px 0 0;max-width:640px}
.products{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:16px}
.pcard{position:relative;background:linear-gradient(180deg,var(--surface2),var(--surface));border:1px solid var(--line);border-radius:var(--r);overflow:hidden;display:flex;flex-direction:column}
.pimg{position:relative;aspect-ratio:4/3;background:radial-gradient(circle at 50% 40%,#1d3a68,#0c1e3d 70%);display:grid;place-items:center;border-bottom:1px solid var(--line-soft)}
.pimg img{width:100%;height:100%;object-fit:contain;padding:14px}.size{position:absolute;inset-block-start:12px;inset-inline-start:12px;background:#f3f6fd;color:#051945;font:800 13px/1 var(--latin);padding:7px 10px;border-radius:8px}
.sack{width:46%;aspect-ratio:3/4;background:linear-gradient(160deg,#eef3fb,#c8d6ec);clip-path:polygon(8% 0,92% 0,100% 8%,96% 100%,4% 100%,0 8%);display:grid;place-items:center;color:#0c1e3d;text-align:center;padding:10px}
.sack b{font:800 13px/1.2 var(--latin);letter-spacing:.08em}.sack small{font:700 11px/1.2 var(--font)}
.pbody{padding:16px 18px 18px;display:flex;flex-direction:column;gap:10px;flex:1}.ptype{font-size:13px;color:var(--sky)}.pname{font-size:21px;font-weight:800;margin:0;line-height:1.25}
.pfacts{display:grid;gap:6px;margin:0;font-size:14px}.pfacts div{display:flex;justify-content:space-between;gap:12px;border-top:1px dashed var(--line-soft);padding-top:6px}.pfacts dt{color:var(--dim);white-space:nowrap}.pfacts dd{margin:0;text-align:end}
.steps{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;counter-reset:s;list-style:none;padding:0;margin:0}
.steps li{counter-increment:s;background:var(--surface);border:1px solid var(--line-soft);border-radius:var(--r);padding:22px;position:relative}
.steps li:before{content:"0" counter(s);font:800 34px/1 var(--latin);background:var(--metal);-webkit-background-clip:text;background-clip:text;color:transparent;display:block;margin-bottom:12px}
.steps b{display:block;font-size:18px;margin-bottom:6px}.steps p{margin:0;color:var(--muted)}
.split{display:grid;grid-template-columns:1.1fr .9fr;gap:16px;align-items:start}
.panel{background:var(--surface);border:1px solid var(--line-soft);border-radius:var(--r);padding:24px}
.checks{list-style:none;padding:0;margin:0;display:grid;gap:12px}.checks li{display:flex;gap:12px;align-items:flex-start}
.checks li:before{content:"";flex:none;width:22px;height:22px;margin-top:3px;border-radius:50%;background:#9fd3b8 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M6 12.5l4 4 8-9' fill='none' stroke='%23051945' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/14px no-repeat}
.msg{background:#0a1733;border:1px dashed var(--line-hi);border-radius:12px;padding:16px;color:var(--sky);font-size:15px;margin:0 0 16px;white-space:pre-line}
.brief{display:grid;grid-template-columns:.8fr 1.2fr;gap:28px;align-items:start;background:linear-gradient(135deg,#0e2550,#0a1b40);border:1px solid var(--line);border-radius:20px;padding:32px}
.points{list-style:none;counter-reset:p;padding:0;margin:0;display:grid;gap:14px}.points li{counter-increment:p;display:grid;grid-template-columns:34px 1fr;gap:12px;align-items:start;font-size:16.5px}
.points li:before{content:counter(p);width:30px;height:30px;border-radius:50%;border:1px solid var(--line-hi);display:grid;place-items:center;font:700 14px/1 var(--latin);color:var(--sky)}
.tgrid{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}.tgrid h3{margin:0 0 8px;font-size:17px;color:var(--sky)}.tgrid p{margin:0;color:var(--muted);font-size:15px}
.faq{display:grid;gap:10px}.faq details{background:var(--surface);border:1px solid var(--line-soft);border-radius:12px;padding:0 20px}.faq details[open]{border-color:var(--line)}
.faq summary{cursor:pointer;list-style:none;padding:18px 0;font-weight:700;font-size:17px;display:flex;justify-content:space-between;gap:16px}.faq summary::-webkit-details-marker{display:none}
.faq summary:after{content:"+";font:400 24px/1 var(--latin);color:var(--sky)}.faq details[open] summary:after{content:"–"}.faq p{margin:0 0 18px;color:var(--muted)}
.band{margin:64px 0 0;padding:36px;border-radius:20px;background:linear-gradient(135deg,#102a5c,#0a1d45);border:1px solid var(--line);display:flex;align-items:center;justify-content:space-between;gap:24px;position:relative;overflow:hidden}
.band:before{content:"";position:absolute;inset:0;padding:1px;border-radius:20px;background:var(--metal);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;opacity:.7;pointer-events:none}
.band h2{margin:0}.band p{margin:6px 0 0;color:var(--muted)}.band .cta{margin:0;flex:none}
.chips{display:flex;flex-wrap:wrap;gap:8px;list-style:none;padding:0;margin:0}.chips a{display:inline-block;padding:8px 14px;border:1px solid var(--line);border-radius:999px;text-decoration:none;font-size:14px;color:var(--muted);background:var(--surface)}.chips a:hover{color:var(--text);border-color:var(--line-hi)}
.regions{display:grid;grid-template-columns:repeat(2,1fr);gap:16px}.regions h3{margin:0 0 14px;font-size:18px}
.routes{columns:2;column-gap:32px;padding:0;margin:0;list-style:none}.routes li{break-inside:avoid;padding:10px 0;border-bottom:1px solid var(--line-soft)}.routes a{text-decoration:none}.routes a:hover{color:var(--sky)}
footer.foot{margin-top:72px;border-top:1px solid var(--line-soft);padding:32px 0 28px;color:var(--dim);font-size:14px}.foot .wrap{display:flex;flex-wrap:wrap;gap:16px 28px;align-items:center;justify-content:space-between}.foot img{width:134px;opacity:.9}.foot nav{display:flex;flex-wrap:wrap;gap:18px}.foot a{text-decoration:none}
.dock{position:fixed;inset-inline:0;bottom:0;z-index:30;padding:10px 16px calc(10px + env(safe-area-inset-bottom,0px));background:rgba(5,25,69,.92);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border-top:1px solid var(--line-soft);display:none}
.dock .btn{width:100%}
@media(max-width:900px){.brief{grid-template-columns:1fr;padding:24px}.tgrid{grid-template-columns:repeat(2,1fr)}.facts{grid-template-columns:repeat(2,1fr)}.split,.regions{grid-template-columns:1fr}.band{flex-direction:column;align-items:flex-start}}
@media(max-width:700px){.products{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:12px;margin-inline:-16px;padding:0 16px 8px;scrollbar-width:none}.products::-webkit-scrollbar{display:none}.pcard{flex:0 0 84%;scroll-snap-align:center}.pimg{aspect-ratio:16/10}.sack{width:30%}.top nav .hide-s,.top .btn{display:none}.top nav{gap:14px}.hero{padding:40px 0 20px}.steps{grid-template-columns:1fr}.routes{columns:1}.dock{display:block}.band{padding:26px}.head{display:block}.hero .cta .btn{flex:1 1 100%}.tgrid{grid-template-columns:1fr}}
@media(min-width:701px){body{padding-bottom:0}}
/* The home page's look (redesign of 2026-12-13) */
:root{--font:Readex,Cairo,"Noto Sans Arabic",system-ui,sans-serif;--latin:Readex,Cairo,Arial,sans-serif;--ink:#0b1b3a;--ink2:#5d6b85;--edge:#c9d4ec;--card:#f2f2f4;
--roof:polygon(50% 0,100% 12px,100% calc(100% - 12px),calc(100% - 16px) 100%,16px 100%,0 calc(100% - 12px),0 12px);--cut8:polygon(8px 0,calc(100% - 8px) 0,100% 8px,100% calc(100% - 8px),calc(100% - 8px) 100%,8px 100%,0 calc(100% - 8px),0 8px)}
body{background:radial-gradient(ellipse 110% 700px at 50% -60px,#1b365f 0%,#071f52 58%,#051945 100%) #051945}
.lg{display:block;color:#fff}.lg svg{display:block;width:124px;height:auto}.top .wrap{min-height:72px}
.frame{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:40;opacity:.8}.frame path{fill:none;stroke:url(#edge);stroke-width:1.3;stroke-linejoin:round;vector-effect:non-scaling-stroke}.frame .inner{opacity:.14;stroke-width:1}
section[id],section.block{scroll-margin-top:52px}.menu{display:none}.btn{border-radius:0;clip-path:var(--cut8);font-weight:600}.btn:not(.pri){border:0;background:#1d3767}.btn.pri{border:0;background:#e6ecf5;color:#0a1838}
.facts,.panel,.steps li,.brief,.band,.faq details{border:0;border-radius:0;clip-path:var(--cut8)}.panel,.steps li,.facts div,.faq details{background:#10244c}.band:before{display:none}.facts{background:#2c4670}
.pcard{border:0;border-radius:0;clip-path:var(--roof);background:#f1f0ee;color:var(--ink)}.pimg{border:0;background:radial-gradient(70% 60% at 50% 55%,#fff 0%,#e9e8e5 100%)}.size{background:#051945;color:#fff;border-radius:0;clip-path:polygon(4px 0,calc(100% - 4px) 0,100% 4px,100% calc(100% - 4px),calc(100% - 4px) 100%,4px 100%,0 calc(100% - 4px),0 4px);inset-block-start:20px}
.pname a{text-decoration:none}.pname a:hover{text-decoration:underline;text-underline-offset:4px}.ptype,.pfacts dt{color:var(--ink2)}.pfacts div{border-color:#c9d0de}h1,h2{letter-spacing:0;font-weight:700}h1{font-size:clamp(25px,4.6vw,48px);line-height:1.35;text-wrap:balance}
.hx-top{display:flex;justify-content:space-between;gap:12px;font-size:13px;color:var(--edge)}.fab{position:fixed;right:24px;bottom:24px;display:flex;gap:10px;z-index:29;transition:opacity .2s,visibility .2s}.fab.off,.fab.down{opacity:0;visibility:hidden}.fab a{width:48px;height:48px;border-radius:50%;display:grid;place-items:center;box-shadow:0 8px 20px -6px #000a}.fab svg{width:24px;height:24px}
.fab .wa{background:#25d366;color:#fff}.fab .mail{background:#fff;color:#051945}.fab .mail svg,.dock svg{fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.dock{inset-inline:18px;bottom:calc(10px + env(safe-area-inset-bottom,0px));padding:2px;border:0;background:var(--metal);backdrop-filter:none;-webkit-backdrop-filter:none;clip-path:polygon(50% 0,100% 10px,100% calc(100% - 10px),calc(100% - 14px) 100%,14px 100%,0 calc(100% - 10px),0 10px)}
.dock-in{display:grid;grid-template-columns:repeat(3,1fr);background:#071630;clip-path:inherit;padding:4px}.dock a{display:grid;justify-items:center;align-content:center;gap:2px;min-height:50px;padding:6px 0 4px;color:#a9b9dc;font-size:11.5px;font-weight:600;text-decoration:none}.dock svg{width:20px;height:20px}
@media(min-width:701px){.frame{display:none}}
@media(max-width:700px){body{padding-bottom:96px}body:after{content:"";position:fixed;inset:auto 0 0;height:calc(66px + env(safe-area-inset-bottom,0px));background:linear-gradient(#05194500,#051945 40%);z-index:28;pointer-events:none}.wrap{width:calc(100% - 60px)}.top{background:#0d2850;border:0}.top .wrap{min-height:76px;padding-top:12px;border-bottom:1px solid #b5c7e61f}.lg svg{width:112px}
.top nav.bar{display:none}.menu{display:block;margin-inline-start:auto;position:relative}.menu summary{list-style:none;cursor:pointer;width:44px;height:44px;display:grid;place-content:center;gap:4px}.menu summary::-webkit-details-marker{display:none}.menu i{display:block;width:20px;height:2px;border-radius:2px;background:#dbe6f7}.menu i:nth-child(3){width:13px;justify-self:start}
.menu nav{position:absolute;inset-inline-end:0;top:50px;min-width:210px;display:grid;gap:0;background:#0f2756;padding:8px 18px;clip-path:var(--cut8);font-size:16px}.menu nav a{display:block;padding:12px 0;color:var(--text);border:0;border-radius:0}
.fab,.fab.off,.fab.down{position:static;justify-content:center;margin:0 auto 20px;opacity:1;visibility:visible}.products{margin-inline:-30px;padding-inline:30px}.hero{padding:16px 0 12px}.brief,.band{padding:24px 20px}}
@media(prefers-reduced-motion:reduce){*{transition:none!important;scroll-behavior:auto!important}}
.pcard .pimg{background:#f1f0ee}.pcard .pimg img{mix-blend-mode:multiply}@media(max-width:700px){.facts div{padding:16px 12px}.facts b{font-size:15px}.pp .facts div{gap:16px}.pp .facts b{text-align:end}.steps,.tgrid{gap:0}.steps li,.tgrid .panel{background:none;clip-path:none;padding:16px 0;border-top:1px solid #2c4670}.band .cta,.band .btn{width:100%}}`;

export const ICON_WA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg>';

/** The product picture, with a branded sack drawing if the photo is missing or fails to load. */
export function productVisual({image, alt, name, size}) {
  const sack = `<div class="sack" ${image ? 'hidden' : ''}><div><b>ZOLLANA</b><br><small>${name}</small></div></div>`;
  return `<div class="pimg">${image ? `<img src="${image}" alt="${alt}" loading="lazy" width="400" height="300" onerror="this.hidden=true;this.nextElementSibling.hidden=false">` : ''}${sack}<span class="size">${size}</span></div>`;
}
