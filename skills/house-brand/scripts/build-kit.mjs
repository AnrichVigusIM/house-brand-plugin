#!/usr/bin/env node
// Brand kit builder.
// Usage: node build-kit.mjs <tokens.json> <output-dir>
// Reads tokens.json, validates it, and writes tokens.css, brand-kit.html and contrast-report.md.
// No dependencies: Node 18+ only.

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve, dirname, extname, isAbsolute, join } from 'node:path';

const [, , tokensPath, outArg] = process.argv;
if (!tokensPath) {
  console.error('Usage: node build-kit.mjs <tokens.json> [output-dir]');
  process.exit(2);
}
const outDir = resolve(outArg || dirname(tokensPath));
const tokensDir = dirname(resolve(tokensPath));

let t;
try {
  t = JSON.parse(readFileSync(tokensPath, 'utf8'));
} catch (e) {
  console.error(`Could not read ${tokensPath} as JSON: ${e.message}`);
  process.exit(1);
}

// ---------- validation ----------
const errors = [];
const HEX = /^#[0-9a-fA-F]{6}$/;
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const SOURCES = ['client', 'proposed'];

if (!t.brand?.name) errors.push('brand.name is required.');
if (!Array.isArray(t.colors) || t.colors.length === 0) errors.push('colors needs at least one colour.');
if (!Array.isArray(t.fonts) || t.fonts.length === 0) errors.push('fonts needs at least one font.');

const ids = new Set();
for (const [i, c] of (t.colors || []).entries()) {
  const where = `colors[${i}] (${c.name || c.id || '?'})`;
  if (!c.id || !ID.test(c.id)) errors.push(`${where}: id must be lowercase-with-hyphens.`);
  if (ids.has(c.id)) errors.push(`${where}: duplicate id "${c.id}".`);
  ids.add(c.id);
  if (!HEX.test(c.hex || '')) errors.push(`${where}: hex "${c.hex}" must look like #1A2B3C.`);
  if (!SOURCES.includes(c.source)) errors.push(`${where}: source must be "client" or "proposed".`);
  if (!c.name) errors.push(`${where}: name is required.`);
}
for (const [i, f] of (t.fonts || []).entries()) {
  const where = `fonts[${i}] (${f.family || '?'})`;
  if (!f.family) errors.push(`${where}: family is required.`);
  if (!f.role) errors.push(`${where}: role is required.`);
  if (!SOURCES.includes(f.source)) errors.push(`${where}: source must be "client" or "proposed".`);
}
for (const [i, p] of (t.pairs || []).entries()) {
  if (!ids.has(p.text)) errors.push(`pairs[${i}]: text colour "${p.text}" is not a colour id.`);
  if (!ids.has(p.background)) errors.push(`pairs[${i}]: background colour "${p.background}" is not a colour id.`);
}

if (errors.length) {
  console.error('tokens.json has problems:\n- ' + errors.join('\n- '));
  process.exit(1);
}

// ---------- defaults ----------
const typeScale = { base: 16, ratio: 1.25, ...(t.typeScale || {}) };
const spacing = t.spacing || [4, 8, 12, 16, 24, 32, 48, 64];
const radius = t.radius || { small: 4, medium: 8, large: 16 };
const colorById = Object.fromEntries(t.colors.map((c) => [c.id, c]));

const steps = [
  ['small', -1], ['body', 0], ['h6', 1], ['h5', 2], ['h4', 3], ['h3', 4], ['h2', 5], ['h1', 6],
];
const sizes = steps.map(([name, n]) => [name, Math.round(typeScale.base * typeScale.ratio ** n * 10) / 10]);

// ---------- contrast (WCAG 2.1) ----------
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}
const LARGE = ['headings', 'large text'];
const pairResults = (t.pairs || []).map((p) => {
  const fg = colorById[p.text], bg = colorById[p.background];
  const r = ratio(fg.hex, bg.hex);
  const need = LARGE.includes(p.use) ? 3 : 4.5;
  return { ...p, fg, bg, ratio: r, need, pass: r >= need };
});
// Every colour against white and black, for reference.
const refResults = t.colors.map((c) => ({ c, white: ratio(c.hex, '#FFFFFF'), black: ratio(c.hex, '#000000') }));

// ---------- tokens.css ----------
const cssLines = [
  `/* ${t.brand.name} brand tokens. Generated from tokens.json by build-kit.mjs. Do not edit by hand. */`,
  ':root {',
  ...t.colors.map((c) => `  --color-${c.id}: ${c.hex.toUpperCase()};${c.source === 'proposed' ? ' /* proposed */' : ''}`),
  ...t.colors.filter((c) => c.role).map((c) => `  --color-role-${c.role}: var(--color-${c.id});`)
    .filter((line, i, arr) => arr.findIndex((l) => l.split(':')[0] === line.split(':')[0]) === i),
  ...t.fonts.map((f) => `  --font-${f.role}: "${f.family}"${f.fallback ? ', ' + f.fallback : ''};`),
  ...sizes.map(([n, px]) => `  --text-${n}: ${px / 16}rem; /* ${px}px */`),
  ...spacing.map((s, i) => `  --space-${i + 1}: ${s}px;`),
  ...Object.entries(radius).map(([k, v]) => `  --radius-${k}: ${v}px;`),
  '}',
  '',
];
const css = cssLines.join('\n');

