import React from 'react';
import {AbsoluteFill, Sequence, Audio, staticFile, useCurrentFrame, interpolate} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import words from '../data/words2.json';
import {Cam, Char, P, QMark, Glow, prog, ShotDur, TextPlane} from './three/kit';
import {Valley, Stage, Study, DataSpace, Village, Eden} from './three/sets';
import {GlowPaths, SkyBeam, House, Dominoes, EyeIcon, PushIcon, Fork, Heart, Blueprint, Crowd, Courtroom, Cliff, Void2, BlendGlass, Farmyard, Nursery, CloudsPart, Bridge, Birdcage, Bird} from './three/sets2';
import {Verse, Tag} from './ui/Overlays';
import {Grade} from './ui/Grade';
import {SFX2} from './sfx2';

export const FPS2 = 30;
export const VOICE2_SEC = 66.56;
export const TOTAL2 = Math.ceil(VOICE2_SEC * FPS2);

const WL = (words as {w: string; s: number}[]).map((x) => ({w: x.w.replace(/\(\d\)$/, ''), s: x.s}));
/** start time (s) of the n-th occurrence of a spoken phrase */
export const w2 = (phrase: string, n = 1): number => {
  const p = phrase.toLowerCase().split(' ');
  let c = 0;
  for (let i = 0; i + p.length <= WL.length; i++) if (p.every((x, k) => WL[i + k].w === x) && ++c === n) return WL[i].s;
  throw new Error('phrase not found: ' + phrase + ' #' + n);
};
const w = w2;

// cast
const YOU = {tag: 'YOU', robe: '#2a8a9a', skin: P.skinA, tagColor: '#c8fff6'};
const FATHER = {tag: 'FATHER', robe: '#7a4a2a', beard: true, hairColor: '#cfc8bf', skin: P.skinB, tagColor: '#ffe2c2'};
const SON = {tag: 'SON', robe: '#d0602a', skin: P.skinC, tagColor: '#ffd2b0'};
const ROBOT = {tag: 'ROBOT', robe: '#6a7280', skin: '#a8b0bc', hair: 'bald' as const, tagColor: '#d8dde6'};

const At: React.FC<{from: number; children: (f: number) => React.ReactNode}> = ({from, children}) => {
  const f = useCurrentFrame();
  return <>{children(f - from)}</>;
};

type L = (t: number) => number;
type Shot = {s: number; e: number; scene: (L: L) => React.ReactNode; overlay?: (L: L) => React.ReactNode; vignette?: number};

const Canvas: React.FC<{children: React.ReactNode}> = ({children}) => (
  <ThreeCanvas width={576} height={1024} camera={{fov: 40, position: [0, 2, 6], near: 0.05, far: 500}} gl={{antialias: true, toneMapping: THREE.NoToneMapping}}>
    {children}
  </ThreeCanvas>
);

