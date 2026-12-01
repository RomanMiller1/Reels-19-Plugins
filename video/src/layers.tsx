import React from 'react';
import {Img, OffthreadVideo, staticFile} from 'remotion';
import * as L from 'lucide-react';
import {C, DISPLAY} from './brand';
import {clamp01, easeOutCubic, exitAt, lerp, lin, spr} from './anim';
import {beat, beats, Beat, LEAD, sec, SRC_FRAMES, syncF, wordF, words} from './timeline';
import {chunkAt, CTA_WORD, display} from './captions';
import {fitFontSize} from './fonts';
import {Chip, Cursor, Handles, Header, RMMark} from './ui';

/* ---------------- source video helpers ---------------- */
export const SourceFrame: React.FC<{f: number; style: React.CSSProperties}> = ({f, style}) =>
  f < SRC_FRAMES ? (
    <OffthreadVideo src={staticFile('source.mp4')} muted style={style} />
  ) : (
    <Img src={staticFile('last_frame.jpg')} style={style} />
  );

/* ---------------- 5.4 Captions ---------------- */
// v2 layout: everything sits higher, away from the Instagram name / caption overlay at the bottom
export const CAP_Y: Record<string, number> = {SPLIT: 868, CARD: 1370, TITLE: 1130, HUB: 1380, FULLFACE: 1300};
const CAP_SIZE = 76;
const CAP_MAX_W = 800; // centred at 540 → stays inside the safe zone x 60–940

export const Captions: React.FC<{f: number}> = ({f}) => {
  const ch = chunkAt(f);
  if (!ch) return null;
  const full = ch.beat.layout === 'FULLFACE';
  const y = CAP_Y[ch.beat.layout];
  const text = ch.words.map((i) => display(words[i].word)).join(' ');
  const size = fitFontSize(text, "'Inter Display'", 900, CAP_SIZE, CAP_MAX_W - 2 * 23 * ch.kw.length);
  const color = full ? C.white : C.ink;
  const shadow = full ? '0 4px 24px rgba(0,0,0,.45)' : undefined;
  const wordEl = (i: number) => {
    const t = wordF(i);
    const p = easeOutCubic(lin(f, t, t + 4));
    return (
      <span key={i} style={{display: 'inline-block', opacity: p, transform: `translateY(${12 * (1 - p)}px)`}}>{display(words[i].word)}</span>
    );
  };
  const parts: React.ReactNode[] = [];
  for (let i = ch.from; i <= ch.to; i++) {
    const kw = ch.kw.find((k) => k.from === i);
    if (kw) {
      // v2: the words appear as plain caption text; on the LAST word of the phrase the accent chip wipes over them
      // (padding is reserved from the start, so nothing jumps and there is never an empty box)
      const inner = (c?: string) => {
        const out: React.ReactNode[] = [];
        for (let q = kw.from; q <= kw.to; q++) {
          // inside the chip the words are fully drawn: the wipe itself writes them in
          out.push(c ? <span key={q} style={{display: 'inline-block'}}>{display(words[q].word)}</span> : wordEl(q));
          if (q < kw.to) out.push(<span key={'g' + q} style={{display: 'inline-block', width: size * 0.26}} />);
        }
        return <span style={{color: c}}>{out}</span>;
      };
      const at = wordF(kw.to) - LEAD;
      const p = easeOutCubic(lin(f, at, at + 6));
      const padY = Math.round(size * 0.13 + 3);
      const padX = Math.round(size * 0.3);
      parts.push(
        <span key={'k' + i} style={{position: 'relative', display: 'inline-block', padding: `${padY}px ${padX}px`}}>
          {inner()}
          {f >= at && (
            <span style={{position: 'absolute', inset: 0, padding: `${padY}px ${padX}px`, background: C.accent, color: C.white, borderRadius: 12,
              textShadow: 'none', boxShadow: full ? '0 4px 24px rgba(0,0,0,.25)' : undefined, clipPath: `inset(0 ${(1 - p) * 100}% 0 0 round 12px)`}}>
              {inner(C.white)}
            </span>
          )}
        </span>,
      );
      i = kw.to;
    } else parts.push(wordEl(i));
    if (i < ch.to) parts.push(<span key={'s' + i} style={{display: 'inline-block', width: size * 0.26}} />);
  }
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: y, transform: 'translateY(-50%)', display: 'flex', justifyContent: 'center',
      alignItems: 'center', fontFamily: DISPLAY, fontWeight: 900, fontSize: size, lineHeight: 1.05, color, textShadow: shadow,
      whiteSpace: 'nowrap', letterSpacing: '-0.01em'}}>
      {parts}
    </div>
  );
};