// ---------- contrast-report.md ----------
const fmt = (n) => n.toFixed(2);
const report = [
  `# Contrast report: ${t.brand.name}`,
  '',
  'Checked against WCAG 2.1 AA: 4.5:1 for body text and buttons, 3:1 for headings and large text.',
  '',
  '## Pairs the brand uses',
  '',
  pairResults.length ? '| Text | Background | Use | Ratio | Needs | Result |' : '_No pairs listed in tokens.json. Add `pairs` so real usage gets checked._',
  pairResults.length ? '|---|---|---|---|---|---|' : '',
  ...pairResults.map((p) => `| ${p.fg.name} (${p.fg.hex}) | ${p.bg.name} (${p.bg.hex}) | ${p.use} | ${fmt(p.ratio)}:1 | ${p.need}:1 | ${p.pass ? 'PASS' : '**FAIL**'} |`),
  '',
  '## Each colour on white and black (reference)',
  '',
  '| Colour | Source | On white | On black |',
  '|---|---|---|---|',
  ...refResults.map((r) => `| ${r.c.name} (${r.c.hex}) | ${r.c.source} | ${fmt(r.white)}:1 | ${fmt(r.black)}:1 |`),
  '',
  `**Summary:** ${pairResults.filter((p) => !p.pass).length} of ${pairResults.length} pairs fail.`,
  '',
].join('\n');

// ---------- brand-kit.html ----------
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const googleFonts = t.fonts.filter((f) => f.provider === 'google');
const fontLink = googleFonts.length
  ? `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${googleFonts.map((f) => `family=${encodeURIComponent(f.family).replace(/%20/g, '+')}:wght@${(f.weights || [400]).join(';')}`).join('&')}&display=swap">`
  : '';

function logoHtml() {
  const files = t.logo?.files || [];
  if (!files.length) return '<p class="muted">No logo file provided. Flagged in the review checklist.</p>';
  return files.map((f) => {
    const p = isAbsolute(f.path) ? f.path : join(tokensDir, f.path);
    if (!existsSync(p)) return `<p class="warn">Logo file not found: ${esc(f.path)}</p>`;
    const ext = extname(p).toLowerCase();
    const mime = { '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' }[ext];
    if (!mime) return `<p class="warn">Can't preview ${esc(f.path)} (${ext}).</p>`;
    const data = readFileSync(p).toString('base64');
    const dark = f.variant === 'reversed';
    return `<figure class="logo ${dark ? 'on-dark' : ''}"><img src="data:${mime};base64,${data}" alt="${esc(t.brand.name)} logo, ${esc(f.variant)}"><figcaption>${esc(f.variant)}</figcaption></figure>`;
  }).join('');
}

