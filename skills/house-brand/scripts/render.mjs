#!/usr/bin/env node
// On-brand renderer.
// Usage: node render.mjs <spec.json> <output-dir> [--identity path/to/identity.json] [--png]
// spec.json is one piece or an array of pieces (see SKILL.md, "Render spec").
// Writes one standalone HTML per piece at its exact export size, plus index.html to preview them all.
// --png also screenshots each piece with Playwright, if it is installed (optional; skipped if not).
// No other dependencies: Node 18+.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const positional = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--identity');
const [specPath, outArg] = positional;
if (!specPath) {
  console.error('Usage: node render.mjs <spec.json> <output-dir> [--identity identity.json] [--png]');
  process.exit(2);
}
const here = dirname(fileURLToPath(import.meta.url));
const idPath = resolve(opt('--identity') || join(here, '..', 'brand', 'identity.json'));
const id = JSON.parse(readFileSync(idPath, 'utf8'));
const outDir = resolve(outArg || 'renders');
mkdirSync(outDir, { recursive: true });

let specs = JSON.parse(readFileSync(specPath, 'utf8'));
if (!Array.isArray(specs)) specs = [specs];

// ---------- identity ----------
const C = Object.fromEntries(id.colors.map((c) => [c.id, c.hex]));
const font = (role) => id.fonts.find((f) => f.role === role) || id.fonts[0];
const fam = (f) => `'${f.family}', ${f.fallback || 'sans-serif'}`;
const FD = fam(font('heading')), FB = fam(font('body')), FM = fam(font('accent'));
const heb = id.hebrewFallback?.family;
const gf = id.fonts.filter((f) => f.provider === 'google')
  .map((f) => `family=${f.family.replace(/ /g, '+')}:wght@${(f.weights || [400]).join(';')}`);
if (heb) gf.push(`family=${heb.replace(/ /g, '+')}:wght@400;500;700`);
const fontLink = gf.length ? `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${gf.join('&')}&display=swap">` : '';
const name = id.brand.name;

// Text colours per block, from the pairing table in references/formats.md
const SCHEME = {
  cobalt:   { fg: C.chalk, hl: C.lemon, panel: C.sky, card: C.chalk, cardFg: C.graphite, tick: C.cobalt, btn: C.lemon, btnFg: C.graphite },
  chalk:    { fg: C.graphite, head: C.cobalt, hl: C.cobalt, panel: C.sky, card: '#FFFFFF', cardFg: C.graphite, tick: C.cobalt, btn: C.cobalt, btnFg: C.chalk },
  blush:    { fg: C.graphite, hl: C.cobalt, panel: C.sky, card: C.chalk, cardFg: C.graphite, tick: C.cobalt, btn: C.graphite, btnFg: C.chalk },
  sky:      { fg: C.graphite, head: C.cobalt, hl: C.graphite, panel: C.chalk, card: '#FFFFFF', cardFg: C.graphite, tick: C.cobalt, btn: C.cobalt, btnFg: C.chalk },
  lemon:    { fg: C.graphite, hl: C.cobalt, panel: C.sky, card: C.chalk, cardFg: C.graphite, tick: C.cobalt, btn: C.cobalt, btnFg: C.chalk },
  graphite: { fg: C.chalk, hl: C.lemon, panel: C.cobalt, card: C.chalk, cardFg: C.graphite, tick: C.cobalt, btn: C.lemon, btnFg: C.graphite },
};

const SIZES = {
  square: [1080, 1080], portrait: [1080, 1350], story: [1080, 1920], landscape: [1600, 900],
  banner: [1128, 191], 'banner-personal': [1584, 396], slide: [1920, 1080], hero: [1600, 900],
};

// ---------- helpers ----------
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const rich = (s = '') => esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>');

