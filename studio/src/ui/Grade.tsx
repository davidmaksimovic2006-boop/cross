import React from 'react';
import {AbsoluteFill} from 'remotion';

/** Final look: vignette + subtle warm grade + film grain-free soft contrast (our signature: teal-shadow / ember-highlight split). */
export const Grade: React.FC<{vignette?: number; warm?: number}> = ({vignette = 0.5, warm = 0.12}) => (
  <>
    <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 45%, rgba(10,4,18,${vignette}) 100%)`, pointerEvents: 'none'}} />
  </>
);