/* ---------------- FULLFACE (B03, B22) ---------------- */
const pushAt = (f: number, at: number) =>
  f < at ? 0 : f < at + 3 ? 0.02 * ((f - at) / 3) : f < at + 9 ? 0.02 * (1 - (f - at - 3) / 6) : 0;

export const FullFace: React.FC<{f: number; b: Beat}> = ({f, b}) => {
  const kws = (b.sync || []).map((s) => sec(s.t));
  const s = 1 + 0.05 * lin(f, b.from, b.to!) + kws.reduce((acc, k) => acc + pushAt(f, k), 0);
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', background: '#000'}}>
      <SourceFrame f={f} style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, transform: `scale(${s})`,
        transformOrigin: '540px 820px'}} />
    </div>
  );
};

/* ---------------- CTA (B22) ---------------- */
export const Cta: React.FC<{f: number}> = ({f}) => {
  const b = beat('B22');
  const fromW = CTA_WORD;
  if (f < wordF(fromW)) return null;
  const line = [fromW, fromW + 1, fromW + 2];
  const chipAt = syncF(b, 'комментариях') - LEAD;
  const sp = spr(f - chipAt, {damping: 11, stiffness: 200});
  const lineText = line.map((i) => display(words[i].word)).join(' ');
  const size = fitFontSize(lineText, "'Inter Display'", 900, 80, 800);
  return (
    <>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1180, transform: 'translateY(-50%)', textAlign: 'center', fontFamily: DISPLAY,
        fontWeight: 900, fontSize: size, color: C.white, textShadow: '0 4px 24px rgba(0,0,0,.45)', letterSpacing: '-0.01em', whiteSpace: 'nowrap'}}>
        {line.map((i, n) => {
          const p = easeOutCubic(lin(f, wordF(i), wordF(i) + 4));
          return (
            <span key={i} style={{display: 'inline-block', opacity: p, transform: `translateY(${12 * (1 - p)}px)`, marginRight: n < 2 ? size * 0.26 : 0}}>
              {display(words[i].word)}
            </span>
          );
        })}
      </div>
      {f >= chipAt && (
        <div style={{position: 'absolute', left: 0, right: 0, top: 1292, transform: `translateY(-50%) scale(${0.6 + 0.4 * sp})`, display: 'flex',
          justifyContent: 'center', transformOrigin: '540px 50%'}}>
          <Chip text="CLAUDE" size={92} f={f} at={chipAt} style={{boxShadow: '0 8px 30px rgba(0,0,0,.3)'}} />
        </div>
      )}
    </>
  );
};

/* ---------------- 5.5 FaceBox ---------------- */
export const FACE = {x: 108, y: 1000, w: 864, h: 940}; // v3: square-ish, runs past the bottom edge
const K = 0.92; // source scale inside the box
const SRC_TOP = 489; // frame y of the source's top row → head top (src ≈479) lands at ≈930, ~70 px above the box
// head strip from tools/head_matte.py: source rows 400..576 with alpha
const STRIP_Y0 = 400;
const STRIP_H = 176;
const FACE_LAYOUTS = ['SPLIT'];