function mark(bg, extraClass = '') {
  const m = id.mark, cw = m.colourways[bg] || m.colourways.chalk, w = m.strokeWidth;
  const ln = ([x1, y1, x2, y2], col, op = 1) =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-opacity="${op}" stroke-width="${w}" stroke-linecap="round"/>`;
  return `<svg class="mk ${extraClass}" viewBox="${m.viewBox}" aria-hidden="true">${m.strokes.map((s) => ln(s, cw.ink)).join('')}${ln(m.walk, cw.walk, cw.walkOpacity)}</svg>`;
}
function lockup(bg) {
  const cw = id.mark.colourways[bg] || id.mark.colourways.chalk;
  const nm = id.brand.wordmarkCase === 'lowercase' ? name.toLowerCase() : name;
  return `<div class="lockup" style="color:${cw.wordmark}">${mark(bg)}<span>${esc(nm)}</span></div>`;
}
const tick = (fill, stroke) => `<span class="tk" style="background:${fill}"><svg viewBox="0 0 14 14"><path d="M3 7.5l2.5 2.5L11 4.5" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;

function tasksBlock(s, sc) {
  if (!s.tasks?.length) return '';
  const rows = s.tasks.map((t) => `<div class="task" style="background:${sc.card};color:${sc.cardFg}">${tick(sc.tick, C.chalk)}<span>${esc(t)}</span></div>`).join('');
  const stamp = s.stamp === false ? '' : `<span class="stamp">${esc(s.stamp || 'Checked by a person')}</span>`;
  return `<div class="tasks" style="background:${sc.panel}">${rows}${stamp}</div>`;
}
function checklistBlock(s, sc) {
  if (!s.checklist?.length) return '';
  return `<div class="check" style="background:${sc.card};color:${sc.cardFg}">${s.checklist.map((c) => {
    const item = typeof c === 'string' ? { text: c } : c;
    return `<div><span class="box${item.done ? ' on' : ''}">${item.done ? `<svg viewBox="0 0 14 14"><path d="M3 7.5l2.5 2.5L11 4.5" fill="none" stroke="${C.chalk}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>` : ''}</span>${esc(item.text)}</div>`;
  }).join('')}</div>`;
}
const tallyCount = (n, col) => {
  const w = 14 + (n - 1) * 16;
  return `<svg class="count" viewBox="0 0 ${w} 40" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<path d="M${7 + i * 16} 6v28" stroke="${col}" stroke-width="6" stroke-linecap="round"/>`).join('')}</svg>`;
};
const exLabel = (s) => (s.tasks?.length || s.checklist?.length) && s.exampleLabel !== false
  ? `<span class="ex">${esc(s.exampleLabel || 'Example tasks')}</span>` : '<span></span>';

// ---------- layouts ----------
function body(s) {
  const bg = SCHEME[s.background] ? s.background : 'cobalt';
  const sc = SCHEME[bg];
  const head = `<h1 style="color:${sc.head || sc.fg}">${rich(s.headline)}</h1>`;
  const kicker = s.kicker ? `<span class="kicker" style="background:${bg === 'chalk' ? C.sky : C.chalk}">${esc(s.kicker)}</span>` : '';
  const p = s.body ? `<p class="body">${rich(s.body)}</p>` : '';
  const cta = (t, ghost) => t ? `<span class="btn${ghost ? ' ghost' : ''}" style="${ghost ? `color:${sc.fg};border-color:${sc.fg}` : `background:${sc.btn};color:${sc.btnFg}`}">${esc(t)}</span>` : '';
  const ctas = (s.cta || s.cta2) ? `<div class="ctas">${cta(s.cta)}${cta(s.cta2, true)}</div>` : '';
  const foot = `<div class="foot">${exLabel(s)}${lockup(bg)}</div>`;
  const L = s.layout;

  if (['square', 'portrait', 'story'].includes(L)) {
    const bigMark = L === 'story' && s.bigMark !== false ? mark(bg, 'big') : '';
    const copy = `${kicker}${head}${p}`, extras = `${tasksBlock(s, sc)}${checklistBlock(s, sc)}${L === 'story' ? ctas : ''}`;
    return [bg, L === 'story'
      ? `<div class="stack story">${bigMark}<div class="grow"></div>${copy}${extras}${foot}</div>`
      : `<div class="stack">${copy}<div class="grow"></div>${extras}<div class="grow"></div>${foot}</div>`];
  }
  if (L === 'landscape') {
    return [bg, `<div class="split"><div class="col">${kicker}${head}${p}${ctas}<div class="grow"></div>${lockup(bg)}</div><div class="col side">${tasksBlock(s, sc)}${checklistBlock(s, sc)}${exLabel(s)}</div></div>`];
  }
  if (L === 'banner' || L === 'banner-personal') {
    return [bg, `<div class="bannerrow">${head}${lockup(bg)}</div>`];
  }
  if (L === 'slide') {
    const cols = (s.columns || []).map((c, i) => `<div class="colcard" style="background:${sc.card};color:${sc.cardFg}">${s.countColumns === false ? '' : tallyCount(i + 1, C.cobalt)}<b>${esc(c.title)}</b><p>${esc(c.text)}</p></div>`).join('');
    const pill = s.pill ? `<b class="pill">${esc(s.pill)}</b>` : '';
    return [bg, `<div class="slidebox"><div class="shead"><span>${esc(s.kicker || '')}</span>${pill}</div>${head}${p}<div class="grow"></div>${cols ? `<div class="cols">${cols}</div>` : ''}<div class="shead sfoot">${lockup(bg)}<span>${esc(s.footer || '')}</span></div></div>`];
  }
  if (L === 'hero') {
    const links = (s.nav || ['How it works', 'Agents']).map((l) => `<span>${esc(l)}</span>`).join('');
    return [bg, `<div class="nav">${lockup(bg)}<div class="links">${links}${cta(s.cta || 'Book a chat')}</div></div><div class="split hero"><div class="col">${kicker}${head}${p}${ctas}</div><div class="col side">${tasksBlock(s, sc)}${checklistBlock(s, sc)}${exLabel(s)}</div></div>`];
  }
  throw new Error(`Unknown layout "${L}". Use one of: ${Object.keys(SIZES).join(', ')}`);
}

const CSS = (W, H, L, fg) => `
*{box-sizing:border-box;margin:0}
html,body{width:${W}px;height:${H}px;overflow:hidden}
body{font-family:${FB}${heb ? `,'${heb}'` : ''};-webkit-font-smoothing:antialiased}
.piece{width:${W}px;height:${H}px;container-type:size;position:relative;overflow:hidden;color:${fg}}
h1{font-family:${FD}${heb ? `,'${heb}'` : ''};font-weight:700;letter-spacing:-.035em;line-height:.98;text-wrap:balance}
h1 em{font-style:normal}
.kicker,.ex,.stamp,.shead{font-family:${FM}${heb ? `,'${heb}'` : ''}}
.kicker{align-self:flex-start;font-size:3cqw;padding:1.2cqw 2.6cqw;border-radius:999px;color:${C.graphite}}
.body{line-height:1.4;max-width:60ch;opacity:.92}
.grow{flex:1}
.lockup{direction:ltr;display:inline-flex;align-items:center;gap:.22em;font-family:${FD};font-weight:700;letter-spacing:-.04em;line-height:1}
.lockup .mk{width:1em;height:1em;flex:none}
.foot{display:flex;justify-content:space-between;align-items:flex-end}
.ex{opacity:.7}
.stack{height:100%;display:flex;flex-direction:column;gap:3.4cqw;padding:7cqw}
.stack.story{padding-top:12cqh;padding-bottom:16cqh}
.stack .grow{min-height:0}
.stack h1{font-size:${L === 'story' ? 11.5 : L === 'square' ? 10.5 : 9.6}cqw}
.stack .body{font-size:${L === 'story' ? 4.8 : 3.9}cqw}
.stack .lockup{font-size:5.4cqw}.stack .ex{font-size:2.6cqw}
${L === 'square' ? '.stack{gap:2.6cqw;padding:6cqw}.stack .lockup{font-size:4.8cqw}.tasks{padding:2.6cqw;gap:1.2cqw}.tk{width:5cqw;height:5cqw}.stamp{font-size:2.4cqw;padding:1cqw 2cqw}.stack h1{line-height:.95}.task{padding:1.3cqw 3cqw;font-size:3.2cqw}.kicker{font-size:2.6cqw;padding:1cqw 2.2cqw}' : ''}
.mk.big{width:40cqw;height:auto}
.tasks{border-radius:5cqw;padding:3.4cqw;display:flex;flex-direction:column;gap:1.8cqw;transform:rotate(-2deg)}
.task{display:flex;align-items:center;gap:3cqw;font-size:${L === 'square' ? 3.4 : 3.9}cqw;font-weight:500;border-radius:3cqw;padding:${L === 'square' ? 1.8 : 2.6}cqw 3.2cqw}
.task:nth-child(2){transform:translateX(2.4cqw)}
.tk{width:6cqw;height:6cqw;border-radius:50%;display:grid;place-items:center;flex:none}
.tk svg{width:3.4cqw;height:3.4cqw}
.stamp{align-self:flex-start;font-size:2.8cqw;padding:1.2cqw 2.4cqw;border-radius:999px;background:${C.lemon};color:${C.graphite}}
.check{border-radius:5cqw;padding:5cqw;display:flex;flex-direction:column;gap:3.4cqw;font-size:4.6cqw;font-weight:500}
.check div{display:flex;align-items:center;gap:3cqw}
.box{width:6cqw;height:6cqw;border-radius:1.6cqw;border:.6cqw solid ${C.cobalt};display:grid;place-items:center;flex:none}
.box.on{background:${C.cobalt}}.box svg{width:3.6cqw;height:3.6cqw}
.btn{display:inline-block;font-weight:600;border-radius:999px;border:.2cqw solid transparent}
.btn.ghost{background:transparent;border-style:solid}
.ctas{display:flex;gap:1.6cqw;flex-wrap:wrap}
.stack .btn{font-size:5cqw;padding:2.6cqw 5cqw;align-self:flex-start}
.split{height:100%;display:grid;grid-template-columns:1.15fr 1fr;gap:5cqw;padding:5cqw}
.split .col{display:flex;flex-direction:column;gap:2.4cqw;min-width:0}
.split .side{justify-content:center}
.split h1{font-size:6.4cqw}.split .body{font-size:2cqw}.split .lockup{font-size:3cqw}.split .ex{font-size:1.3cqw}
.split .kicker{font-size:1.5cqw;padding:.6cqw 1.4cqw}
.split .tasks{border-radius:2.4cqw;padding:2.4cqw;gap:1.4cqw}
.split .task{font-size:1.9cqw;gap:1.4cqw;border-radius:1.6cqw;padding:1.4cqw 1.8cqw}
.split .tk{width:3cqw;height:3cqw}.split .tk svg{width:1.7cqw;height:1.7cqw}
.split .stamp{font-size:1.4cqw;padding:.6cqw 1.3cqw}
.split .check{border-radius:2.4cqw;padding:2.4cqw;gap:1.6cqw;font-size:2.2cqw}
.split .box{width:3cqw;height:3cqw;border-width:.3cqw;border-radius:.8cqw}.split .box svg{width:1.8cqw;height:1.8cqw}
.split .btn{font-size:1.6cqw;padding:1.1cqw 2.2cqw}
.nav{position:absolute;left:0;right:0;top:0;padding:2.6cqw 3.6cqw;display:flex;justify-content:space-between;align-items:center;font-size:1.4cqw;font-weight:500;z-index:1}
.nav .lockup{font-size:2.3cqw}.nav .links{display:flex;gap:2.4cqw;align-items:center}
.nav .btn{font-size:1.4cqw;padding:1cqw 2cqw}
.split.hero{padding-top:11cqw}.hero h1{font-size:5.8cqw}
.bannerrow{height:100%;display:flex;align-items:center;justify-content:space-between;gap:4cqw;padding:0 4cqw 0 ${L === 'banner' ? 6 : 22}cqw}
.bannerrow h1{font-size:${L === 'banner' ? 2.9 : 3.4}cqw;max-width:62cqw}
.bannerrow .lockup{font-size:${L === 'banner' ? 4.2 : 4.6}cqw;flex:none}
.slidebox{height:100%;display:flex;flex-direction:column;gap:2.4cqw;padding:4.5cqw 5cqw}
.shead{display:flex;justify-content:space-between;align-items:center;font-size:1.3cqw}
.pill{background:${C.lemon};color:${C.graphite};padding:.5cqw 1.2cqw;border-radius:999px;font-weight:600}
.slidebox h1{font-size:6.6cqw;margin-top:1.4cqw;max-width:80cqw}.slidebox .body{font-size:1.9cqw}
.cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:2cqw}
.colcard{border-radius:2.4cqw;padding:2.2cqw}
.colcard .count{height:3.6cqw;width:auto}
.colcard b{display:block;font-family:${FD};font-weight:700;font-size:2.4cqw;letter-spacing:-.02em;margin-top:1.2cqw}
.colcard p{font-size:1.5cqw;line-height:1.4;margin-top:.5cqw}
.sfoot .lockup{font-size:1.9cqw}
`;

function pageHtml(s) {
  const [W, H] = s.size || SIZES[s.layout] || [];
  if (!W) throw new Error(`Unknown layout "${s.layout}".`);
  const [bg, inner] = body(s);
  const sc = SCHEME[bg];
  const highlight = `.piece h1 em{color:${sc.hl}}`;
  const dir = s.dir === 'rtl' ? ' dir="rtl"' : '';
  return `<!doctype html><html lang="${s.lang || 'en'}"${dir}><head><meta charset="utf-8"><title>${esc(s.id || s.layout)} · ${esc(name)}</title>
