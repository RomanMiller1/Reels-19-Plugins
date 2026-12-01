import React from 'react';
import {Composition, Still} from 'remotion';
import {Cover, Reel} from './Reel';
import {DURATION, FPS} from './timeline';

export const Root: React.FC = () => (
  <>
    <Composition id="Reel" component={Reel} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />
    <Still id="Cover" component={Cover} width={1080} height={1920} />
  </>
);
