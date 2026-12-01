import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {C} from './brand';
import {loadFonts} from './fonts';
import {Canvas} from './ui';
import {beatAtFrame, beat} from './timeline';
import {CardLayer} from './CardLayer';
import {Captions, Cta, FaceBox, FullFace, Hub, hubTimes, HookHeader, TitleLayer} from './layers';
import {SFX} from './sfx';

const useFonts = () => {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    loadFonts().then(() => setReady(true));
  }, []);
  return ready;
};

export const Reel: React.FC = () => {
  const f = useCurrentFrame();
  const ready = useFonts();
  const b = beatAtFrame(f);
  const b2 = beat('B02');
  return (
    <AbsoluteFill style={{background: C.paper}}>
      {ready && (
        <>
          {b.layout === 'FULLFACE' ? <FullFace f={f} b={b} /> : <Canvas f={f} />}
          {f < b2.to! && <HookHeader f={f} />}
          {b.id === 'B02' && <Hub f={f} t={hubTimes()} />}
          <CardLayer f={f} />
          <TitleLayer f={f} />
          <FaceBox f={f} />
          <Captions f={f} />
          {b.id === 'B22' && <Cta f={f} />}
        </>
      )}
      {/* voice: loudnormed source track, untouched (§8) */}
      <Audio src={staticFile('source.mp4')} />
      {SFX.kept.map((s, i) => (
        <Sequence key={i} from={s.at} durationInFrames={Math.ceil(30 * 3)} layout="none">
          <Audio src={staticFile('sfx/' + s.file)} volume={10 ** (s.gain / 20)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

/** §10 cover: hub at the "×10" moment, header + hub inside the central 1080×1350 zone. */
export const Cover: React.FC = () => {
  const ready = useFonts();
  const b1 = beat('B01');
  return (
    <AbsoluteFill style={{background: C.paper}}>
      {ready && (
        <>
          <Canvas f={150} />
          <HeaderStill title={b1.header!.title} chip={b1.header!.chip} />
          <Hub f={0} t={hubTimes()} cx={540} cy={1010} still />
        </>
      )}
    </AbsoluteFill>
  );
};

import {Header} from './ui';
const HeaderStill: React.FC<{title: string; chip: string}> = ({title, chip}) => (
  <Header f={0} title={title} chip={chip} titleAt={0} chipAt={0} instant titleY={372} chipY={452} titleSize={68} chipSize={58} />
);
