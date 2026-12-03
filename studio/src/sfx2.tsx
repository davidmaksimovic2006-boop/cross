import React from 'react';
import {Audio, Sequence, staticFile} from 'remotion';
import {w2 as w, FPS2, VOICE2_SEC} from './Video2';

type Ev = [name: string, sec: number, vol: number];

/**
 * Quiet mix by request: no ambience beds at all, very low music, effects only on key moments.
 * Same rules as before: whoosh only on location changes, pop on labels, boom on reveals, shimmer on holy/love moments.
 */
export const events2 = (): Ev[] => [
  ['shimmer', 0.3, 0.096],
  ['riser', w('so why would') - 1.0, 0.048],
  ['whoosh', w('so why would') - 0.2, 0.06],
  ['pop', w('create'), 0.072],
  ['whoosh', w('he knew') - 0.2, 0.048],
  ['pop', w('him'), 0.084],
  ['whoosh', w('for many people') - 0.2, 0.06],
  ['thud', w('ends'), 0.12],
  ['whoosh', w('because creating') - 0.2, 0.048],
  ['tick', w('because creating') + 0.3, 0.048], ['tick', w('because creating') + 0.6, 0.048], ['tick', w('because creating') + 0.9, 0.048],
  ['boom', w('lose'), 0.12],
  ['pop', w('setting'), 0.084],
  ['whoosh', w('but the question') - 0.2, 0.048],
  ['pop', w('two'), 0.072],
  ['whoosh', w('knowing a choice') - 0.2, 0.048],
  ['pop', w('and causing'), 0.084],
  ['shimmer', w('space'), 0.072],
  ['whoosh', w('seeing what') - 0.2, 0.048],
  ['pop', w('theirs'), 0.072],
  ['whoosh', w('and being known') - 0.2, 0.048],
  ['pop', w('and being known') + 0.1, 0.072],
  ['thud', w('pushed'), 0.096],
  ['whoosh', w('think of a father') - 0.2, 0.048],
  ['shimmer', w('and still welcomes'), 0.072],
  ['whoosh', w('not because') - 0.2, 0.048],
  ['pop', w('distance'), 0.072],
  ['shimmer', w('the whole story') + 1.6, 0.096],
  ['whoosh', w('god does the same') - 0.2, 0.048],
  ['shimmer', w('god does the same'), 0.096],
  ['unroll', w('life') - 0.15, 0.12],
  ['shimmer', w('choose life'), 0.084],
  ['whoosh', w('because a heart') - 0.2, 0.048],
  ['pop', w('refuse'), 0.072],
  ['whoosh', w('and love only') - 0.2, 0.048],
  ['shimmer', w('when walking away') + 1.0, 0.084],
  ['whoosh', w('so the chance') - 0.2, 0.048],
  ['thud', w('rejection'), 0.108],
  ['pop', w('never', 2), 0.072],
  ['whoosh', w('it was the cost') - 0.2, 0.048],
  ['pop', w('cost'), 0.072],
  ['whoosh', w('and someone who') - 0.2, 0.048],
  ['heartbeat', w('and someone who') + 0.2, 0.084],
  ['shimmer', w('and chose to stay'), 0.084],
  ['riser', w('is everything') - 0.8, 0.048],
  ['shimmer', w('you', 4), 0.12],
];

export const SFX2: React.FC = () => (
  <>
    {events2().map(([name, sec, vol], i) => {
      const from = Math.max(0, Math.round(sec * FPS2));
      const dur = Math.min(Math.round(3 * FPS2), Math.round(VOICE2_SEC * FPS2) - from);
      return (
        <Sequence key={i} from={from} durationInFrames={Math.max(1, dur)} name={`sfx ${name}`}>
          <Audio src={staticFile(`sfx/${name}.wav`)} volume={vol} />
        </Sequence>
      );
    })}
  </>
);
