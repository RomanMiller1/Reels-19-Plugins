import {Easing, interpolate, spring} from 'remotion';
import {FPS} from './timeline';

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const lin = (f: number, a: number, b: number) => clamp01((f - a) / (b - a));
export const easeOutCubic = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
export const camEase = Easing.bezier(0.65, 0, 0.35, 1);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const spr = (f: number, config: {damping?: number; stiffness?: number; mass?: number} = {}) =>
  f < 0 ? 0 : spring({frame: f, fps: FPS, config: {damping: 18, stiffness: 160, mass: 0.9, ...config}});

/** Card entrance (§6): translateY 60→0, scale 0.96→1, opacity 0→1 */
export const cardIn = (f: number) => {
  const p = spr(f);
  return {y: 60 * (1 - p), s: 0.96 + 0.04 * p, o: clamp01(f / 6), p};
};

/** Element exit (§6): opacity 1→0, scale 1→0.97 over 6 frames, starting at `start`. */
export const exitAt = (f: number, start: number) => {
  const p = lin(f, start, start + 6);
  return {o: 1 - p, s: 1 - 0.03 * p, gone: f >= start + 6};
};

export const ramp = (f: number, a: number, b: number, from: number, to: number, ease = (x: number) => x) =>
  interpolate(ease(lin(f, a, b)), [0, 1], [from, to]);
