import React from 'react';
import {C, DISPLAY, TEXT} from './brand';
import {clamp01, easeOutCubic, lin, spr} from './anim';
import {FPS} from './timeline';

/* ---------- 5.1 Canvas: paper, modular grid, rulers on big circles, constant drift ---------- */
const CIRCLES = [
  {cx: -300, cy: 360, r: 820, dir: 1},
  {cx: 1420, cy: 1380, r: 700, dir: -1},
  {cx: 380, cy: 2560, r: 1000, dir: 1},
];

export const Canvas: React.FC<{f: number}> = ({f}) => {
  const t = f / FPS;
  const d = (8 / Math.SQRT2) * t; // 8 px/s along the diagonal
  const step = 120;
  const base = d % step;
  const n0 = Math.floor(d / step);
  const lines: React.ReactNode[] = [];
  for (let k = -1; k <= 10; k++) {
    const x = k * step + base;
    const strong = (((k - n0) % 4) + 4) % 4 === 0;
    lines.push(<line key={'v' + k} x1={x} y1={0} x2={x} y2={1920} stroke={C.silver} strokeOpacity={strong ? 0.55 : 0.3} strokeWidth={1} />);
  }
  for (let k = -1; k <= 17; k++) {
    const y = k * step + base;
    const strong = (((k - n0) % 4) + 4) % 4 === 0;
    lines.push(<line key={'h' + k} x1={0} y1={y} x2={1080} y2={y} stroke={C.silver} strokeOpacity={strong ? 0.55 : 0.3} strokeWidth={1} />);
  }
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, background: C.paper}}>
      <rect width={1080} height={1920} fill={C.paper} />
      {lines}
      {CIRCLES.map((c, i) => {
        const rot = 1.5 * t * c.dir;
        const ticks: React.ReactNode[] = [];
        for (let a = 0; a < 360; a += 6) {
          const major = a % 30 === 0;
          const rad = (a * Math.PI) / 180;
          const r1 = c.r - (major ? 22 : 11);
          ticks.push(
            <line key={a} x1={c.r * Math.cos(rad)} y1={c.r * Math.sin(rad)} x2={r1 * Math.cos(rad)} y2={r1 * Math.sin(rad)}
              stroke={C.silver} strokeOpacity={0.55} strokeWidth={1.5} />,
          );
          if (major) {
            const rl = c.r - 44;
            ticks.push(
              <text key={'l' + a} x={rl * Math.cos(rad)} y={rl * Math.sin(rad)} fill={C.silver} fontFamily={TEXT} fontSize={18}
                textAnchor="middle" dominantBaseline="middle" transform={`rotate(${a + 90} ${rl * Math.cos(rad)} ${rl * Math.sin(rad)})`}>
                {a}
              </text>,
            );
          }
        }
        return (
          <g key={i} transform={`translate(${c.cx} ${c.cy}) rotate(${rot})`}>
            <circle r={c.r} fill="none" stroke={C.silver} strokeOpacity={0.4} strokeWidth={1.5} />
            <circle r={c.r - 60} fill="none" stroke={C.silver} strokeOpacity={0.25} strokeWidth={1} />
            {ticks}
          </g>
        );
      })}
    </svg>
  );
};

/* ---------- 5.2 Chip ---------- */
export const Chip: React.FC<{text: React.ReactNode; size: number; f: number; at: number; style?: React.CSSProperties; instant?: boolean}> = ({
  text, size, f, at, style, instant,
}) => {
  // v2: background and text are revealed together by one left→right wipe (no empty box, no overshoot stretch),
  // with a small settle in scale
  const p = instant ? 1 : easeOutCubic(lin(f, at, at + 6));
  const s = instant ? 1 : 0.92 + 0.08 * spr(f - at, {damping: 16, stiffness: 260, mass: 0.8});
  return (
    <div style={{position: 'relative', display: 'inline-block', padding: `${Math.round(size * 0.13 + 3)}px ${Math.round(size * 0.3)}px`, fontFamily: DISPLAY, fontWeight: 900,
      fontSize: size, lineHeight: 1.05, color: C.white, whiteSpace: 'nowrap', borderRadius: 12, background: C.accent,
      clipPath: p < 1 ? `inset(0 ${(1 - p) * 100}% 0 0 round 12px)` : undefined, transform: `scale(${s})`, transformOrigin: 'left center', ...style}}>
      <span style={{position: 'relative'}}>{text}</span>
    </div>
  );
};