type Run = {from: number; to: number; next?: Beat};
const runs: Run[] = [];
for (const b of beats) {
  const last = runs[runs.length - 1];
  if (!FACE_LAYOUTS.includes(b.layout)) continue;
  if (last && last.to === b.from) last.to = b.to!;
  else runs.push({from: b.from, to: b.to!});
}
runs.forEach((r) => (r.next = beats.find((b) => b.from === r.to)));

export const FaceBox: React.FC<{f: number}> = ({f}) => {
  const run = runs.find((r) => f >= r.from && f < r.to + 12);
  if (!run) return null;
  const toFull = !run.next || run.next.layout === 'FULLFACE';
  const toHub = run.next?.layout === 'HUB';
  if (toFull && f >= run.to) return null;
  let dy = 0;
  let o = 1;
  let s = 1;
  // v3: no sliding in/out — the box pops in with the layout (scale 0.96→1 + fade, 6f) and fades out like other elements
  if (run.from > 0) {
    const pin = spr(f - run.from, {damping: 20, stiffness: 220, mass: 0.8});
    s = 0.96 + 0.04 * pin;
    o = clamp01((f - run.from) / 5);
  }
  if (f >= run.to - 4 && !toFull) {
    if (toHub) {
      const p = lin(f, run.to, run.to + 8);
      o *= 1 - p;
      s *= 1 - 0.04 * p;
    } else {
      const x = exitAt(f, run.to - 4);
      o *= x.o;
      s *= x.s;
    }
  }
  if ((toHub && f >= run.to + 8) || (!toHub && f >= run.to + 6)) return null;
  // B01 resize-by-cursor: 62% → 100% width over 14 frames, grabbed at frame 2
  let w = FACE.w;
  let cursor: React.ReactNode = null;
  if (run.from === 0) {
    const grab = 2;
    const p = easeOutCubic(lin(f, grab, grab + 14));
    w = lerp(FACE.w * 0.62, FACE.w, p);
    const hx = FACE.x + w;
    const hy = FACE.y + FACE.h / 2;
    const leave = lin(f, grab + 18, grab + 30);
    if (leave < 1) {
      cursor = <Cursor x={hx + 4 + 60 * leave} y={hy + 6 + 120 * leave} o={1 - leave} pressed={f >= grab && f < grab + 15} />;
    }
  }
  const vw = 1080 * K;
  const vx = (w - vw) / 2;
  const vy = SRC_TOP - FACE.y;
  const stripTop = vy + STRIP_Y0 * K;
  const stripH = STRIP_H * K;
  const cutAt = 4; // the head covers the top border line
  return (
    <>
      <div style={{position: 'absolute', left: FACE.x, top: FACE.y + dy, width: w, height: FACE.h, opacity: o, transform: `scale(${s})`}}>
        <div style={{position: 'absolute', inset: 0, overflow: 'hidden', background: '#111'}}>
          <SourceFrame f={f} style={{position: 'absolute', left: vx, top: vy, width: vw, height: 1920 * K}} />
        </div>
        <div style={{position: 'absolute', inset: -1.5, border: `3px solid ${C.accent}`}} />
        <Handles w={w} h={FACE.h} />
        {/* level 2: the head comes out over the top edge of the frame */}
        {f < SRC_FRAMES && (
          <div style={{position: 'absolute', left: vx, top: stripTop, width: vw, height: stripH,
            clipPath: `inset(0 ${Math.max(0, vx + vw - w) + 0}px ${stripTop + stripH - cutAt}px ${Math.max(0, -vx)}px)`}}>
            <OffthreadVideo src={staticFile('head_matte.webm')} transparent muted style={{width: vw, height: stripH, display: 'block'}} />
          </div>
        )}
      </div>
      {cursor}
    </>
  );
};

