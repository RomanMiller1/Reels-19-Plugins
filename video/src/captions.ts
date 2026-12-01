import {beats, Beat, sec, wordF, words} from './timeline';

const norm = (s: string) => s.toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]/gu, '');
// on-screen wording that differs from the spoken word (requested by the author)
const ON_SCREEN: Record<string, string> = {'бесплатны': 'бесплатные'};
export const display = (w: string) => {
  const t = w.replace(/[.,!?;:]+$/u, '');
  return ON_SCREEN[t] ?? t;
};
const endsPhrase = (w: string) => /[.,!?;:—]$/u.test(w);

export type Kw = {from: number; to: number; text: string; beat: string; word: string};

/** Caption keyword chips: every sync whose action mentions "keyword chip '...'" (beats.json). */
export const keywords: Kw[] = [];
for (const b of beats) {
  for (const s of b.sync || []) {
    const m = /keyword chip '([^']+)'/.exec(s.do);
    if (!m) continue;
    const toks = m[1].split(/\s+/).map(norm);
    const n = toks.length;
    let found = -1;
    for (let j = s.i - n + 1; j <= s.i + n - 1 && found < 0; j++) {
      if (j < 0) continue;
      if (toks.every((t, q) => words[j + q] && norm(words[j + q].word) === t)) found = j;
    }
    if (found < 0) throw new Error('keyword not found ' + m[1]);
    keywords.push({from: found, to: found + n - 1, text: m[1], beat: b.id, word: s.word});
  }
}

export type Chunk = {beat: Beat; from: number; to: number; words: number[]; kw: Kw[]; start: number; end: number};

const ctaWord = (() => {
  const b = beats.find((x) => x.id === 'B22')!;
  return b.sync!.find((s) => s.word === 'пиши')!.i;
})();
export const CTA_WORD = ctaWord;

export const chunks: Chunk[] = [];
for (const b of beats) {
  if (b.layout === 'TITLE') continue;
  const idx = words.map((_, i) => i).filter((i) => wordF(i) >= b.from && wordF(i) < b.to! && i < ctaWord);
  // units: keyword phrases are atomic
  const units: number[][] = [];
  for (let k = 0; k < idx.length; k++) {
    const i = idx[k];
    const kw = keywords.find((x) => x.from === i);
    if (kw) {
      const u = [];
      for (let q = kw.from; q <= kw.to; q++) u.push(q);
      units.push(u);
      k += kw.to - kw.from;
    } else units.push([i]);
  }
  let cur: number[] = [];
  const flush = () => {
    if (cur.length) {
      chunks.push({beat: b, from: cur[0], to: cur[cur.length - 1], words: cur, kw: [], start: 0, end: 0});
      cur = [];
    }
  };
  for (const u of units) {
    const all = [...cur, ...u];
    const chars = all.map((i) => display(words[i].word)).join(' ').length;
    const gap = cur.length ? words[u[0]].start - words[cur[cur.length - 1]].end : 0;
    if (cur.length && (all.length > 3 || chars > 16 || gap > 0.6)) flush();
    cur.push(...u);
    if (endsPhrase(words[u[u.length - 1]].word)) flush();
  }
  flush();
}
for (const ch of chunks) {
  ch.kw = keywords.filter((k) => k.from >= ch.from && k.to <= ch.to);
  ch.start = wordF(ch.from);
}
for (let c = 0; c < chunks.length; c++) {
  const ch = chunks[c];
  const next = chunks[c + 1];
  ch.end = next && next.beat === ch.beat ? next.start : ch.beat.to!;
  if (ch.to < ctaWord && ch.end > wordF(ctaWord)) ch.end = wordF(ctaWord); // CTA mode: captions stop
}
export const chunkAt = (f: number) => chunks.find((c) => f >= c.start && f < c.end) || null;
export {sec};