export const SHOTS2: Shot[] = [
  // ===== HOOK =====
  // 1 "God saw every choice you would ever make." — YOU under a beam of light; glowing paths of every choice spread across the night valley as the camera cranes up
  {s: 0, e: w('so why would'), scene: () => (
    <At from={0}>{(f) => (
      <Valley mood="night" sheep={false} trees={false} river={false}>
        <Cam from={[0, 1.15, 3.0]} to={[0, 13, 9]} look={[0, 1.95, 0]} lookTo={[0, 0, -5]} fov={44} fovTo={52} orbit={0.25} />
        <SkyBeam position={[0, 0, 0]} radius={0.8} opacity={0.12} />
        <pointLight position={[0, 4, 1]} intensity={8} color="#fff0d0" distance={8} />
        <GlowPaths grow={prog(f, 4, 80)} />
        <group rotation={[0, 0, 0]}><Char position={[0, 0, 0]} {...YOU} expr={f > 30 ? 'shock' : 'neutral'} gesture="open" gestureT={prog(f, 20, 34)} glow={0.5} blink={false} /></group>
      </Valley>
    )}</At>
  ), vignette: 0.55},

  // 2 "So why would He create people" — light descends and people appear before the glowing house at dawn
  {s: w('so why would'), e: w('walk away'), scene: (L) => (
    <Valley mood="dawn" sheep={false}>
      <Cam from={[0, 2.2, 9]} to={[0, 2.0, 7.6]} look={[0, 1.2, -1]} />
      <House position={[0, 0, -3.5]} />
      <SkyBeam position={[0, 0, -0.5]} radius={1.6} opacity={0.12} />
      <Crowd n={9} radius={2.4} appearAt={L(w('create')) - 4} every={3} z={0} />
    </Valley>
  )},

  // 3 "He knew would walk away from Him?" — one turns and walks away from the house, looks back; "?"
  {s: w('walk away'), e: w('for many people'), scene: (L) => (
    <At from={0}>{(f) => (
      <Valley mood="dusk" sheep={false}>
        <Cam from={[1.6, 1.7, 3.2]} to={[2.2, 1.9, 4.6]} look={[0, 1.2, -1.5]} />
        <House position={[0, 0, -4.5]} door={0.8} />
        <Char position={[interpolate(f, [0, 60], [0, 0.6], {extrapolateRight: 'clamp'}), 0, interpolate(f, [0, 60], [-2.2, 0.8], {extrapolateRight: 'clamp'})]} {...YOU} rotY={0.15} walk={1} expr="sad" look={f > 30 ? Math.PI * 0.55 : 0} />
        <At from={L(w('him')) - 2}>{(g) => <QMark position={[-0.6, 3.0, -1]} scale={0.9} appear={prog(g, 0, 7)} />}</At>
      </Valley>
    )}</At>
  ), vignette: 0.55},

  // ===== THE OBJECTION =====
  // 4 "For many people, that ends the argument," — a courtroom gallery; the gavel slams
  {s: w('for many people'), e: w('because creating'), scene: (L) => (
    <At from={0}>{(f) => {
      const hit = L(w('ends'));
      return (
        <>
          <Cam from={[-1.6, 2.6, 5.6]} to={[0.2, 2.2, 3.2]} look={[0, 1.0, 0]} lookTo={[0.2, 1.5, -2.4]} shake={f >= hit && f < hit + 6 ? 0.03 : 0} />
          <Courtroom slam={prog(f, hit - 10, hit)} />
        </>
      );
    }}</At>
  ), overlay: (L) => <Tag at={L(w('ends'))} text="CASE CLOSED?" top={150} bg="#ffd27a" color="#2a1000" />, vignette: 0.6},

  // 5 "because creating someone you know will reject you" — a beam sets YOU down at the start of a path that runs to a broken cliff edge
  {s: w('because creating'), e: w('sounds like'), scene: () => (
    <At from={0}>{(f) => (
      <>
        <Cam from={[0, 3.4, 8.2]} to={[0, 3.0, 7.0]} look={[0, -0.4, -5]} orbit={0.1} />
        <Cliff />
        <SkyBeam position={[0, 0, 3.6]} radius={0.7} opacity={0.18 * (1 - prog(f, 30, 60))} />
        <Char position={[0, interpolate(f, [0, 24], [1.6, 0], {extrapolateRight: 'clamp'}), interpolate(f, [24, 110], [3.6, 1.2], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})]} {...YOU} rotY={Math.PI} walk={f > 24 ? 1 : 0} expr="neutral" />
      </>
    )}</At>
  )},

  // 6 "sounds like setting them up to lose." — at the very edge, looking down into the drop
  {s: w('sounds like'), e: w('but the question'), scene: () => (
    <At from={0}>{(f) => (
      <>
        <Cam from={[7.4, 2.0, -2.8]} to={[6.6, 1.9, -3.0]} look={[0, 0.45, -3.0]} orbit={0.05} />
        <Cliff />
        <Char position={[0, 0, -2.15]} {...YOU} rotY={Math.PI / 2 + 0.6} expr={f > 20 ? 'shock' : 'worried'} sweat look={f > 20 ? 0.9 : 0.3} headTilt={0.15} gesture="shrug" gestureT={prog(f, 10, 20)} />
      </>
    )}</At>
  ), overlay: (L) => <Tag at={L(w('setting')) - 2} text="SET UP TO FAIL?" top={600} bg="#ff6a5a" color="#2a0000" />},

  // 7 "But the question blends two very different things:" — two glowing liquids pour into one glass and mix
  {s: w('but the question'), e: w('knowing a choice'), scene: () => (
    <At from={0}>{(f) => (
      <Void2 floorY={0}>
        <Cam from={[0, 2.0, 8.2]} to={[0, 1.9, 7.2]} look={[0, 1.7, 0]} />
        <BlendGlass t={prog(f, 4, 70)} />
      </Void2>
    )}</At>
  )},

  // 8 "knowing a choice,"
  {s: w('knowing a choice'), e: w('and causing'), scene: () => (
    <Void2>
      <Cam from={[0, 0, 5.2]} to={[0, 0, 4.4]} look={[0, 0, 0]} />
      <EyeIcon scale={1.2} />
      <TextPlane lines={[{text: 'KNOWING', color: '#06202a', size: 80}]} w={1.6} h={0.4} position={[0, -1.4, 0.2]} bg={{color: P.cyan, radius: 40}} />
    </Void2>
  )},

  // 9 "and causing it."
  {s: w('and causing'), e: w('and the whole problem'), scene: () => (
    <At from={0}>{(f) => (
      <Void2 accent="#ff4a3a">
        <Cam from={[0, 0, 5.2]} to={[0, 0, 4.4]} look={[0, 0, 0]} />
        <PushIcon scale={1.2} t={prog(f, 0, 10)} />
        <TextPlane lines={[{text: 'CAUSING', color: '#2a0000', size: 80}]} w={1.6} h={0.4} position={[0, -1.4, 0.2]} bg={{color: '#ff6a5a', radius: 40}} />
      </Void2>
    )}</At>
  )},

  // 10 "And the whole problem lives in the space between them."
  {s: w('and the whole problem'), e: w('seeing what'), scene: (L) => (
    <At from={0}>{(f) => (
      <Void2>
        <Cam from={[0, 0, 6.5]} to={[0, 0, 3.0]} look={[0, 0, 0]} />
        <EyeIcon position={[-0.95, 0.3, 0]} scale={0.5} />
        <PushIcon position={[0.95, 0.3, 0]} scale={0.5} />
        <group scale={[1, prog(f, L(w('space')) - 6, L(w('space')) + 6), 1]}>
          <mesh><boxGeometry args={[0.05, 3.2, 0.05]} /><meshBasicMaterial color="#fff2c8" toneMapped={false} /></mesh>
          <Glow size={2.6} color="#fff2c8" opacity={0.7} />
        </group>
      </Void2>
    )}</At>
  ), overlay: (L) => <Tag at={L(w('space')) - 2} text="THE GAP" top={140} bg="#fff2c8" />},

  // 11 "Seeing what someone will decide" — a fork in the road; an eye in the sky only watches
  {s: w('seeing what'), e: w("doesn't take"), scene: () => (
    <Valley mood="afternoon" sheep={false}>
      <Cam from={[0, 3.2, 8]} to={[0, 2.8, 6.6]} look={[0, 1.4, -2]} />
      <Fork />
      <EyeIcon position={[0, 5.2, -6]} scale={0.9} />
      <Char position={[0, 0, 2.2]} {...YOU} rotY={Math.PI} expr="neutral" scale={0.95} />
    </Valley>
  )},

  // 12 "doesn't take the decision out of their hands,"
  {s: w("doesn't take"), e: w('because the choice'), scene: () => (
    <At from={0}>{(f) => (
      <Valley mood="afternoon" sheep={false}>
        <Cam from={[0.6, 1.55, 4.4]} to={[0.3, 1.55, 3.6]} look={[0, 1.4, 0]} />
        <Fork />
        <Char position={[0, 0, 1.2]} {...YOU} expr="neutral" look={Math.sin(f / 10) * 0.7} gesture="shrug" />
      </Valley>
    )}</At>
  )},

  // 13 "because the choice is still theirs,"
  {s: w('because the choice'), e: w('and being known'), scene: () => (
    <At from={0}>{(f) => (
      <Valley mood="afternoon" sheep={false}>
        <Cam from={[0, 2.4, 6.4]} to={[0.2, 2.6, 7.4]} look={[-0.6, 1.0, -1]} />
        <Fork />
        <Char position={[interpolate(f, [0, 50], [0, -0.9], {extrapolateRight: 'clamp'}), 0, interpolate(f, [0, 50], [1.2, -0.6], {extrapolateRight: 'clamp'})]} {...YOU} rotY={Math.PI + 0.4} walk={1} expr="smile" />
      </Valley>
    )}</At>
  ), overlay: (L) => <Tag at={L(w('theirs')) - 4} text="THEIR CHOICE" top={140} bg="#3fe0d0" color="#04201e" />},

  // 14 "and being known in advance isn't the same as being pushed."
  {s: w('and being known'), e: w('think of a father'), scene: (L) => (
    <At from={0}>{(f) => (
      <Void2>
        <Cam from={[0, 0.2, 6.4]} to={[0, 0.1, 5.6]} look={[0, 0, 0]} orbit={0.3} />
        <group position={[0, 0.9, 0]} scale={prog(f, 0, 8)}>
          <TextPlane lines={[{text: 'KNOWN  ✓', color: '#06202a', size: 90}]} w={2.6} h={0.65} bg={{color: P.cyan, radius: 40}} />
        </group>
        <group position={[0, -0.6, 0]} scale={prog(f, L(w('pushed')) - 8, L(w('pushed')))}>
          <TextPlane lines={[{text: 'PUSHED  ✗', color: '#2a0000', size: 90}]} w={2.6} h={0.65} bg={{color: '#ff6a5a', radius: 40}} />
        </group>
        <Glow position={[0, 0.9, -0.3]} size={4} color={P.cyan} opacity={0.3} />
      </Void2>
    )}</At>
  )},

  // ===== THE FATHER =====
  // 15 "Think of a father who knows" — farmyard at golden hour
  {s: w('think of a father'), e: w('his son'), scene: () => (
    <Valley mood="sunset" sheep={false} trees={false}>
      <Cam from={[0.6, 1.6, 4.6]} to={[0.3, 1.6, 3.7]} look={[0, 1.35, 0]} />
      <Farmyard />
      <Char position={[0, 0, 0]} {...FATHER} expr="neutral" gesture="hold" />
    </Valley>
  )},

  // 16 "his son will one day leave home angry," — the son storms off past the fence
  {s: w('his son'), e: w('and still welcomes'), scene: () => (
    <At from={0}>{(f) => (
      <Valley mood="sunset" sheep={false} trees={false}>
        <Cam from={[-0.8, 2.0, 6.0]} to={[-1.2, 2.1, 6.8]} look={[0.6, 1.0, -1]} />
        <Farmyard />
        <Char position={[-0.9, 0, -1.2]} {...FATHER} expr="sad" rotY={0.5} gesture="open" />
        <Char position={[interpolate(f, [0, 50], [-0.2, 2.2]), 0, interpolate(f, [0, 50], [-0.6, 1.6])]} {...SON} rotY={0.9} walk={1.3} expr="angry" gesture="fist" />
      </Valley>
    )}</At>
  )},

  // 17 "and still welcomes that child into the world," — the same father in the nursery, newborn in his arms
  {s: w('and still welcomes'), e: w('not because'), scene: () => (
    <Nursery>
      <Cam from={[0.3, 1.6, 3.8]} to={[0.1, 1.55, 3.0]} look={[0.1, 1.35, 0]} />
      <Char position={[0, 0, 0]} {...FATHER} expr="smile" baby gesture="hold" glow={0.6} />
    </Nursery>
  ), vignette: 0.45},

  // 18 "not because he wants the distance,"
  {s: w('not because'), e: w('but because the distance'), scene: () => (
    <Valley mood="sunset" sheep={false}>
      <Cam from={[1.6, 2.8, 2.4]} to={[1.4, 2.6, 1.4]} look={[0.2, 0.6, -8]} />
      <Char position={[-0.3, 0, -3.4]} {...FATHER} rotY={Math.PI} expr="sad" scale={0.9} />
      <Char position={[0.4, 0, -12]} {...SON} rotY={Math.PI} walk={1} scale={0.9} />
      <mesh position={[0.2, 0.02, -6.5]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1, 11]} /><meshStandardMaterial color="#c9a46a" /></mesh>
    </Valley>
  ), overlay: (L) => <Tag at={L(w('distance')) - 3} text="DISTANCE" top={140} bg="#ff8a3d" />},

  // 19 "but because the distance was never"
  {s: w('but because the distance'), e: w('the whole story'), scene: () => (
    <At from={0}>{(f) => (
      <Valley mood="sunset" sheep={false}>
        <Cam from={[0, 1.6, 4.0]} to={[0, 1.6, 3.2]} look={[0, 1.3, 0]} />
        <Char position={[0, 0, 0]} {...SON} rotY={interpolate(f, [8, 30], [Math.PI, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} expr={f > 30 ? 'sad' : 'angry'} gesture="hold" gestureT={prog(f, 30, 40)} />
      </Valley>
    )}</At>
  )},

  // 20 "the whole story of who his son would become." — he comes home; the father runs out with open arms; the son bows his head
  {s: w('the whole story'), e: w('god does the same'), scene: () => (
    <At from={0}>{(f) => {
      const meet = 50;
      return (
        <Valley mood="sunset" sheep={false} trees={false}>
          <Cam from={[0.4, 2.0, 6.6]} to={[0.2, 1.9, 5.6]} look={[0, 1.2, 0]} />
          <Farmyard />
          <Char position={[interpolate(f, [0, meet], [-1.8, -0.6], {extrapolateRight: 'clamp'}), 0, 0]} {...FATHER} rotY={0.9} walk={f < meet ? 1.6 : 0} expr="smile" gesture={f >= meet ? 'open' : 'none'} gestureT={prog(f, meet, meet + 8)} glow={f >= meet ? 0.7 : 0} />
          <Char position={[interpolate(f, [0, meet], [1.9, 0.6], {extrapolateRight: 'clamp'}), 0, 0]} {...SON} rotY={-0.9} walk={f < meet ? 1.2 : 0} expr={f >= meet ? 'sad' : 'neutral'} headTilt={f >= meet ? 0.25 : 0} gesture={f >= meet ? 'hold' : 'none'} />
          {f >= meet && <Heart position={[0, 2.9, 0]} scale={0.3 * prog(f, meet + 4, meet + 12)} />}
        </Valley>
      );
    }}</At>
  )},

  // ===== GOD DOES THE SAME =====
  // 21 "God does the same." — the clouds part and light pours over people on a hill
  {s: w('god does the same'), e: w('he set life'), scene: () => (
    <At from={0}>{(f) => (
      <Valley mood="sunset" sheep={false} trees={false} river={false}>
        <Cam from={[0, 2.0, 8.5]} to={[0, 2.2, 7.6]} look={[0, 4.6, -4]} lookTo={[0, 1.6, -1]} />
        <CloudsPart t={prog(f, 0, 36)} />
        <SkyBeam position={[0, 0, -2]} radius={2.6} opacity={0.1 + prog(f, 0, 36) * 0.1} />
        <group position={[0, 0, -1]}><Crowd n={10} radius={2.4} z={0} scale={0.75} /></group>
      </Valley>
    )}</At>
  )},

  // 22 "He set life and death before His people and said," — LIFE / DEATH fork + Deuteronomy 30:19
  {s: w('he set life'), e: w('choose life'), scene: () => (
    <Valley mood="afternoon" sheep={false} trees={false}>
      <Cam from={[0, 3.6, 9]} to={[0, 3.2, 7.6]} look={[0, 1.0, -3]} />
      <Fork labels={['LIFE', 'DEATH']} lifeDeath />
      <Crowd n={6} radius={1.6} z={2.6} scale={0.7} />
    </Valley>
  ), overlay: (L) => <Verse at={L(w('life')) - 4} refText="DEUTERONOMY 30:19" text="I have set before you life and death… choose life." top={80} />},

  // 23 "'Choose life,'" — he steps onto the life road; flowers bloom
  {s: w('choose life'), e: w('because a heart'), scene: () => (
    <At from={0}>{(f) => (
      <Valley mood="afternoon" sheep={false} trees={false}>
        <Cam from={[-0.6, 2.2, 5.4]} to={[-1.0, 2.0, 4.4]} look={[-1.2, 1.0, -1]} />
        <Fork labels={['LIFE', 'DEATH']} lifeDeath bloom={prog(f, 0, 30)} />
        <Char position={[interpolate(f, [0, 40], [0, -1.1], {extrapolateRight: 'clamp'}), 0, interpolate(f, [0, 40], [1.4, -0.4], {extrapolateRight: 'clamp'})]} {...YOU} rotY={Math.PI + 0.5} walk={1} jump={f > 40 ? 0.4 : 0} gesture={f > 40 ? 'armsUp' : 'none'} expr="smile" />
      </Valley>
    )}</At>
  )},

  // 24 "because a heart that can't refuse can't truly love," — wind-up robot vs a glowing heart
  {s: w('because a heart'), e: w('and love only'), scene: (L) => (
    <At from={0}>{(f) => (
      <Void2 floorY={0}>
        <Cam from={[0, 1.2, 7.4]} to={[0, 1.2, 6.6]} look={[0, 1.1, 0]} />
        <group position={[-0.75, 0, 0]}>
          <Char {...ROBOT} expr="neutral" blink={false} armL={0.1} armR={-0.1} />
          <mesh position={[0, 0.9, -0.38]} rotation={[0, 0, f * 0.15]}><torusGeometry args={[0.16, 0.035, 8, 20]} /><meshStandardMaterial color="#d8c060" metalness={0.6} roughness={0.3} /></mesh>
        </group>
        <Heart position={[0.85, 1.3, 0]} scale={0.5} />
        <At from={L(w('refuse')) - 2}>{(g) => (g >= 0 ? <TextPlane lines={[{text: "CAN'T SAY NO", color: '#2a0000', size: 70}]} w={1.5} h={0.34} position={[-0.75, 2.55, 0.3]} bg={{color: '#ff6a5a', radius: 40}} /> : null)}</At>
      </Void2>
    )}</At>
  )},

  // 25 "and love only means something" — an open birdcage: the bird is free to go
  {s: w('and love only'), e: w('when walking away'), scene: () => (
    <Valley mood="afternoon" sheep={false}>
      <Cam from={[0.1, 1.6, 5.0]} to={[0.0, 1.55, 4.3]} look={[0.0, 1.1, 0]} />
      <mesh position={[0.45, 0.35, 0.2]}><cylinderGeometry args={[0.32, 0.36, 0.7, 12]} /><meshStandardMaterial color="#8a5a32" flatShading /></mesh>
      <Birdcage position={[0.45, 0.7, 0.2]} door={1} />
      <Bird position={[0.6, 1.35, 0.62]} flap={false} />
      <Char position={[-0.55, 0, 0]} {...YOU} rotY={0.5} expr="smile" gesture="open" />
    </Valley>
  )},

  // 26 "when walking away was always possible." — the bird flies out… and comes back to land on his hand
  {s: w('when walking away'), e: w('so the chance'), scene: () => (
    <At from={0}>{(f) => {
      const a = f / 12;
      const out = prog(f, 0, 30), back = prog(f, 48, 80);
      const fly = [0.6 + Math.sin(a) * 1.6 * out, 1.4 + out * 1.4 - back * 1.3, 0.6 + Math.cos(a) * 1.2 * out - out * 0.6];
      const hand = [-0.2, 1.1, 0.45];
      const p = fly.map((v, i) => v + (hand[i] - v) * back);
      return (
        <Valley mood="afternoon" sheep={false}>
          <Cam from={[0.1, 1.8, 5.4]} to={[0.0, 1.7, 4.6]} look={[0.0, 1.5, 0]} />
          <mesh position={[0.45, 0.35, 0.2]}><cylinderGeometry args={[0.32, 0.36, 0.7, 12]} /><meshStandardMaterial color="#8a5a32" flatShading /></mesh>
          <Birdcage position={[0.45, 0.7, 0.2]} door={1} />
          <Bird position={p} flap={back < 0.98} />
          <Char position={[-0.55, 0, 0]} {...YOU} rotY={0.5} expr={back > 0.9 ? 'smile' : 'neutral'} look={0.4} gesture={back > 0.3 ? 'point' : 'open'} />
          {back > 0.95 && <Heart position={[-0.1, 2.5, 0.3]} scale={0.25 * prog(f, 80, 90)} />}
        </Valley>
      );
    }}</At>
  )},

  // ===== THE FLAW THAT ISN'T =====
  // 27 "So the chance of rejection was never a flaw in the design."
  {s: w('so the chance'), e: w('it was the cost'), scene: (L) => (
    <At from={0}>{(f) => (
      <>
        <color attach="background" args={['#120c18']} />
        <ambientLight intensity={0.5} />
        <pointLight position={[0, 4, 2]} intensity={10} color="#ffd8a0" distance={10} />
        <Cam from={[0, 5.2, 2.6]} to={[0, 4.6, 1.6]} look={[0, 0, 0]} />
        <Blueprint stamp={prog(f, L(w('rejection')) - 2, L(w('rejection')) + 6)} cross={prog(f, L(w('never', 2)) - 2, L(w('never', 2)) + 8)} />
      </>
    )}</At>
  )},

  // 28 "It was the cost of making love real."
  {s: w('it was the cost'), e: w('and someone who'), scene: () => (
    <Void2 accent="#ff3a5a">
      <Cam from={[0, 0, 5.2]} to={[0, 0, 4.0]} look={[0, 0, 0]} orbit={0.4} />
      <Heart scale={0.7} />
    </Void2>
  ), overlay: (L) => <Tag at={L(w('cost')) - 2} text="THE COST OF LOVE" top={140} bg="#ff8aa0" color="#2a0010" />},

  // ===== CLOSE =====
  // 29 "And someone who could have left..." — halfway across a lantern bridge at night, the dark road beyond
  {s: w('and someone who'), e: w('and chose to stay'), scene: () => (
    <Valley mood="night" sheep={false} river={false}>
      <Cam from={[1.8, 1.9, 4.2]} to={[1.4, 1.8, 3.4]} look={[0, 1.2, -1.5]} />
      <group rotation={[0, 0, 0]}><Bridge /></group>
      <Char position={[0, 0.31, -0.6]} {...SON} rotY={Math.PI - 0.3} expr="sad" look={0.7} />
    </Valley>
  ), vignette: 0.6},

  // 30 "and chose to stay," — he turns around and walks back toward the lit house
  {s: w('and chose to stay'), e: w('is everything'), scene: () => (
    <At from={0}>{(f) => (
      <Valley mood="night" sheep={false} river={false}>
        <Cam from={[-1.6, 2.0, -3.4]} to={[-1.3, 1.9, -2.6]} look={[0, 1.1, 2]} />
        <Bridge />
        <House position={[0.6, 0, 7.5]} rotY={Math.PI} door={1} />
        <Char position={[0, 0.31, interpolate(f, [0, 34], [-0.6, 1.2])]} {...SON} rotY={0} walk={1.2} expr="smile" />
      </Valley>
    )}</At>
  ), vignette: 0.55},

  // 31 "is everything He hoped for when He made you." — callback to the hook: YOU under the light, every path glowing gold
  {s: w('is everything'), e: VOICE2_SEC, scene: (L) => (
    <At from={0}>{(f) => (
      <Valley mood="night" sheep={false} trees={false} river={false}>
        <Cam from={[0, 5.5, 6.5]} to={[0, 1.55, 2.6]} look={[0, 0.2, -2]} lookTo={[0, 1.5, 0]} fov={46} fovTo={40} />
        <SkyBeam position={[0, 0, 0]} radius={1.0} opacity={0.22} />
        <GlowPaths grow={1} converge={prog(f, 0, 40)} />
        <Char position={[0, 0, 0]} {...YOU} expr="smile" blink={false} gesture="open" glow={0.6 + prog(f, L(w('you', 4)) - 4, L(w('you', 4)) + 4) * 0.8} />
      </Valley>
    )}</At>
  ), vignette: 0.5},
];

export const Video2: React.FC = () => (
  <AbsoluteFill style={{background: '#000'}}>
    {SHOTS2.map((sh, i) => {
      const from = Math.round(sh.s * FPS2);
      const to = Math.round(sh.e * FPS2);
      const L = (t: number) => Math.round(t * FPS2) - from;
      return (
        <Sequence key={i} from={from} durationInFrames={Math.max(1, to - from)} name={`shot ${i + 1}`}>
          <AbsoluteFill><Canvas><ShotDur.Provider value={Math.max(1, to - from)}>{sh.scene(L)}</ShotDur.Provider></Canvas></AbsoluteFill>
          {sh.overlay?.(L)}
          <Grade vignette={sh.vignette ?? 0.5} />
        </Sequence>
      );
    })}
    <Audio src={staticFile('voice2.mp3')} />
    <SFX2 />
  </AbsoluteFill>
);