/* ---------------- 5.9 Hub ---------------- */
const ICONS = ['Plug', 'Code', 'Search', 'Globe', 'Shield', 'Zap', 'Terminal', 'Database', 'GitBranch', 'Sparkles', 'Eye', 'FileText', 'Lock',
  'BarChart3', 'MessageSquare', 'Layers', 'Cpu', 'Link', 'Image', 'Clock', 'List', 'Bug', 'Wand2', 'Paintbrush', 'Mail'];

export type HubT = {start: number; lit0: number; lit1: number};
export const hubTimes = (): HubT => {
  const b = beat('B02');
  return {start: b.from, lit0: syncF(b, 'Claude'), lit1: syncF(b, 'лучше')};
};
export const tileLitAt = (k: number, t: HubT) => t.lit0 + ((t.lit1 - t.lit0) * k) / 24;

export const Hub: React.FC<{f: number; t: HubT; cx?: number; cy?: number; still?: boolean}> = ({f, t, cx = 540, cy = 840, still}) => {
  const R = 410;
  const cIn = still ? 1 : spr(f - t.start, {damping: 14, stiffness: 170});
  const litCount = TILE_IDX.filter((k) => still || f >= tileLitAt(k, t)).length;
  const done = still || f >= t.lit1;
  const markP = still ? 1 : clamp01((f - t.lit1) / 6);
  const markColor = mix(C.ink, C.accent, markP);
  const filled = Math.round((10 * litCount) / 25);
  const lines: React.ReactNode[] = [];
  const tiles: React.ReactNode[] = [];
  TILE_IDX.forEach((k) => {
    const a = -Math.PI / 2 + (k * 2 * Math.PI) / 25;
    const tx = cx + R * Math.cos(a);
    const ty = cy + R * Math.sin(a);
    const appear = still ? 1 : spr(f - (t.start + 3 + k), {damping: 9, stiffness: 210});
    const litF = tileLitAt(k, t);
    const lit = still || f >= litF;
    const draw = still ? 1 : clamp01((f - litF) / 4);
    const r0 = 210;
    const r1 = R - 46;
    const x0 = cx + r0 * Math.cos(a);
    const y0 = cy + r0 * Math.sin(a);
    const x1 = cx + r1 * Math.cos(a);
    const y1 = cy + r1 * Math.sin(a);
    lines.push(
      <g key={k} opacity={clamp01(appear)}>
        <line x1={x0} y1={y0} x2={x1} y2={y1} stroke={C.silver} strokeWidth={2} strokeDasharray="6 8" />
        {lit && <line x1={x0} y1={y0} x2={lerp(x0, x1, draw)} y2={lerp(y0, y1, draw)} stroke={C.accent} strokeWidth={3} strokeLinecap="round" />}
      </g>,
    );
    const Icon = (L as any)[ICONS[k]];
    const pop = lit && !still ? 1 + 0.12 * Math.sin(Math.PI * clamp01((f - litF) / 6)) : 1;
    tiles.push(
      <div key={k} style={{position: 'absolute', left: tx - 42, top: ty - 42, width: 84, height: 84, borderRadius: 20,
        background: lit ? C.accent : C.white, boxShadow: '0 10px 26px rgba(23,25,28,.13)', display: 'flex', alignItems: 'center',
        justifyContent: 'center', transform: `scale(${Math.max(0, appear) * pop})`}}>
        <Icon size={40} color={lit ? C.white : C.ink} strokeWidth={2} />
      </div>,
    );
  });
  const chipAt = t.lit1 + 3;
  return (
    <>
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>{lines}</svg>
      <div style={{position: 'absolute', left: cx - 202.5, top: cy - 202.5, width: 405, height: 405, borderRadius: '50%', background: C.white,
        boxShadow: '0 26px 70px rgba(23,25,28,.16)', transform: `scale(${cIn})`, display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', gap: 28}}>
        <RMMark height={120} color={markColor} />
        <div style={{display: 'flex', gap: 6}}>
          {Array.from({length: 10}, (_, i) => (
            <div key={i} style={{width: 18, height: 18, borderRadius: 4, background: i < filled ? C.accent : '#E6E7E9'}} />
          ))}
        </div>
      </div>
      {tiles}
      {(still || (done && f >= chipAt)) && (
        <div style={{position: 'absolute', left: cx + 205, top: cy - 205, transform: `translate(-50%, -50%) scale(${still ? 1 : 0.5 + 0.5 * spr(f - chipAt, {damping: 9, stiffness: 240})})`,
          transformOrigin: '50% 50%'}}>
          <Chip text="×10" size={64} f={f} at={chipAt} instant={still} style={{boxShadow: '0 10px 30px rgba(41,88,217,.35)'}} />
        </div>
      )}
    </>
  );
};
const TILE_IDX = Array.from({length: 25}, (_, i) => i);
const mix = (a: string, b: string, p: number) => {
  const h = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
  const [x, y] = [h(a), h(b)];
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * p)).join(',')})`;
};

/* ---------------- Hook header (B01 → B02) ---------------- */
export const HookHeader: React.FC<{f: number}> = ({f}) => {
  const b1 = beat('B01');
  const b2 = beat('B02');
  if (f >= b2.to!) return null; // hard cut into FULLFACE
  const p = spr(f - b2.from, {damping: 26, stiffness: 170, mass: 1});
  return (
    <Header f={f} title={b1.header!.title} chip={b1.header!.chip} titleAt={0} chipAt={0} instant titleY={lerp(236, 236, p)} chipY={lerp(314, 314, p)} />
  );
};

/* ---------------- TITLE: «Плагин номер N» + name ---------------- */
export const TitleLayer: React.FC<{f: number}> = ({f}) => {
  const b = beats.find((x) => x.layout === 'TITLE' && f >= x.from && f < x.to! + 2);
  if (!b) return null;
  const ex = exitAt(f, b.to! - 4);
  if (ex.gone) return null;
  const chipAt = sec(b.header!.chip_on_word_t!) - LEAD;
  const lines = b.name!.text.split('\n');
  const lineAt = [sec(b.name!.on_word_t), b.name!.line2_on_word_t !== undefined ? sec(b.name!.line2_on_word_t) : sec(b.name!.on_word_t)];
  // v2: the name sits in the caption slot on one line (parts of a two-part name still appear on their own words)
  const size = fitFontSize(lines.join(' '), "'Inter Display'", 900, 96, 800, -0.015);
  const at0 = lineAt[0];
  const p = easeOutCubic(lin(f, at0, at0 + 6));
  const sc = f < at0 + 6 ? lerp(1, 1.04, p) : 1 + 0.04 * (1 - easeOutCubic(lin(f, at0 + 6, at0 + 12)));
  return (
    <div style={{position: 'absolute', inset: 0, opacity: ex.o, transform: `scale(${ex.s})`, transformOrigin: '540px 700px'}}>
      <Header f={f} title={b.header!.title} chip={b.header!.chip} titleAt={b.from} chipAt={Math.max(chipAt, b.from + 4)} titleY={250} chipY={330} />
      {f >= at0 && (
        <div style={{position: 'absolute', left: 0, right: 0, top: CAP_Y.TITLE, transform: `translateY(-50%) translateY(${24 * (1 - p)}px) scale(${sc})`,
          opacity: p, textAlign: 'center', fontFamily: DISPLAY, fontWeight: 900, fontSize: size, color: C.ink, lineHeight: 1, letterSpacing: '-0.015em',
          whiteSpace: 'nowrap'}}>
          {lines.map((l, n) => {
            const at = lineAt[n];
            const q = easeOutCubic(lin(f, at, at + 6));
            return (
              <span key={n} style={{display: 'inline-block', opacity: n === 0 ? 1 : q, transform: n === 0 ? undefined : `translateY(${24 * (1 - q)}px)`,
                marginLeft: n ? size * 0.26 : 0}}>
                {l}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
};
