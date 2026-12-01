#!/usr/bin/env node
// Copy checker for our brand voice and the "never invent" rules.
// Usage: node check-copy.mjs <file> [more files...]   (or pipe text on stdin)
// Reads .md, .txt, .html or .json (render specs). Prints findings; exits 1 if there is any BLOCK finding.
// No dependencies: Node 18+.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

let avoid = [];
try { avoid = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'brand', 'identity.json'), 'utf8')).avoidNames?.names || []; } catch { /* no identity file */ }
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const files = process.argv.slice(2);
const inputs = files.length
  ? files.map((f) => [f, readFileSync(f, 'utf8')])
  : [['stdin', readFileSync(0, 'utf8')]];

// BLOCK = must not ship as is. WARN = voice issue, fix if you can. TODO = placeholder a person must fill.
const RULES = [
  ['BLOCK', 'price or money amount (prices are not set)', /(?:[$€£₪]\s?\d[\d,.]*k?|\b\d[\d,.]*\s?(?:k\s)?(?:usd|eur|gbp|nis|ils|shekels?|dollars?)\b|\bper (?:month|hour)\b[^.\n]{0,20}\d|\d[^.\n]{0,20}\/\s?(?:mo|month)\b)/gi],
  ['BLOCK', 'statistic or result figure (no data behind it yet)', /\b\d+(?:\.\d+)?\s?(?:%|x\b|times (?:more|faster|better))|\b\d+\+?\s(?:hours?|clients?|customers?|businesses|leads|agents built|years)\s(?:saved|served|helped|of experience|a week|per week|back)\b|\bsaved? (?:you )?\d+|\b\d[\d,]*\+?\s(?:happy\s)?(?:clinics|clients|customers|businesses|brands|companies|users)\b/gi],
  ['BLOCK', 'testimonial / review / client proof (we have none yet)', /(?:\btestimonial\b(?!:\s*add when)|★|\b\d(?:\.\d)?\s?stars?\b|\btrusted by\b|\bour clients (?:say|love)\b|^\s*[—–-]\s?[A-Z][a-z]+ [A-Z][a-z]+,)/gim],
  ['BLOCK', 'promise against the offer (a person is always involved)', /\b(?:fully automated|set (?:it )?and forget|no humans?|without (?:any )?humans?|guaranteed?|100% hands[- ]off)\b/gi],
  ['WARN', 'jargon from the "avoid" list in brand/voice.md', /\b(?:leverag\w*|synerg\w*|unlock\w*|empower\w*|revolutioni[sz]\w*|cutting[- ]edge|game[- ]?changer|seamless(?:ly)?|robust|best[- ]in[- ]class|world[- ]class|next[- ]gen|ecosystem|journey|in today's|the power of ai|transformative)\b/gi],
  ['WARN', 'em dash (use a full stop or comma)', /—/g],
  ['WARN', 'shouting: ALL CAPS words', /\b[A-Z]{4,}(?:\s+[A-Z]{3,})+\b/g],
  ['WARN', 'fake urgency', /\b(?:only \d+ (?:spots?|places?) left|act now|limited time|don't miss out)\b/gi],
  ...(avoid.length ? [['BLOCK', 'names a company we must not mention (identity.json avoidNames)', new RegExp(avoid.map(escRe).join('|'), 'gi')]] : []),
  ['TODO', 'placeholder to fill before publishing', /\[(?:price|website|email|@?handle|testimonial|tbc)[^\]]*\]/gi],
];

let blocks = 0, total = 0;
for (const [name, raw] of inputs) {
  // For HTML, check visible text only; for JSON specs, check string values only.
  let text = raw;
  if (/\.html?$/i.test(name)) text = raw.replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/gi, '').replace(/<[^>]+>/g, ' ');
  if (/\.json$/i.test(name)) { try { const out = []; JSON.parse(raw, (k, v) => { if (typeof v === 'string' && !['layout', 'background', 'id', 'dir', 'lang'].includes(k)) out.push(v); return v; }); text = out.join('\n'); } catch { /* treat as text */ } }
  const lines = text.split('\n');
  const findings = [];
  lines.forEach((line, i) => {
    for (const [sev, label, re] of RULES) {
      re.lastIndex = 0;
      for (const m of line.matchAll(re)) findings.push({ sev, label, line: i + 1, hit: m[0].trim() });
    }
    const exclaims = (line.match(/!/g) || []).length;
    if (exclaims > 1) findings.push({ sev: 'WARN', label: 'more than one exclamation mark', line: i + 1, hit: line.trim().slice(0, 60) });
    for (const sentence of line.split(/(?<=[.?!])\s+/)) {
      const words = sentence.trim().split(/\s+/).filter(Boolean).length;
      if (words > 28 && !/^[|#>-]/.test(sentence.trim())) findings.push({ sev: 'WARN', label: `long sentence (${words} words; aim for under 20)`, line: i + 1, hit: sentence.trim().slice(0, 60) + '…' });
    }
  });
  total += findings.length;
  blocks += findings.filter((f) => f.sev === 'BLOCK').length;
  console.log(`\n${name}: ${findings.length ? findings.length + ' finding(s)' : 'clean'}`);
  for (const f of findings) console.log(`  ${f.sev.padEnd(5)} line ${f.line}: ${f.label}  →  "${f.hit}"`);
}
console.log(`\n${blocks ? `${blocks} BLOCK finding(s): fix or replace with a placeholder before this goes out.` : 'No BLOCK findings.'}${total - blocks ? ` ${total - blocks} WARN/TODO.` : ''}`);
process.exit(blocks ? 1 : 0);
