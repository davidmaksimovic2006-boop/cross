import React from 'react';
import {Composition} from 'remotion';
import {Bench} from './Bench';
import {Main, TOTAL, FPS} from './Main';
import {ensureFonts} from './fonts';
import {Video2, TOTAL2, FPS2} from './Video2';
import {Video3, Video3V, TOTAL3, FPS3, W3, H3} from './Video3';

ensureFonts();

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Main" component={Main} durationInFrames={TOTAL} fps={FPS} width={576} height={1024} />
    <Composition id="Video3V" component={Video3V} durationInFrames={TOTAL3} fps={FPS3} width={1080} height={1920} />
    <Composition id="Video3" component={Video3} durationInFrames={TOTAL3} fps={FPS3} width={W3} height={H3} />
    <Composition id="Video2" component={Video2} durationInFrames={TOTAL2} fps={FPS2} width={576} height={1024} />
    <Composition id="Bench" component={Bench} durationInFrames={60} fps={30} width={576} height={1024} />
  </>
);
