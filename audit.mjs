#!/usr/bin/env node
/**
 * content-audit — does a stranger know what you're for?
 *
 * your instagram export  →  claude (your auth)  →  audit.html
 *
 * two halves:
 *   MECHANICAL (this file, no model)  — which of the four surfaces you actually run, your real
 *                                       cadence, and the shape of what you publish.
 *   JUDGMENT (your claude, one call)  — whether a stranger could tell what you do and who it's for,
 *                                       graded against standard.md.
 *
 * nothing leaves your machine except the text of your own captions, to your own claude.
 *
 * Requires the Claude Code CLI on your PATH (`claude`), node 18+.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const HERE = path.dirname(new URL(import.meta.url).pathname);

// ── find the export ─────────────────────────────────────────────────
// instagram's "download your information" ships a folder whose exact shape has changed several
// times. rather than hardcode one layout, walk it and pick up anything that looks like content.
const CONTENT_HINTS = /(posts?|reels?|stories|igtv|profile|account_information)[\w-]*\.json$/i;

function findJson(dir, out = [], depth = 0) {
  if (depth > 6) return out;
  let entries = [];
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) findJson(p, out, depth + 1);
    else if (CONTENT_HINTS.test(e.name)) out.push(p);
  }
  return out;
}

// instagram nests captions in a few different places depending on export vintage
function harvest(node, acc, kind) {
  if (node == null) return;
  if (Array.isArray(node)) { for (const n of node) harvest(n, acc, kind); return; }
  if (typeof node !== 'object') return;

  const title = node.title ?? node.caption ?? null;
  const ts = node.creation_timestamp ?? node.taken_at ?? node.timestamp ?? null;
  const mediaCaption = node.media?.[0]?.title ?? null;
  const text = (typeof title === 'string' && title.trim()) ? title
             : (typeof mediaCaption === 'string' && mediaCaption.trim()) ? mediaCaption : null;

  if (text || ts) {
    const when = Number(ts) || Number(node.media?.[0]?.creation_timestamp) || null;
    if (text && text.length > 1) acc.push({ kind, text: text.trim(), ts: when });
  }
  for (const v of Object.values(node)) harvest(v, acc, kind);
}

function kindOf(file) {
  const f = path.basename(file).toLowerCase();
  if (/reel/.test(f)) return 'reel';
  if (/stor/.test(f)) return 'story';
  if (/igtv|video/.test(f)) return 'long-form';
  if (/post/.test(f)) return 'post';
  return 'other';
}

function loadExport(dir) {
  const files = findJson(dir);
  if (!files.length) {
    throw new Error(
      `no instagram export json found under "${dir}".\n\n` +
      `  in the instagram app: settings → accounts center → your information and permissions →\n` +
      `  download your information → choose JSON (not HTML). unzip it, then point at the folder:\n\n` +
      `      node audit.mjs ~/Downloads/instagram-yourname\n`);
  }
  const items = [];
  for (const f of files) {
    let json;
    try { json = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { continue; }
    harvest(json, items, kindOf(f));
  }
  // de-dupe: the same caption often appears in several nested shapes
  const seen = new Set();
  return items.filter(i => {
    const k = i.text.slice(0, 120);
    if (seen.has(k)) return false;
    seen.add(k); return true;
  });
}

// ── the mechanical half ─────────────────────────────────────────────
function mechanics(items) {
  const byKind = {};
  for (const i of items) byKind[i.kind] = (byKind[i.kind] || 0) + 1;

  const dated = items.filter(i => i.ts).sort((a, b) => a.ts - b.ts);
  let weeks = 0, perWeek = 0, gaps = [];
  if (dated.length > 1) {
    const span = (dated.at(-1).ts - dated[0].ts) / 604800; // seconds → weeks
    weeks = Math.max(1, Math.round(span));
    perWeek = +(dated.length / weeks).toFixed(1);
    for (let i = 1; i < dated.length; i++) {
      const d = (dated[i].ts - dated[i - 1].ts) / 86400;
      if (d >= 7) gaps.push(Math.round(d));
    }
  }

  const lens = items.map(i => i.text.length).sort((a, b) => a - b);
  const median = lens.length ? lens[Math.floor(lens.length / 2)] : 0;

  // the four surfaces (icp: most run one and call the gap a content problem)
  const surfaces = {
    'short-form': (byKind.reel || 0) + (byKind.post || 0) > 0,
    'stories': (byKind.story || 0) > 0,
    'long-form': (byKind['long-form'] || 0) > 0,
    'dms': null, // never visible in an export — reported as unknown, never as absent
  };

  return {
    total: items.length, byKind, weeks, perWeek, medianCaption: median,
    longestGapDays: gaps.length ? Math.max(...gaps) : 0,
    gapsOver7d: gaps.length,
    surfaces,
  };
}

// ── run claude ──────────────────────────────────────────────────────
function claude(p) {
  return new Promise((resolve, reject) => {
    const bin = process.env.CLAUDE_BIN || 'claude';
    const proc = spawn(bin, ['-p', '--model', 'sonnet', '--output-format', 'text'], { stdio: ['pipe', 'pipe', 'pipe'] });
    let out = '', err = '';
    proc.on('error', () => reject(new Error(
      `couldn't run "${bin}".\n  install the Claude Code CLI (https://claude.com/claude-code), or point at it:\n      CLAUDE_BIN=/full/path/to/claude node audit.mjs <folder>`)));
    proc.stdout.on('data', d => out += d);
    proc.stderr.on('data', d => err += d);
    proc.on('close', c => c !== 0 ? reject(new Error(err.slice(0, 300) || `claude exited ${c}`)) : resolve(out.trim()));
    proc.stdin.write(p); proc.stdin.end();
  });
}

const json = raw => {
  const s = raw.indexOf('{'), e = raw.lastIndexOf('}');
  if (s < 0) throw new Error('claude returned no JSON:\n' + raw.slice(0, 400));
  return JSON.parse(raw.slice(s, e + 1));
};

function buildPrompt(items, mech, standard) {
  const sample = items.slice(-60).map((i, n) => `[${n + 1}·${i.kind}] ${i.text.replace(/\s+/g, ' ').slice(0, 400)}`).join('\n\n');
  return `You are auditing one person's social content for POSITIONING. Not their editing, not their hooks. Whether a stranger could tell what they do, who it is for, and why it would matter to them.

Grade against this standard:

${standard}

Here is what they actually publish. ${items.length} pieces, most recent last:

${sample}

Mechanical read already computed (do not recompute, use it): ${JSON.stringify(mech)}

Return ONLY this JSON:
{
  "what_a_stranger_would_say": "in one sentence, what a stranger scrolling this would say you do. be honest and unflattering if it is vague — that IS the finding.",
  "who_it_speaks_to": "who this content is actually written for, based on the language used. name the reader it assumes.",
  "who_it_should_speak_to": "who it is trying to reach, based on what they seem to sell. if these two differ, that gap is the headline finding.",
  "grades": [
    {"name":"legibility","score":1-10,"verdict":"can a stranger name what you do in 5 seconds","evidence":"quote a real caption"},
    {"name":"distinction","score":1-10,"verdict":"do you sound like everyone else in this category","evidence":"quote a real caption"},
    {"name":"buyer vs peer","score":1-10,"verdict":"are you talking to a buyer or performing for peers","evidence":"quote a real caption"},
    {"name":"decision path","score":1-10,"verdict":"does anything turn interest into a next step","evidence":"quote a real caption"}
  ],
  "the_one_thing": "the single change that would move this most. specific, and doable this week.",
  "what_this_cannot_tell_you": "one honest sentence about what this audit could not see from captions alone."
}

Rules: quote only text that actually appears above. Never invent a caption. If something cannot be judged from the text, say so rather than guessing. Be direct — a soft audit is a useless one.`;
}

// ── render ──────────────────────────────────────────────────────────
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function render(r, mech) {
  const bar = n => `<div class="bar"><i style="width:${n * 10}%"></i></div>`;
  const surf = Object.entries(mech.surfaces).map(([k, v]) =>
    `<li class="${v === null ? 'unk' : v ? 'on' : 'off'}">${k}${v === null ? ' <span>not visible in an export</span>' : v ? '' : ' <span>nothing found</span>'}</li>`).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>content audit</title><style>
:root{--bg:#f5f1e9;--card:#fbf9f5;--ink:#0a0806;--body:#3b352d;--soft:#5c554a;--label:#6f6759;
--gilt:#a07a30;--giltink:#7d5f2e;--pen:#7a3b2e;--hair:rgba(10,8,6,.12);--hair2:rgba(10,8,6,.26)}
*{margin:0;padding:0;box-sizing:border-box}
body{background:var(--bg);color:var(--body);font:300 16px/1.65 ui-sans-serif,-apple-system,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased}
main{max-width:760px;margin:0 auto;padding:7vh 6vw 12vh}
.eyebrow{font-size:11px;letter-spacing:.3em;text-transform:uppercase;color:var(--giltink);margin-bottom:18px}
h1{font:300 clamp(1.9rem,5vw,2.9rem)/1.08 Georgia,serif;color:var(--ink);letter-spacing:-.02em;max-width:20ch}
.lede{margin-top:20px;color:var(--soft);max-width:58ch}
section{border-top:1px solid var(--hair);margin-top:38px;padding-top:30px}
h2{font:400 1.15rem/1.3 Georgia,serif;color:var(--ink)}
.label{font-size:10.5px;letter-spacing:.22em;text-transform:uppercase;color:var(--label);margin-bottom:8px}
p{margin-top:12px;max-width:62ch}
.big{font:300 1.3rem/1.45 Georgia,serif;color:var(--ink);margin-top:10px;max-width:40ch}
.gap{background:var(--card);border:1px solid var(--hair2);border-left:2.5px solid var(--pen);padding:18px 22px;margin-top:20px}
.gap b{color:var(--ink);font-weight:400}
.grade{margin-top:22px}
.grade .row{display:grid;grid-template-columns:11rem 1fr;gap:14px;align-items:start;padding:14px 0;border-top:1px solid var(--hair)}
.grade .n{color:var(--ink)}
.bar{height:3px;background:rgba(10,8,6,.10);border-radius:2px;margin:8px 0 10px;max-width:220px}
.bar i{display:block;height:100%;background:var(--gilt);border-radius:2px}
.q{color:var(--soft);font-style:italic;font-size:.93rem;border-left:1px solid var(--hair2);padding-left:12px;margin-top:8px}
ul.s{list-style:none;margin-top:14px}
ul.s li{padding:7px 0 7px 24px;position:relative;border-bottom:1px solid var(--hair)}
ul.s li::before{position:absolute;left:2px;content:"●";color:var(--gilt)}
ul.s li.off::before{content:"○";color:var(--pen)}
ul.s li.unk::before{content:"–";color:var(--label)}
ul.s li span{color:var(--label);font-size:.85rem}
table{width:100%;border-collapse:collapse;margin-top:14px;font-size:.94rem}
td{padding:9px 0;border-bottom:1px solid var(--hair)}td:first-child{color:var(--ink)}
td.n{text-align:right;color:var(--giltink);font-variant-numeric:tabular-nums}
footer{margin-top:44px;padding-top:18px;border-top:1px solid var(--hair);font-size:.82rem;color:var(--label)}
a{color:var(--giltink)}
</style></head><body><main>
<div class="eyebrow">content audit</div>
<h1>${esc(r.what_a_stranger_would_say)}</h1>
<p class="lede">that is what your last ${mech.total} pieces say you do, read cold by someone who has never heard of you.</p>

<section>
  <div class="label">the gap</div>
  <p><b>it speaks to:</b> ${esc(r.who_it_speaks_to)}</p>
  <p><b>it needs to speak to:</b> ${esc(r.who_it_should_speak_to)}</p>
  <div class="gap"><b>the one thing:</b> ${esc(r.the_one_thing)}</div>
</section>

<section>
  <div class="label">graded</div>
  <div class="grade">${r.grades.map(g => `
    <div class="row"><div class="n">${esc(g.name)}<br><span style="color:var(--giltink)">${g.score}/10</span></div>
    <div>${bar(g.score)}<div>${esc(g.verdict)}</div><div class="q">${esc(g.evidence)}</div></div></div>`).join('')}
  </div>
</section>

<section>
  <div class="label">the four surfaces</div>
  <p>most people run one of these and treat the rest as polish. they are not polish, they are the minutes.</p>
  <ul class="s">${surf}</ul>
</section>

<section>
  <div class="label">what you actually publish</div>
  <table>
    <tr><td>pieces analysed</td><td class="n">${mech.total}</td></tr>
    <tr><td>over roughly</td><td class="n">${mech.weeks} weeks</td></tr>
    <tr><td>average per week</td><td class="n">${mech.perWeek}</td></tr>
    <tr><td>gaps longer than a week</td><td class="n">${mech.gapsOver7d}</td></tr>
    <tr><td>longest silence</td><td class="n">${mech.longestGapDays} days</td></tr>
    <tr><td>median caption length</td><td class="n">${mech.medianCaption} chars</td></tr>
  </table>
</section>

<section>
  <div class="label">what this could not see</div>
  <p>${esc(r.what_this_cannot_tell_you)}</p>
  <p>it read your captions and your posting shape. it did not see your reach, who actually followed
  you and why, what your DMs look like, or whether any of this turns into a conversation. those live
  in your insights and your inbox, not your export.</p>
</section>

<footer>content-audit · one module out of breakloopOS, free ·
<a href="https://breakloop.studio/content">breakloop.studio/content</a></footer>
</main></body></html>`;
}

// ── main ────────────────────────────────────────────────────────────
const dir = process.argv[2];
const outArg = process.argv.indexOf('-o');
const outFile = outArg > -1 ? process.argv[outArg + 1] : 'audit.html';

if (!dir || dir === '-h' || dir === '--help') {
  console.log(`
content-audit — does a stranger know what you're for?

  node audit.mjs <your-instagram-export-folder>
  node audit.mjs ~/Downloads/instagram-yourname -o me.html

getting the export (2 minutes, no api keys):
  instagram app → settings → accounts center → your information and permissions
  → download your information → JSON (not HTML) → unzip → point at the folder.
`);
  process.exit(0);
}

try {
  const standard = fs.readFileSync(path.join(HERE, 'standard.md'), 'utf8');
  process.stderr.write('reading your export… ');
  const items = loadExport(dir);
  if (items.length < 5) throw new Error(`only found ${items.length} pieces with text. is this the JSON export (not HTML)?`);
  const mech = mechanics(items);
  process.stderr.write(`${items.length} pieces\nreading them as a stranger would… `);
  const r = json(await claude(buildPrompt(items, mech, standard)));
  if (!Array.isArray(r.grades) || !r.grades.length) throw new Error('claude returned no grades');
  fs.writeFileSync(outFile, render(r, mech));
  process.stderr.write(`done\n\n  → ${outFile}\n\n`);
} catch (e) {
  process.stderr.write(`\n${e.message}\n\n`);
  process.exit(1);
}