/* ---------- 5.7 Marker: accent bar grows left→right in 7f, text turns white halfway ---------- */
export const Mark: React.FC<{f: number; at: number; children: React.ReactNode; style?: React.CSSProperties}> = ({f, at, children, style}) => {
  const p = easeOutCubic(lin(f, at, at + 7));
  return (
    <span style={{
      backgroundImage: `linear-gradient(${C.accent}, ${C.accent})`, backgroundRepeat: 'no-repeat', backgroundPosition: 'left top',
      backgroundSize: `${p * 100}% 100%`, color: p > 0.5 ? C.white : undefined, padding: '4px 6px', margin: '0 -6px', borderRadius: 6,
      boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone', ...style}}>
      {children}
    </span>
  );
};

/* ---------- 5.8 Selection frame with 8 handles (also used by FaceBox) ---------- */
export const Handles: React.FC<{w: number; h: number; size?: number}> = ({w, h, size = 20}) => {
  const pts = [[0, 0], [w / 2, 0], [w, 0], [w, h / 2], [w, h], [w / 2, h], [0, h], [0, h / 2]];
  return (
    <>
      {pts.map(([x, y], i) => (
        <div key={i} style={{position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, background: C.white,
          border: `3px solid ${C.accent}`, boxSizing: 'border-box'}} />
      ))}
    </>
  );
};

export const SelectionBox: React.FC<{x: number; y: number; w: number; h: number; o?: number; s?: number}> = ({x, y, w, h, o = 1, s = 1}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, height: h, opacity: o, transform: `scale(${s})`, pointerEvents: 'none'}}>
    <div style={{position: 'absolute', inset: 0, border: `3px solid ${C.accent}`, margin: -1.5}} />
    <Handles w={w} h={h} />
  </div>
);

/** Selection appearing at `at`: scale 1.08→1 + opacity over 5 frames */
export const Selection: React.FC<{f: number; at: number; x: number; y: number; w: number; h: number}> = ({f, at, ...r}) => {
  if (f < at) return null;
  const p = easeOutCubic(lin(f, at, at + 5));
  return <SelectionBox {...r} o={p} s={1.08 - 0.08 * p} />;
};

/* ---------- RM mark (monogram; brand SVG files were not supplied in the repo) ---------- */
export const RMMark: React.FC<{height: number; color: string}> = ({height, color}) => (
  <svg height={height} viewBox="0 0 200 120" style={{display: 'block'}}>
    <text x={100} y={98} textAnchor="middle" fontFamily={DISPLAY} fontWeight={900} fontSize={124} letterSpacing={-6} fill={color}>
      RM
    </text>
  </svg>
);

/* ---------- 5.3 Header: title, then chip ---------- */
export const Header: React.FC<{
  f: number; title: string; chip: string; titleAt: number; chipAt: number; titleY: number; chipY: number; titleSize?: number;
  chipSize?: number; instant?: boolean; o?: number; s?: number;
}> = ({f, title, chip, titleAt, chipAt, titleY, chipY, titleSize = 64, chipSize = 56, instant, o = 1, s = 1}) => {
  const tp = instant ? 1 : easeOutCubic(lin(f, titleAt, titleAt + 6));
  return (
    <div style={{position: 'absolute', inset: 0, opacity: o, transform: `scale(${s})`, transformOrigin: `540px ${titleY}px`}}>
      <div style={{position: 'absolute', left: 0, right: 0, top: titleY, transform: `translateY(-50%) translateY(${16 * (1 - tp)}px)`,
        opacity: tp, textAlign: 'center', fontFamily: DISPLAY, fontWeight: 900, fontSize: titleSize, color: C.ink, lineHeight: 1,
        letterSpacing: '-0.01em', whiteSpace: 'nowrap'}}>
        {title}
      </div>
      {(instant || f >= chipAt) && (
        <div style={{position: 'absolute', left: 0, right: 0, top: chipY, transform: 'translateY(-50%)', display: 'flex', justifyContent: 'center'}}>
          <Chip text={chip} size={chipSize} f={f} at={chipAt} instant={instant} />
        </div>
      )}
    </div>
  );
};

/* ---------- macOS arrow cursor ---------- */
export const Cursor: React.FC<{x: number; y: number; o?: number; pressed?: boolean}> = ({x, y, o = 1, pressed}) => (
  <svg width={44} height={60} viewBox="0 0 22 30" style={{position: 'absolute', left: x - 3, top: y - 2, opacity: o,
    transform: `scale(${pressed ? 0.92 : 1})`, transformOrigin: '3px 2px', filter: 'drop-shadow(0 3px 5px rgba(0,0,0,.35))'}}>
    <path d="M1.5 1.5 L1.5 23 L6.8 18 L10.4 26.4 L14 24.8 L10.5 16.6 L17.6 16.6 Z" fill="#000" stroke="#fff" strokeWidth={1.6} strokeLinejoin="round" />
  </svg>
);
