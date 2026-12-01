// print shots [start, end, mid-frame, category] from Main.tsx (uses the same phrase lookup)
import fs from 'node:fs';
const words = JSON.parse(fs.readFileSync('data/words.json', 'utf8'));
const src = fs.readFileSync('src/Main.tsx', 'utf8');
const WL = words.map((x) => ({w: x.w.replace(/\(\d\)$/, ''), s: x.s}));
const w = (phrase, n = 1) => {const p = phrase.split(' '); let c = 0; for (let i = 0; i + p.length <= WL.length; i++) if (p.every((x, k) => WL[i + k].w === x) && ++c === n) return WL[i].s; throw phrase;};
const VOICE_SEC = Number(src.match(/VOICE_SEC = ([\d.]+)/)[1]);
const re = /\{cat: '(\w+)', s: (w\([^)]*\)|0), e: (w\([^)]*\)|VOICE_SEC)/g;
const out = [];
for (const m of src.matchAll(re)) {const s = eval(m[2]), e = eval(m[3]); out.push([s, e, Math.round(((s + e) / 2) * 30), m[1]]);}
console.log(JSON.stringify(out));
