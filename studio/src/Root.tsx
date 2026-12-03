import React from 'react';
import {Composition} from 'remotion';
import {Bench} from './Bench';
import {Main, TOTAL, FPS} from './Main';
import {ensureFonts} from './fonts';
import {Video2, TOTAL2, FPS2} from './Video2';

ensureFonts();

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Main" component={Main} durationInFrames={TOTAL} fps={FPS} width={576} height={1024} />
    <Composition id="Video2" component={Video2} durationInFrames={TOTAL2} fps={FPS2} width={576} height={1024} />
    <Composition id="Bench" component={Bench} durationInFrames={60} fps={30} width={576} height={1024} />
  </>
);
