import React from 'react';
import {Audio, Sequence, staticFile} from 'remotion';
import {w, FPS, VOICE_SEC} from './Main';

type Ev = [name: string, sec: number, vol: number, lenSec?: number];

/**
 * Sound rules (matched to the reference's habits, with our own sounds):
 *  - quiet music bed the whole time (≈ -20 dB under the voice), minor → major lift at the rescue
 *  - whoosh ONLY when the location/set changes (not on every cut)
 *  - drop + thud when a hanging sign lands, sting under the skeptic
 *  - pop when a tag / "?" / counter appears; ticks while counters run
 *  - boom on dramatic reveals (murder, incest sign, the line, the fall, the crush)
 *  - riser into big reveals, shimmer on holy/light moments
 *  - heartbeat on Cain's fear, paper unroll on verse scrolls
 *  - room tone per set (candle crackle in the study, crickets at night, wind outside)
 */
export const events = (): Ev[] => {
  const ticks = (from: number, to: number, n: number, vol = 0.18): Ev[] =>
    Array.from({length: n}, (_, i) => ['tick', from + ((to - from) * i) / n, vol] as Ev);
  return [
    // hook
    ['amb_wind', 0, 0.18, w('skeptics')],
    ['pop', w('two'), 0.45],
    ['riser', w('who') - 1.0, 0.25],
    ['shimmer', w('who'), 0.3],
    // skeptic
    ['whoosh', w('skeptics') - 0.25, 0.35],
    ['sting', w('skeptics') + 0.05, 0.25],
    ['drop', w('plot') - 0.13, 0.55],
    ['thud', w('plot') + 0.1, 0.5],
    // Cain
    ['whoosh', w('cain') - 0.25, 0.35],
    ['boom', w('kills'), 0.65],
    ['heartbeat', w('anyone'), 0.6],
    ['heartbeat', w('anyone') + 0.9, 0.6],
    ['amb_night', w('anyone', 2), 0.25, w('then') - w('anyone', 2)],
    ['pop', w('who then'), 0.4],
    ['whoosh', w('then') - 0.25, 0.3],
    ['pop', w('to who'), 0.4],
    ['rumble', w('builds') - 0.13, 0.55],
    ['pop', w('for who'), 0.45],
    // study
    ['whoosh', w('but') - 0.25, 0.3],
    ['amb_crackle', w('but'), 0.35, w('genesis', 2) - w('but')],
    // Genesis 5 / tree
    ['whoosh', w('genesis', 2) - 0.25, 0.35],
    ['unroll', w('family') - 0.13, 0.55],
    ['pop', w('nine') - 0.1, 0.4],
    ...ticks(w('nine'), w('nine') + 1.3, 13),
    ['shimmer', w('it never says'), 0.3],
    // Eden
    ['whoosh', w('because') - 0.25, 0.3],
    ['shimmer', w('because'), 0.35],
    ['unroll', w('command') - 0.07, 0.5],
    // Seth / counters
    ['whoosh', w('seth') - 0.25, 0.3],
    ['pop', w('hundred', 2) - 0.2, 0.4],
    ...ticks(w('hundred', 2) - 0.1, w('hundred', 2) + 0.55, 8),
    ['whoosh', w("that's a hundred") - 0.25, 0.3],
    ['pop', w('kids grandkids'), 0.35],
    ['pop', w('grandkids'), 0.35],
    ['pop', w('great'), 0.35],
    ...ticks(w('great'), w('so by the time'), 10, 0.15),
    // night / thousands
    ['whoosh', w('so by the time') - 0.25, 0.35],
    ['amb_night', w('so by the time'), 0.3, w('so who did cain') - w('so by the time')],
    ['boom', w('thousands'), 0.45],
    ['heartbeat', w("that's who he"), 0.6],
    // study
    ['whoosh', w('so who did cain') - 0.25, 0.3],
    ['amb_crackle', w('so who did cain'), 0.35, w('his sister') - w('so who did cain')],
    ['pop', w('his sister'), 0.35],
    ['pop', w('or a niece'), 0.4],
    // skeptic: incest
    ['whoosh', w('now') - 0.25, 0.35],
    ['riser', w('incest') - 1.2, 0.3],
    ['drop', w('incest') - 0.23, 0.55],
    ['boom', w('incest'), 0.55],
    ['drop', w('and today') - 0.1, 0.45],
    ['thud', w('and today') + 0.15, 0.45],
    // Leviticus
    ['whoosh', w('but that law') - 0.25, 0.3],
    ['unroll', w('leviticus') - 0.27, 0.55],
    ['pop', w('two', 2) - 0.1, 0.4],
    ...ticks(w('two', 2), w('two', 2) + 0.75, 9),
    ['whoosh', w('so why forbid') - 0.25, 0.3],
    ['drop', w('so why forbid'), 0.45],
    ['thud', w('so why forbid') + 0.3, 0.45],
    // DNA
    ['whoosh', w('because', 2) - 0.25, 0.3],
    ['pop', w('dozens') - 0.1, 0.4],
    ...ticks(w('dozens'), w('dozens') + 1.0, 12),
    ['pop', w('same') - 0.1, 0.4],
    // Eden light
    ['whoosh', w('but the first family') - 0.25, 0.3],
    ['shimmer', w('hands') - 0.1, 0.45],
    ['whoosh', w('they had almost') - 0.25, 0.25],
    ['pop', w('nothing') - 0.1, 0.35],
    ['riser', w('line') - 1.2, 0.3],
    ['boom', w('line'), 0.6],
    ['pop', w('line') + 0.07, 0.3],
    // one family / fall
    ['pop', w('you', 2), 0.45],
    ['shimmer', w('you', 2), 0.25],
    ['pop', w('one', 2), 0.4],
    ['boom', w('fell'), 0.55],
    // study
    ['whoosh', w('so how do you') - 0.25, 0.3],
    ['amb_crackle', w('so how do you'), 0.35, w('eve', 2) - w('so how do you')],
    // Eve
    ['whoosh', w('eve', 2) - 0.25, 0.3],
    ['amb_wind', w('eve', 2), 0.2, w('then', 4) - w('eve', 2)],
    ['shimmer', w('then', 4), 0.35],
    ['unroll', w('god has given') - 0.1, 0.5],
    // garden / seed
    ['whoosh', w('seed', 2) - 0.25, 0.35],
    ['unroll', w('word') - 0.07, 0.5],
    ['riser', w('crush') - 1.2, 0.3],
    ['boom', w('crush'), 0.55],
    // lineage
    ['whoosh', w('and luke') - 0.25, 0.3],
    ['pop', w('luke'), 0.4],
    ['riser', w('traces') + 1.3, 0.3],
    ['shimmer', w('traces') + 2.5, 0.45],
    // ending
    ['whoosh', w('cain was afraid someone') - 0.25, 0.3],
    ['amb_night', w('cain was afraid someone'), 0.3, w('then', 5) - w('cain was afraid someone')],
    ['heartbeat', w('cain was afraid someone') + 0.2, 0.55],
    ['whoosh', w('then', 5) - 0.25, 0.3],
    ['shimmer', w('then', 5) + 0.2, 0.3],
    ['shimmer', w('save'), 0.5],
    ['boom', w('save'), 0.3],
  ];
};

export const SFX: React.FC = () => (
  <>
    <Audio src={staticFile('sfx/music.wav')} volume={0.16} />
    {events().map(([name, sec, vol, len], i) => {
      const from = Math.max(0, Math.round(sec * FPS));
      const dur = len ? Math.round(len * FPS) : Math.min(Math.round(3 * FPS), Math.round(VOICE_SEC * FPS) - from);
      return (
        <Sequence key={i} from={from} durationInFrames={Math.max(1, dur)} name={`sfx ${name}`}>
          <Audio src={staticFile(`sfx/${name}.wav`)} volume={vol} />
        </Sequence>
      );
    })}
  </>
);
