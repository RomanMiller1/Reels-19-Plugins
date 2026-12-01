import React, {useLayoutEffect, useRef, useState} from 'react';
import {continueRender, delayRender} from 'remotion';
import {Plus, SlidersHorizontal, X} from 'lucide-react';
import {C, GH, TEXT} from './brand';
import {camEase, cardIn, clamp01, easeOutCubic, exitAt, lerp, lin, spr} from './anim';
import {CamKey, CHROME_H, Group, groups, nextBeatAfter, Rect, Spec} from './plan';
import {PAGE_W} from './pages';
import {SelectionBox} from './ui';

type Box = {x: number; y: number; w: number; h: number};
type Anchors = Record<string, Box> & {__root: Box};

/** Measures every [data-a] element inside the page, independent of any CSS transform on the way. */
const useAnchors = (ref: React.RefObject<HTMLDivElement | null>) => {
  const [anchors, setAnchors] = useState<Anchors | null>(null);
  const [handle] = useState(() => delayRender('measure page anchors'));
  useLayoutEffect(() => {
    const root = ref.current!;
    const rr = root.getBoundingClientRect();
    const k = rr.width / root.offsetWidth || 1;
    const a: any = {__root: {x: 0, y: 0, w: root.offsetWidth, h: root.offsetHeight}};
    root.querySelectorAll<HTMLElement>('[data-a]').forEach((el) => {
      const r = el.getBoundingClientRect();
      a[el.dataset.a!] = {x: (r.left - rr.left) / k, y: (r.top - rr.top) / k, w: r.width / k, h: r.height / k};
    });
    setAnchors(a);
    continueRender(handle);
  }, []);
  return anchors;
};

type Cam = {s: number; cx: number; cy: number};

const camTarget = (key: CamKey, an: Anchors, vh: number): Cam => {
  let s = key.s;
  let box: Box;
  if (key.a === '__end') {
    return clampCam({s, cx: PAGE_W / 2, cy: an.__root.h - vh / (2 * s)}, an, vh);
  }
  const names = Array.isArray(key.a) ? key.a : [key.a];
  const bs = names.map((n) => an[n]).filter(Boolean);
  if (!bs.length) return {s: 1, cx: PAGE_W / 2, cy: vh / 2};
  const x0 = Math.min(...bs.map((b) => b.x));
  const y0 = Math.min(...bs.map((b) => b.y));
  const x1 = Math.max(...bs.map((b) => b.x + b.w));
  const y1 = Math.max(...bs.map((b) => b.y + b.h));
  box = {x: x0, y: y0, w: x1 - x0, h: y1 - y0};
  // text blocks: never zoom so far that lines get cut at the sides
  if (!key.noFit) s = Math.max(1, Math.min(s, (PAGE_W - 30) / box.w));
  const cy = key.align === 'top' ? box.y - 30 + vh / (2 * s) : box.y + box.h / 2;
  return clampCam({s, cx: box.x + box.w / 2, cy}, an, vh);
};

const clampCam = (c: Cam, an: Anchors, vh: number): Cam => {
  const hw = PAGE_W / (2 * c.s);
  const hh = vh / (2 * c.s);
  const cx = Math.min(Math.max(c.cx, hw), PAGE_W - hw);
  let cy = c.cy;
  const pageH = Math.max(an.__root.h, vh);
  cy = Math.min(cy, pageH - hh);
  cy = Math.max(cy, hh);
  return {s: c.s, cx, cy};
};

/** Camera inside the card (§6 Zoom): eased move over `dur`, then slow +2% drift until the next key / end. */
const evalCam = (f: number, keys: CamKey[], an: Anchors | null, vh: number, start: number, end: number): Cam => {
  const base: Cam = {s: 1, cx: PAGE_W / 2, cy: vh / 2};
  if (!an) return base;
  const sorted = [...keys].sort((a, b) => a.at - b.at);
  const at = (fr: number, n: number): Cam => {
    // state at frame fr considering keys[0..n)
    if (n === 0) {
      const d = 1 + 0.02 * lin(fr, start, sorted.length ? sorted[0].at : end);
      return clampCam({...base, s: base.s * d}, an, vh);
    }
    const k = sorted[n - 1];
    const dur = k.dur ?? 20;
    const from = at(k.at, n - 1);
    const to = camTarget(k, an, vh);
    const p = camEase(lin(fr, k.at, k.at + dur));
    const nextAt = n < sorted.length ? sorted[n].at : end;
    const drift = 1 + 0.02 * lin(fr, k.at + dur, Math.max(nextAt, k.at + dur + 1));
    const c = {s: lerp(from.s, to.s, p) * drift, cx: lerp(from.cx, to.cx, p), cy: lerp(from.cy, to.cy, p)};
    return clampCam(c, an, vh);
  };
  const n = sorted.filter((k) => k.at <= f).length;
  return at(f, n);
};

