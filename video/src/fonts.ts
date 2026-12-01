import {continueRender, delayRender, staticFile} from 'remotion';

const FACES: [string, string, number][] = [
  ['Inter Display', 'InterDisplay-Black.otf', 900],
  ['Inter Display', 'InterDisplay-ExtraBold.otf', 800],
  ['Inter Display', 'InterDisplay-Bold.otf', 700],
  ['Inter', 'Inter-Regular.otf', 400],
  ['Inter', 'Inter-Medium.otf', 500],
  ['Inter', 'Inter-SemiBold.otf', 600],
  ['Inter', 'Inter-Bold.otf', 700],
];

let promise: Promise<void> | null = null;

/** Loads every brand face once; the first frame waits for it (delayRender). */
export const loadFonts = (): Promise<void> => {
  if (promise) return promise;
  const handle = delayRender('Loading Inter / Inter Display');
  promise = Promise.all(
    FACES.map(async ([family, file, weight]) => {
      const face = new FontFace(family, `url(${staticFile('fonts/' + file)}) format('opentype')`, {
        weight: String(weight),
        style: 'normal',
      });
      await face.load();
      document.fonts.add(face);
    }),
  ).then(() => {
    continueRender(handle);
  });
  return promise;
};

/** Largest font size (<= base) at which `text` fits into maxW. Needs fonts loaded. */
export const fitFontSize = (text: string, family: string, weight: number, base: number, maxW: number, letterSpacingEm = 0) => {
  const ctx = document.createElement('canvas').getContext('2d')!;
  let size = base;
  while (size > 24) {
    ctx.font = `${weight} ${size}px ${family}`;
    const w = ctx.measureText(text).width + letterSpacingEm * size * text.length;
    if (w <= maxW) return size;
    size -= 2;
  }
  return size;
};