<meta name="viewport" content="width=${W}">${fontLink}<style>${CSS(W, H, s.layout, sc.fg)}${highlight}</style></head>
<body><main class="piece" style="background:${C[bg]}">${inner}</main><script>/* fit: shrink the headline until the piece fits its frame (no clipped footer) */(async()=>{await document.fonts.ready;const m=document.querySelector(".piece"),st=m&&m.querySelector(".stack:not(.story)"),h=st&&st.querySelector("h1");if(!h)return;let f=parseFloat(getComputedStyle(h).fontSize);const min=f*.72;while(st.scrollHeight>m.clientHeight+1&&f>min){f-=2;h.style.fontSize=f+"px";}})();</script></body></html>`;
}

// ---------- write ----------
const written = [];
specs.forEach((s, i) => {
  if (!s.layout || !s.headline) { console.error(`Piece ${i + 1}: "layout" and "headline" are required.`); process.exit(1); }
  const slug = (s.id || `${String(i + 1).padStart(2, '0')}-${s.layout}`).replace(/[^a-z0-9-]+/gi, '-').toLowerCase();
  const file = `${slug}.html`;
  writeFileSync(join(outDir, file), pageHtml(s));
  written.push({ slug, file, size: s.size || SIZES[s.layout], s });
});

const gallery = `<!doctype html><html><head><meta charset="utf-8"><title>Renders · ${esc(name)}</title>
<style>body{margin:0;padding:24px;background:#EDEDE8;font:14px ${FB};color:#1B1C22}h1{font:700 22px ${FD};margin:0 0 4px}
.note{color:#5E606B;margin-bottom:20px}.grid{display:flex;flex-wrap:wrap;gap:24px;align-items:flex-start}
figure{margin:0}.frame{overflow:hidden;border-radius:12px;box-shadow:0 1px 0 rgba(0,0,0,.08)}iframe{border:0;transform-origin:0 0;display:block}
figcaption{font:12px ${FM};margin-top:6px;color:#5E606B}</style>${fontLink}</head><body>
<h1>Renders</h1><p class="note">Identity: ${esc(id.brand.identity)} (${esc(id.brand.identityStatus)}). Name: ${esc(name)} (${esc(id.brand.nameStatus)}).</p><div class="grid">
${written.map(({ file, size: [W, H], s }) => { const k = Math.min(420 / W, 420 / H); return `<figure><div class="frame" style="width:${Math.round(W * k)}px;height:${Math.round(H * k)}px"><iframe src="${file}" width="${W}" height="${H}" style="transform:scale(${k})"></iframe></div><figcaption>${esc(s.layout)} · ${W} × ${H}</figcaption></figure>`; }).join('\n')}
</div></body></html>`;
writeFileSync(join(outDir, 'index.html'), gallery);

if (flag('--png')) {
  let pw;
  try { pw = await import('playwright'); } catch { try { const { createRequire } = await import('node:module'); pw = createRequire(import.meta.url)('playwright'); } catch { pw = null; } }
  if (!pw) console.log('Playwright not installed: skipped PNGs. Open the HTML files and export, or install playwright.');
  else {
    try {
      const browser = await (pw.chromium || pw.default.chromium).launch();
      for (const { file, slug, size: [W, H] } of written) {
        const page = await browser.newPage({ viewport: { width: W, height: H } });
        await page.goto('file://' + join(outDir, file));
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(400);
        await page.screenshot({ path: join(outDir, `${slug}.png`) });
        await page.close();
      }
      await browser.close();
    } catch (e) {
      console.log(`PNG export failed (${String(e.message).split('\n')[0]}). The HTML files are fine; open them in a browser to export, and say in the hand-over that the PNGs were not checked.`);
    }
  }
}
console.log(`Wrote ${written.length} piece(s) + index.html to ${outDir}`);
