import tl from './timeline.json';

export const FPS = 30;
/** Frames in video/public/source.mp4 (ffprobe nb_frames) */
export const SRC_FRAMES = 1640;
export const TAIL = 15;
export const DURATION = SRC_FRAMES + TAIL;

export type Sync = {word: string; do: string; i: number; t: number};
export type Beat = {
  id: string;
  layout: 'SPLIT' | 'HUB' | 'FULLFACE' | 'TITLE' | 'CARD';
  anchor: string;
  t: number;
  from: number;
  to: number | null;
  sync?: Sync[];
  header?: {title: string; chip: string; chip_on_word?: string; chip_on_word_t?: number};
  name?: {text: string; on_word: string; on_word_t: number; line2_on_word?: string; line2_on_word_t?: number};
  card?: {kind: string; url?: string; tab?: string; image?: string; scroll_to?: string; content?: any};
  sfx?: {file: string; at: string; gain: number}[];
  [k: string]: any;
};
export type Word = {word: string; start: number; end: number; sentence: number};

/** v3 (author's request): more full-screen face moments between graphics, like the reference rhythm. */
export const LAYOUT_V3: Record<string, Beat['layout']> = {B16: 'FULLFACE', B19: 'CARD', B20: 'FULLFACE'};
export const beats: Beat[] = (tl as any).beats.map((b: Beat) => ({...b, layout: LAYOUT_V3[b.id] ?? b.layout, to: b.to ?? DURATION}));
export const words: Word[] = (tl as any).words;

export const sec = (t: number) => Math.round(t * FPS);
export const wordF = (i: number) => sec(words[i].start);
export const beat = (id: string) => beats.find((b) => b.id === id)!;
export const beatIndex = (id: string) => beats.findIndex((b) => b.id === id);
/** Frame of a sync word inside a beat (first sync entry whose word matches). */
export const syncF = (b: Beat, word: string) => {
  const s = (b.sync || []).find((x) => x.word === word);
  if (!s) throw new Error(`sync ${word} not in ${b.id}`);
  return sec(s.t);
};
export const beatAtFrame = (frame: number) => {
  for (let k = beats.length - 1; k >= 0; k--) if (frame >= beats[k].from) return beats[k];
  return beats[0];
};
/** Index of the word whose start is the last at or before `frame` (or -1). */
export const lastWordAt = (frame: number) => {
  let r = -1;
  for (let i = 0; i < words.length; i++) if (wordF(i) <= frame) r = i;
  return r;
};
/** Lead for markers / chips / highlights: start 2 frames before the word (§7). */
export const LEAD = 2;