const bodyFont = t.fonts.find((f) => f.role === 'body') || t.fonts[0];
const headFont = t.fonts.find((f) => f.role === 'heading') || t.fonts[0];
const tag = (src) => (src === 'proposed' ? '<span class="tag">proposed</span>' : '<span class="tag client">client</span>');

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t.brand.name)} brand kit</title>
${fontLink}
<style>
${css}
* { box-sizing: border-box; }
body { margin: 0; font-family: var(--font-${bodyFont.role}); color: #1b1b1b; background: #fff; line-height: 1.5; }
main { max-width: 960px; margin: 0 auto; padding: 32px 16px 64px; }
h1, h2, h3 { font-family: var(--font-${headFont.role}); line-height: 1.15; }
h2 { margin-top: 48px; border-top: 1px solid #ddd; padding-top: 24px; }
.banner { background: #fff4d6; border: 1px solid #e8c766; padding: 12px 16px; border-radius: 8px; }
.muted { color: #666; } .warn { color: #a12; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 16px; }
.swatch { border: 1px solid #ddd; border-radius: 8px; overflow: hidden; }
.chip { height: 96px; }
.swatch div.meta { padding: 10px 12px; font-size: 14px; }
.tag { display: inline-block; font-size: 11px; text-transform: uppercase; letter-spacing: .05em; padding: 1px 6px; border-radius: 4px; background: #fde2c8; color: #7a3b00; }
.tag.client { background: #d9efe0; color: #1d5a33; }
table { border-collapse: collapse; width: 100%; font-size: 14px; }
td, th { border-bottom: 1px solid #e5e5e5; padding: 8px; text-align: left; vertical-align: middle; }
.sample { padding: 10px 14px; border-radius: 6px; font-weight: 600; }
.pass { color: #1d5a33; font-weight: 700; } .fail { color: #a12; font-weight: 700; }
.logo { display: inline-block; margin: 0 16px 16px 0; padding: 24px; border: 1px solid #ddd; border-radius: 8px; background: #fff; }
.logo.on-dark { background: #222; } .logo img { max-width: 260px; max-height: 140px; display: block; }
.logo figcaption { font-size: 12px; color: #888; margin-top: 8px; }
.wrap { overflow-x: auto; }
</style>
</head>
<body><main>
<p class="banner"><strong>Draft for specialist review.</strong> Items tagged <span class="tag">proposed</span> were suggested, not chosen by the business.</p>
<h1>${esc(t.brand.name)}</h1>
${t.brand.tagline ? `<p class="muted">${esc(t.brand.tagline)}</p>` : ''}
${t.brand.feel?.length ? `<p>Feel: ${t.brand.feel.map(esc).join(' · ')}</p>` : ''}

<h2>Logo</h2>
${logoHtml()}
${t.logo?.clearSpace ? `<p><strong>Clear space:</strong> ${esc(t.logo.clearSpace)}</p>` : ''}
${t.logo?.minWidthPx ? `<p><strong>Smallest width:</strong> ${esc(t.logo.minWidthPx)}px</p>` : ''}
${t.logo?.notes ? `<p class="muted">${esc(t.logo.notes)}</p>` : ''}

<h2>Colours</h2>
<div class="grid">
${t.colors.map((c) => `<div class="swatch"><div class="chip" style="background:${c.hex}"></div><div class="meta"><strong>${esc(c.name)}</strong> ${tag(c.source)}<br><code>${c.hex.toUpperCase()}</code> · ${esc(c.role || '')}<br><span class="muted">${esc(c.usage || '')}</span></div></div>`).join('\n')}
</div>

<h2>Contrast checks</h2>
${pairResults.length ? `<div class="wrap"><table><tr><th>Sample</th><th>Use</th><th>Ratio</th><th>Result</th></tr>
${pairResults.map((p) => `<tr><td><div class="sample" style="color:${p.fg.hex};background:${p.bg.hex}">${esc(p.fg.name)} on ${esc(p.bg.name)}</div></td><td>${esc(p.use)}</td><td>${fmt(p.ratio)}:1 (needs ${p.need}:1)</td><td class="${p.pass ? 'pass' : 'fail'}">${p.pass ? 'Pass' : 'Fail'}</td></tr>`).join('\n')}
</table></div>` : '<p class="muted">No colour pairs listed.</p>'}

<h2>Fonts</h2>
${t.fonts.map((f) => `<div style="margin-bottom:24px"><p style="font-family:var(--font-${f.role});font-size:32px;margin:0">${esc(f.family)}: The quick brown fox jumps over the lazy dog</p><p class="muted">${esc(f.role)} · weights ${(f.weights || [400]).join(', ')} · ${esc(f.licence || 'licence unknown')} ${tag(f.source)}</p></div>`).join('\n')}

<h2>Text sizes</h2>
<div class="wrap"><table>
${[...sizes].reverse().map(([n, px]) => `<tr><td style="width:90px"><code>${n}</code><br><span class="muted">${px}px</span></td><td style="font-size:${px}px;font-family:var(--font-${n.startsWith('h') ? headFont.role : bodyFont.role})">${esc(t.brand.name)}</td></tr>`).join('\n')}
</table></div>

<h2>Spacing and corners</h2>
<p>${spacing.map((s) => `<span style="display:inline-block;width:${s}px;height:${s}px;background:#999;margin-right:8px;vertical-align:bottom"></span>`).join('')}</p>
<p class="muted">Spacing steps: ${spacing.join(', ')}px. Corner radius: ${Object.entries(radius).map(([k, v]) => `${k} ${v}px`).join(', ')}.</p>
</main></body></html>
`;

// ---------- write ----------
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'tokens.css'), css);
writeFileSync(join(outDir, 'contrast-report.md'), report);
writeFileSync(join(outDir, 'brand-kit.html'), html);

const fails = pairResults.filter((p) => !p.pass);
console.log(`Built kit for ${t.brand.name} in ${outDir}`);
console.log(`  tokens.css, brand-kit.html, contrast-report.md`);
console.log(`  Contrast: ${pairResults.length - fails.length}/${pairResults.length} pairs pass.`);
for (const p of fails) console.log(`  FAIL ${p.fg.name} on ${p.bg.name} (${p.use}): ${fmt(p.ratio)}:1, needs ${p.need}:1 [text colour is ${p.fg.source}, background is ${p.bg.source}]`);
const proposed = [...t.colors, ...t.fonts].filter((x) => x.source === 'proposed').length;
console.log(`  ${proposed} proposed item(s) need sign-off.`);