type Inst = {key: string; specs: Spec[]; from: number; to: number};

const contentH = (s: Spec, r: Rect) => r.h - (s.frame === 'browser' ? CHROME_H : 0);

/** One mounted page with its camera and overlays. */
const PageView: React.FC<{f: number; inst: Inst; rect: Rect; frame: Spec['frame']; radius: number}> = ({f, inst, rect, frame, radius}) => {
  const ref = useRef<HTMLDivElement>(null);
  const an = useAnchors(ref);
  const first = inst.specs[0];
  const k = rect.w / PAGE_W;
  const vh = contentH(first, rect) / k; // live viewport height
  const layoutVh = contentH(first, first.rect) / (first.rect.w / PAGE_W); // stable layout height
  const ev = Object.assign({}, ...inst.specs.map((s) => s.ev || {}));
  const keys = inst.specs.flatMap((s) => s.cam || []);
  const cam = evalCam(f, keys, an, vh, inst.from, inst.to);
  const Page = first.page;
  const tx = PAGE_W / 2 - cam.cx * cam.s;
  const ty = vh / 2 - cam.cy * cam.s;
  const sels = inst.specs.flatMap((s) => s.sel || []).filter((s, i, arr) => arr.findIndex((x) => x.a === s.a) === i);
  return (
    <>
      <div style={{position: 'absolute', left: 0, top: 0, width: PAGE_W, height: vh, transform: `scale(${k})`, transformOrigin: '0 0', overflow: 'hidden',
        borderRadius: frame === 'browser' ? `0 0 ${radius / k}px ${radius / k}px` : radius / k}}>
        <div ref={ref} style={{position: 'absolute', left: 0, top: 0, width: PAGE_W, transform: `translate(${tx}px, ${ty}px) scale(${cam.s})`,
          transformOrigin: '0 0'}}>
          {first.fill ? (
            <Page f={f} ev={ev} vh={vh} w={PAGE_W} h={vh} />
          ) : (
            <Page f={f} ev={ev} vh={layoutVh} />
          )}
        </div>
      </div>
      {an &&
        sels.map((s) => {
          if (f < s.at) return null;
          const p = easeOutCubic(lin(f, s.at, s.at + 5));
          let b: Box;
          if (s.a === '__card') b = {x: 0, y: 0, w: rect.w, h: contentH(first, rect)};
          else {
            const a = an[s.a];
            const pad = s.pad ?? 0;
            b = {x: ((a.x - pad - cam.cx) * cam.s + PAGE_W / 2) * k, y: ((a.y - pad - cam.cy) * cam.s + vh / 2) * k,
              w: (a.w + 2 * pad) * cam.s * k, h: (a.h + 2 * pad) * cam.s * k};
          }
          return <SelectionBox key={s.a} {...b} o={p} s={1.08 - 0.08 * p} />;
        })}
    </>
  );
};

const Chrome: React.FC<{tab?: string; url?: string}> = ({tab, url}) => (
  <div style={{height: CHROME_H, fontFamily: TEXT}}>
    <div style={{height: 64, background: GH.chrome, display: 'flex', alignItems: 'flex-end', paddingLeft: 26}}>
      <div style={{display: 'flex', gap: 10, alignSelf: 'center', marginRight: 26}}>
        {[0, 1, 2].map((i) => (
          <span key={i} style={{width: 14, height: 14, borderRadius: '50%', background: C.silver}} />
        ))}
      </div>
      <div style={{height: 48, width: 400, background: C.white, borderRadius: '12px 12px 0 0', display: 'flex', alignItems: 'center', padding: '0 16px',
        gap: 12}}>
        <span style={{width: 18, height: 18, borderRadius: '50%', background: C.graphite, flexShrink: 0}} />
        <span style={{flex: 1, fontSize: 19, color: C.graphite, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{tab}</span>
        <X size={18} color={C.graphite} />
      </div>
      <Plus size={22} color={C.graphite} style={{alignSelf: 'center', marginLeft: 16}} />
    </div>
    <div style={{height: 52, background: C.white, display: 'flex', alignItems: 'center', padding: '0 18px'}}>
      <div style={{flex: 1, height: 40, background: GH.address, borderRadius: 20, display: 'flex', alignItems: 'center', padding: '0 16px', gap: 12}}>
        <SlidersHorizontal size={20} color={C.graphite} />
        <span style={{flex: 1, minWidth: 0, fontSize: 26, color: C.graphite, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', lineHeight: 1.2}}>{url}</span>
      </div>
    </div>
    <div style={{height: 0, borderTop: `1px solid ${GH.border}`}} />
  </div>
);

const rectAt = (f: number, g: Group): Rect => {
  let r = g.specs[0].rect;
  for (let i = 1; i < g.specs.length; i++) {
    const s = g.specs[i];
    if (f < s.from) break;
    if (s.rect === r) continue;
    const p = spr(f - s.from, {damping: 22, stiffness: 150, mass: 1});
    r = {x: lerp(r.x, s.rect.x, p), y: lerp(r.y, s.rect.y, p), w: lerp(r.w, s.rect.w, p), h: lerp(r.h, s.rect.h, p)};
  }
  return r;
};

const instancesOf = (g: Group): Inst[] => {
  const out: Inst[] = [];
  for (const s of g.specs) {
    const last = out[out.length - 1];
    if (last && last.key === s.key) {
      last.specs.push(s);
      last.to = s.to;
    } else out.push({key: s.key, specs: [s], from: s.from, to: s.to});
  }
  return out;
};

const GroupView: React.FC<{f: number; g: Group}> = ({f, g}) => {
  const next = nextBeatAfter(g.to);
  const toFull = !next || next.layout === 'FULLFACE';
  const toHub = next?.layout === 'HUB';
  const exitStart = toHub ? g.to : g.to - 4;
  const exitEnd = toFull ? g.to : toHub ? g.to + 8 : g.to + 2;
  // B01: the card is already in place on frame 0 (§9)
  const enter = g.from === 0 ? {y: 0, s: 1, o: 1} : cardIn(f - g.from);
  if (f < g.from || f >= exitEnd) return null;
  let o = enter.o;
  let s = enter.s;
  if (!toFull && f >= exitStart) {
    if (toHub) {
      const p = lin(f, exitStart, exitStart + 8);
      o *= 1 - p;
      s *= 1 - 0.04 * p;
    } else {
      const x = exitAt(f, exitStart);
      o *= x.o;
      s *= x.s;
    }
  }
  const pulseAt = g.specs.find((x) => x.pulse !== undefined)?.pulse;
  if (pulseAt !== undefined && f >= pulseAt) s *= 1 + 0.02 * Math.sin(Math.PI * clamp01((f - pulseAt) / 8));
  const r = rectAt(f, g);
  const spec = [...g.specs].reverse().find((x) => f >= x.from) || g.specs[0];
  const insts = instancesOf(g);
  const ci = insts.findIndex((i) => f >= i.from && f < i.to);
  const cur = insts[ci < 0 ? insts.length - 1 : ci];
  const prev = ci > 0 ? insts[ci - 1] : null;
  const swapping = prev && !cur.specs[0].cut && f < cur.from + 8;
  const ch = contentH(spec, r);
  const radius = spec.frame === 'browser' ? 22 : 16;
  const oldP = swapping ? easeOutCubic(lin(f, cur.from, cur.from + 6)) : 1;
  const newP = swapping ? easeOutCubic(lin(f, cur.from + 2, cur.from + 8)) : 1;
  return (
    <div style={{position: 'absolute', left: r.x, top: r.y, width: r.w, height: r.h, opacity: o,
      transform: `translateY(${enter.y}px) scale(${s})`, transformOrigin: '50% 50%'}}>
      <div style={{position: 'absolute', inset: 0, background: C.white, borderRadius: radius, border: '1px solid rgba(23,25,28,.08)',
        boxShadow: '0 24px 60px rgba(23,25,28,.14)', overflow: 'hidden'}}>
        {spec.frame === 'browser' && <Chrome tab={spec.tab} url={spec.url} />}
      </div>
      <div style={{position: 'absolute', left: 0, top: r.h - ch, width: r.w, height: ch}}>
        {swapping && (
          <div key={prev!.key} style={{position: 'absolute', inset: 0, transform: `translateY(${-40 * oldP}px)`, opacity: 1 - oldP}}>
            <PageView f={f} inst={prev!} rect={r} frame={prev!.specs[0].frame} radius={radius} />
          </div>
        )}
        <div key={cur.key} style={{position: 'absolute', inset: 0, transform: `translateY(${40 * (1 - newP)}px)`, opacity: newP}}>
          <PageView f={f} inst={cur} rect={r} frame={cur.specs[0].frame} radius={radius} />
        </div>
      </div>
    </div>
  );
};

export const CardLayer: React.FC<{f: number}> = ({f}) => (
  <>
    {groups.map((g, i) => (
      <GroupView key={i} f={f} g={g} />
    ))}
  </>
);
