import React from 'react';
import {AbsoluteFill, Sequence, Audio, staticFile, useCurrentFrame, interpolate} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import words from '../data/words3.json';
import {Cam, Char, P, QMark, Glow, prog, ShotDur, CamK} from './three/kit';
import {Valley} from './three/sets';
import {SkyBeam, Heart, House} from './three/sets2';
import {
  Fish, Plate, Table, Tomb, Spirit, CloudBank, Easel, Book, NightWindow, Room, ThoughtGhost, Palm, Magnifier, Hourglass,
  LetterScroll, Mirror, Thermometer, Cane, Bandage, HospitalBed, SeedTree, Phone, PaperPlane, YesNo,
} from './three/sets3';
import {Grade} from './ui/Grade';

export const FPS3 = 30;
export const VOICE3_SEC = 69.8;
export const TOTAL3 = Math.ceil((VOICE3_SEC + 0.5) * FPS3);
export const W3 = 1920;
export const H3 = 1080;

const WL = (words as {w: string; s: number}[]).map((x) => ({w: x.w.replace(/\(\d\)$/, ''), s: x.s}));
/** start time (s) of the n-th occurrence of a spoken phrase */
const w = (phrase: string, n = 1): number => {
  const p = phrase.toLowerCase().split(' ');
  let c = 0;
  for (let i = 0; i + p.length <= WL.length; i++) if (p.every((x, k) => WL[i + k].w === x) && ++c === n) return WL[i].s;
  throw new Error('phrase not found: ' + phrase + ' #' + n);
};
/** scene cut sits just before the first word of the new sentence */
const cut = (phrase: string, n = 1) => Math.max(0, w(phrase, n) - 0.12);

const JESUS = {tag: 'JESUS', robe: '#f6f1e6', sash: '#e0962e', hair: 'long' as const, beard: true, skin: P.skinB, tagColor: '#fff3d6'};
const YOU = {tag: 'YOU', robe: '#2a8a9a', skin: P.skinA, tagColor: '#c8fff6'};
const DISC = [
  {robe: '#c0602a', skin: P.skinA, beard: true},
  {robe: '#3a7ac0', skin: P.skinC},
  {robe: '#7a5ad0', skin: P.skinB, beard: true},
  {robe: '#5aa04a', skin: P.skinA},
  {robe: '#d0a030', skin: P.skinC, beard: true},
];

const At: React.FC<{from: number; children: (f: number) => React.ReactNode}> = ({from, children}) => {
  const f = useCurrentFrame();
  return <>{children(f - from)}</>;
};
/** pop-in scale for an object that appears on its word */
/** compress horizontal layout for the vertical 9:16 frame */
const sx = (v: boolean, x: number, k = 0.5) => (v ? x * k : x);
const pop = (f: number, at: number) => interpolate(f, [at, at + 6, at + 10], [0, 1.12, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

type L = (t: number) => number;
type Shot = {s: number; e: number; scene: (L: L, v: boolean) => React.ReactNode; vignette?: number};

const Canvas: React.FC<{children: React.ReactNode; v?: boolean}> = ({children, v}) => (
  <ThreeCanvas width={v ? 1080 : W3} height={v ? 1920 : H3} camera={{fov: v ? 50 : 32, position: [0, 2, 8], near: 0.05, far: 500}} gl={{antialias: true, toneMapping: THREE.NoToneMapping}}>
    <CamK.Provider value={v ? 1.35 : 1}>{children}</CamK.Provider>
  </ThreeCanvas>
);

const Lights: React.FC<{warm?: string; k?: number}> = ({warm = '#fff0d4', k = 1}) => (
  <>
    <hemisphereLight args={['#d8e8ff', '#5a4030', 0.7 * k]} />
    <directionalLight position={[4, 8, 6]} intensity={1.6 * k} color={warm} />
    <ambientLight intensity={0.2 * k} />
  </>
);

export const SHOTS3: Shot[] = [
  // ===== HOOK (one continuous scene, slow push-in, no cuts) =====
  // "Jesus ate fish after He rose from the dead. So what will your body be like in heaven?"
  {s: 0, e: cut('most people'), scene: (L, v) => (
    <At from={0}>{(f) => {
      const fish = L(w('fish')), rose = L(w('rose')), body = L(w('your body')), heaven = L(w('heaven'));
      return (
        <Valley mood="dusk" sheep={false} river={false}>
          <Cam from={[0, 1.7, 4.5]} to={[0.12, 1.68, 3.9]} look={[-0.3, 1.35, -0.6]} orbit={0.04} />
          {/* the open tomb behind him: the twist */}
          <Tomb position={[v ? -0.9 : -2.5, 0, v ? -4.6 : -3.6]} open={prog(f, rose - 4, rose + 26)} scale={1.0} />
          <Table position={[0, 0, 0.6]} w={2.4} d={1.2} />
          <Plate position={[0.15, 0.98, 0.7]} />
          <group scale={pop(f, fish)}><Fish position={[0.15, 1.1, 0.7]} scale={0.7} rot={[0, 0.3, 0]} /></group>
          <Char position={[0.15, 0, -0.1]} {...JESUS} expr="smile" gesture="hold" gestureT={prog(f, fish, fish + 10)} glow={0.6} blink={false} />
          {f >= body - 4 && <Char position={[v ? 0.5 : 1.75, 0, v ? 1.2 : 0.9]} {...YOU} rotY={-0.5} walk={f < body + 20 ? 1 : 0} expr="shock" gesture="hold" gestureT={prog(f, body + 10, body + 18)} scale={pop(f, body - 4) * 0.95} />}
          {f >= heaven - 2 && <SkyBeam position={[v ? 0.5 : 1.75, 0, v ? 1.2 : 0.9]} radius={0.8} opacity={0.15 * prog(f, heaven - 2, heaven + 12)} />}
        </Valley>
      );
    }}</At>
  ), vignette: 0.45},

  // "Most people picture heaven as spirits floating on clouds. But that picture isn't from the Bible."
  {s: cut('most people'), e: cut('and one meal'), scene: (L, v) => (
    <At from={0}>{(f) => {
      const ppl = L(w('people')), pic1 = L(w('picture')), sp = L(w('spirits')), cl = L(w('clouds')), pic2 = L(w('picture', 2)), bib = L(w('bible'));
      const back = prog(f, pic2 - 4, pic2 + 16);
      return (
        <>
          <color attach="background" args={['#2a1c30']} />
          <Lights k={1.1} />
          <Cam from={[0, 1.6, 4.4]} to={[0, 1.6, 4.4]} look={[0, 1.6, 0]} />
          {/* the "picture": a golden frame holding the cliché heaven */}
          <group position={[interpolate(back, [0, 1], [0, -0.75]), interpolate(back, [0, 1], [1.6, 1.75]), 0]} scale={interpolate(back, [0, 1], [1, 0.42]) * pop(f, pic1 - 2)} rotation={[0, 0, -prog(f, bib + 8, bib + 24) * 0.5]}>
            <mesh position={[0, 0, -0.05]}><planeGeometry args={[4.6, 2.7]} /><meshBasicMaterial color="#9ac8ff" /></mesh>
            {[[0, 1.4, 4.9, 0.16], [0, -1.4, 4.9, 0.16], [-2.4, 0, 0.16, 2.95], [2.4, 0, 0.16, 2.95]].map(([x, y, ww, hh], k) => (
              <mesh key={k} position={[x, y, 0]}><boxGeometry args={[ww, hh, 0.12]} /><meshStandardMaterial color="#d8a030" emissive="#d8a030" emissiveIntensity={0.35} metalness={0.4} roughness={0.4} /></mesh>
            ))}
            <group scale={0.55} position={[0, -0.5, 0]}>
              <group scale={pop(f, cl)}><CloudBank position={[0, 0, 0]} scale={1.2} /><CloudBank position={[-2.6, 1.0, -0.5]} scale={0.8} seed={7} /><CloudBank position={[2.7, 0.8, -0.5]} scale={0.8} seed={9} /></group>
              {[-2.0, 0, 2.0].map((x, k) => (f >= sp + k * 3 ? <Spirit key={x} position={[x, 0.6 + (k === 1 ? 0.35 : 0), 0.3]} scale={pop(f, sp + k * 3)} /> : null))}
            </group>
          </group>
          {back > 0.05 && (
            <group position={[-0.75, 0, 0]} scale={back}>
              {[-0.45, 0.45].map((x) => <mesh key={x} position={[x, 0.85, -0.1]} rotation={[0.08, 0, -x * 0.3]}><boxGeometry args={[0.06, 1.8, 0.06]} /><meshStandardMaterial color="#8a5226" /></mesh>)}
            </group>
          )}
          {/* "most people": a row of onlookers gazing up at the picture */}
          {[-1.6, -0.8, 0, 0.8, 1.6].map((x, k) => (f >= ppl + k * 2 ? (
            <group key={x} position={[x, 0.15 - Math.abs(x) * 0.05, 1.5]} scale={pop(f, ppl + k * 2) * 0.62}>
              <Char rotY={Math.PI} robe={['#c0602a', '#3a7ac0', '#7a5ad0', '#5aa04a', '#d0a030'][k]} hair={k % 2 ? 'long' : 'short'} skin={[P.skinA, P.skinB, P.skinC][k % 3]} bob={k} />
            </group>
          ) : null))}
          {f >= bib - 2 && <Book position={[1.15, 0.9, 0.8]} scale={pop(f, bib - 2) * 0.9} open={prog(f, bib, bib + 12)} />}
        </>
      );
    }}</At>
  )},

  // "And one meal proves it. It's Sunday night. Three days after the cross."
  {s: cut('and one meal'), e: cut('the disciples'), scene: (L, v) => (
    <At from={0}>{(f) => {
      const meal = L(w('meal')), night = L(w('night')), cross = L(w('cross'));
      return (
        <>
          <color attach="background" args={['#1a0f1e']} />
          <ambientLight intensity={0.35} />
          <spotLight position={[0, 5, 2]} angle={0.35} penumbra={0.5} intensity={30} color="#ffe0b0" target-position={[0, 0.9, 0]} />
          <Cam from={[-0.2, 1.8, 3.4]} to={[1.8, 2.1, 2.8]} look={[0, 1.05, 0]} lookTo={[2.7, 2.0, -1.6]} />
          <Table position={[0, 0, 0]} w={2} d={1.1} />
          <group scale={pop(f, meal)}><Plate position={[0, 0.98, 0]} /><Fish position={[0, 1.1, 0]} scale={0.7} /></group>
          <group position={[2.8, 2.1, -1.8]} scale={0.9}>
            {f >= night - 4 && <NightWindow crosses={prog(f, cross - 4, cross + 12)} />}
          </group>
          <mesh position={[1, 2, -1.9]}><planeGeometry args={[12, 6]} /><meshStandardMaterial color="#3a2430" /></mesh>
        </>
      );
    }}</At>
  )},

  // "The disciples are hiding behind locked doors. Then Jesus is standing in the room."
  {s: cut('the disciples'), e: cut('they freeze'), scene: (L, v) => (
    <At from={0}>{(f) => {
      const lock = L(w('locked')), jesus = L(w('jesus', 2));
      return (
        <>
          <color attach="background" args={['#120a10']} />
          <ambientLight intensity={0.35} color="#ffd8b0" />
          <pointLight position={[-3, 2, -1.5]} intensity={8} color="#ffb860" distance={9} />
          <Cam from={[-0.6, 2.0, 6.8]} to={[-0.4, 1.9, 6.0]} look={[-0.6, 1.3, -1]} />
          <Room lock={prog(f, lock - 2, lock + 8)} warm={prog(f, jesus - 4, jesus + 10)} />
          {DISC.map((d, i) => (
            <Char key={i} position={[v ? -1.3 + i * 0.6 : -3.4 + i * 0.75, 0, (v ? -1.6 : -0.6) + (i % 2) * 0.5]} {...d} rotY={v ? 0 : 0.4} expr="worried" bob={i} look={f >= jesus ? 0.6 : Math.sin(f / 10 + i) * 0.4} scale={0.9} />
          ))}
          {f >= jesus - 4 && <group scale={interpolate(f, [jesus - 4, jesus + 8], [0.6, 1], {extrapolateRight: 'clamp'})}><Char position={[v ? 0.2 : 1.0, 0, v ? 0.6 : 0]} {...JESUS} expr="smile" glow={1} gesture="open" gestureT={prog(f, jesus + 8, jesus + 18)} /></group>}
        </>
      );
    }}</At>
  ), vignette: 0.55},

  // "They freeze. They think He's a ghost. He says, 'Look at my hands and my feet. Touch me.'"
  {s: cut('they freeze'), e: cut("a ghost doesn't"), scene: (L, v) => (
    <At from={0}>{(f) => {
      const ghost = L(w('ghost')), hands = L(w('hands'));
      return (
        <>
          <color attach="background" args={['#160c12']} />
          <ambientLight intensity={0.45} color="#ffd8b0" />
          <pointLight position={[1, 3, 3]} intensity={10} color="#fff0d0" distance={10} />
          <Cam from={[-1.2, 1.9, 5.6]} to={[-0.6, 1.85, 4.8]} look={[0, 1.5, 0]} />
          {DISC.slice(0, 3).map((d, i) => (
            <Char key={i} position={[sx(v, -1.9 + i * 0.85, 0.55), 0, 0.3 - i * 0.2]} {...d} rotY={0.5} expr="shock" blink={false} bob={i} />
          ))}
          {f >= ghost - 2 && <ThoughtGhost position={[v ? -0.5 : -1.2, 3.0, 0.6]} s={pop(f, ghost - 2) * 0.8} />}
          <Char position={[v ? 0.6 : 1.4, 0, v ? -1.4 : -0.2]} {...JESUS} rotY={-0.5} expr="smile" glow={0.7} gesture={f >= hands - 2 ? 'open' : 'none'} gestureT={prog(f, hands - 2, hands + 8)} />
        </>
      );
    }}</At>
  ), vignette: 0.55},

  // "A ghost doesn't have flesh and bones. Then He asks a strange question."
  {s: cut("a ghost doesn't"), e: cut('do you have'), scene: (L, v) => (
    <At from={0}>{(f) => {
      const flesh = L(w('flesh')), q = L(w('question'));
      const reach = prog(f, 4, flesh);
      return (
        <>
          <color attach="background" args={['#1c1014']} />
          <ambientLight intensity={0.6} color="#ffe0c0" />
          <pointLight position={[0, 2, 3]} intensity={10} color="#fff0d0" distance={8} />
          <Cam from={[0, 0.2, 4.6]} to={[0, 0.2, 4.0]} look={[0, 0.3, 0]} />
          <Palm position={[0.7, 0, 0]} scale={1.1} />
          {/* a disciple's finger reaching in from the left */}
          <group position={[interpolate(reach, [0, 1], [-3.2, -0.15]), 0.15, 0.25]} rotation={[0, 0, -Math.PI / 2]}>
            <mesh><capsuleGeometry args={[0.13, 1.6, 6, 12]} /><meshStandardMaterial color={P.skinA} emissive={P.skinA} emissiveIntensity={0.35} /></mesh>
          </group>
          {f >= flesh && <Glow position={[0.25, 0.15, 0.4]} size={1.4 * prog(f, flesh, flesh + 6)} color="#ffe8b0" opacity={0.8} />}
          {f >= q - 2 && <QMark position={[0.6, 1.35, 0.2]} scale={pop(f, q - 2) * 0.75} />}
        </>
      );
    }}</At>
  )},

  // "'Do you have anything here to eat?' They hand Him a piece of grilled fish. And He eats it, right in front of them."
  {s: cut('do you have'), e: cut("a ghost can't"), scene: (L, v) => (
    <At from={0}>{(f) => {
      const fish = L(w('fish', 2)), eats = L(w('eats'));
      const hand = prog(f, fish - 12, fish + 4);
      return (
        <>
          <color attach="background" args={['#1a0e0c']} />
          <ambientLight intensity={0.5} color="#ffd8b0" />
          <pointLight position={[0, 3.2, 2]} intensity={14} color="#ffcf90" distance={10} />
          <Cam from={[0.3, 1.9, 5.0]} to={[0.1, 1.85, 4.3]} look={[0, 1.35, 0]} />
          <Table position={[0, 0, 0.3]} w={3.4} d={1.2} />
          <Char position={[0, 0, -0.5]} {...JESUS} expr="smile" glow={0.5} gesture={f >= eats ? 'hold' : 'open'} gestureT={1} />
          <Char position={[v ? -0.95 : -1.5, 0, -0.2]} {...DISC[0]} rotY={0.5} expr={f >= eats ? 'shock' : 'neutral'} blink={f < eats} />
          <Char position={[v ? 0.95 : 1.5, 0, -0.2]} {...DISC[1]} rotY={-0.5} expr={f >= eats ? 'shock' : 'neutral'} gesture="hold" gestureT={hand} blink={f < eats} />
          <group position={[interpolate(hand, [0, 1], [1.1, 0.25]), 0, interpolate(hand, [0, 1], [0.4, 0.45])]}>
            <Plate position={[0, 0.98, 0]} scale={0.8} />
            {f >= fish && <Fish position={[0, 1.08, 0]} scale={0.6 * pop(f, fish)} bite={prog(f, eats + 4, eats + 30)} />}
          </group>
        </>
      );
    }}</At>
  )},

  // "A ghost can't eat. That's a real body. One you can touch."
  {s: cut("a ghost can't"), e: cut("but here's"), scene: (L, v) => (
    <At from={0}>{(f) => {
      const real = L(w('real body')), touch = L(w('touch', 2));
      const fall = prog(f, 4, real);
      return (
        <>
          <color attach="background" args={['#0e1424']} />
          <ambientLight intensity={0.6} />
          <pointLight position={[0, 4, 3]} intensity={10} color="#e8f0ff" distance={10} />
          <Cam from={[0, 1.6, 6.2]} to={[0, 1.6, 5.6]} look={[0, 1.2, 0]} />
          <Spirit position={[v ? -0.55 : -1.2, 0.3, 0]} scale={v ? 1.1 : 1.5} harp={false} opacity={0.4} />
          {/* fish drops straight through the ghost */}
          <Fish position={[v ? -0.55 : -1.2, 2.6 - fall * 2.4, 0.2]} scale={0.6} rot={[0, 0, fall * 3]} />
          {f >= real - 2 && <Char position={[v ? 0.6 : 1.4, 0, v ? -0.8 : 0]} {...JESUS} rotY={-0.3} expr="smile" glow={0.8} scale={pop(f, real - 2)} gesture={f >= touch ? 'point' : 'open'} />}
        </>
      );
    }}</At>
  )},

  // "But here's what almost everyone misses. His hands still had the scars."
  {s: cut("but here's"), e: cut('same jesus'), scene: (L, v) => (
    <At from={0}>{(f) => {
      const scars = L(w('scars'));
      const sweep = prog(f, 0, scars);
      return (
        <>
          <color attach="background" args={['#241612']} />
          <ambientLight intensity={0.6} color="#ffe0c0" />
          <pointLight position={[0, 2, 3]} intensity={9} color="#fff0d0" distance={8} />
          <Cam from={[0, 0.3, 4.6]} to={[0, 0.3, 4.1]} look={[0, 0.3, 0]} />
          <Palm position={[0, 0, 0]} scale={1.05} scar={prog(f, scars - 2, scars + 6)} />
          <Magnifier position={[interpolate(sweep, [0, 1], [-1.8, 0.05]), interpolate(sweep, [0, 1], [1.2, 0.1]), 0.5]} scale={0.95} />
          {f >= scars && <Glow position={[0, 0.05, 0.6]} size={1.4} color="#ff9a7a" opacity={0.5} />}
        </>
      );
    }}</At>
  )},

  // "Same Jesus. Same hands. Just never dying again."
  {s: cut('same jesus'), e: cut('and paul'), scene: (L, v) => (
    <At from={0}>{(f) => {
      const nev = L(w('never'));
      return (
        <Valley mood="dawn" sheep={false} river={false}>
          <Cam from={[0.3, 1.6, 4.8]} to={[0.2, 1.55, 4.2]} look={[0.4, 1.3, 0]} />
          <Char position={[v ? -0.3 : -0.6, 0, v ? -0.6 : 0]} {...JESUS} expr="smile" glow={0.8} gesture="open" gestureT={prog(f, L(w('hands', 3)) - 2, L(w('hands', 3)) + 8)} />
          <Hourglass position={[v ? 0.55 : 1.4, 1.0, v ? 0.9 : 0.3]} scale={0.7} stop={prog(f, nev, nev + 14)} />
        </Valley>
      );
    }}</At>
  ), vignette: 0.45},

  // "And Paul says your body will be like His. Real hands. A real face. Still you."
  {s: cut('and paul'), e: cut('but no more'), scene: (L, v) => (
    <At from={0}>{(f) => {
      const paul = L(w('paul')), hands = L(w('hands', 4)), face = L(w('face')), still = L(w('still you'));
      return (
        <>
          <color attach="background" args={['#2a1c3a']} />
          <Lights k={1} />
          <pointLight position={[0, 3, 3]} intensity={6} color="#ffe8c8" distance={9} />
          <Cam from={[0, 1.7, 5.4]} to={[0, 1.65, 4.8]} look={[-0.3, 1.5, 0]} />
          <group position={[v ? -0.5 : -2.0, v ? 3.0 : 2.3, -0.5]} scale={pop(f, paul) * (v ? 0.8 : 1)}><LetterScroll scale={0.9} open={prog(f, paul, paul + 10)} /></group>
          <Mirror position={[v ? 0.65 : 1.2, 0, -0.3]} shine={prog(f, face - 2, face + 8)} />
          <Char position={[v ? -0.35 : -0.4, 0, 0.4]} {...YOU} rotY={0.6} expr={f >= still ? 'smile' : 'neutral'} gesture={f >= hands - 2 ? 'armsUp' : 'none'} gestureT={prog(f, hands - 2, hands + 6) * (1 - prog(f, face, face + 8) * 0.6)} glow={f >= still ? 0.6 : 0} />
        </>
      );
    }}</At>
  )},

  // "But no more sickness. No more aging. No more pain. No more goodbyes at a hospital bed."
  {s: cut('but no more'), e: cut("your body won't"), scene: (L, v) => (
    <At from={0}>{(f) => {
      const items: [string, React.ReactNode][] = [['sickness', <Thermometer />], ['aging', <Cane />], ['pain', <Bandage />], ['goodbyes', <HospitalBed />]];
      return (
        <>
          <color attach="background" args={['#0f1a2a']} />
          <ambientLight intensity={0.7} />
          <pointLight position={[0, 3, 4]} intensity={10} color="#e8f4ff" distance={12} />
          <Cam from={[0, 1.0, 7.2]} to={[0, 1.0, 6.6]} look={[0, 1.0, 0]} />
          {items.map(([word, node], i) => {
            const at = L(w(word)) - 2;
            const next = i < items.length - 1 ? L(w(items[i + 1][0])) - 2 : at + 60;
            const gone = prog(f, next - 8, next + 2);
            if (f < at) return null;
            return (
              <group key={word} position={[0, word === 'goodbyes' ? 0.15 : 1.0, 0]} scale={pop(f, at) * (1 - gone) * 1.9}>
                {node}
                {gone > 0 && <Glow size={2.2 * gone + 0.5} color="#fff6d0" opacity={0.7 * (1 - gone * 0.5)} />}
              </group>
            );
          })}
        </>
      );
    }}</At>
  )},

  // "Your body won't be thrown away. It will be raised, and made new."
  {s: cut("your body won't"), e: cut('so be honest'), scene: (L, v) => (
    <At from={0}>{(f) => {
      const thrown = L(w('thrown')), raised = L(w('raised'));
      return (
        <Valley mood="afternoon" sheep={false} river={false}>
          <Cam from={[0, 1.5, 5.0]} to={[0, 1.9, 5.6]} look={[0, 1.0, 0]} lookTo={[0, 1.8, 0]} />
          <SeedTree plant={prog(f, thrown - 6, thrown + 10)} grow={prog(f, raised - 2, raised + 22)} />
        </Valley>
      );
    }}</At>
  )},

  // "So be honest: do you think we'll recognize each other in heaven? Yes or no. Tell me below."
  {s: cut('so be honest'), e: cut('and if someone'), scene: (L, v) => (
    <At from={0}>{(f) => {
      const rec = L(w('recognize')), yes = L(w('yes')), below = L(w('below'));
      const run = prog(f, rec - 10, rec + 30);
      return (
        <Valley mood="dawn" sheep={false} river={false}>
          <Cam from={[0, 1.9, 6.6]} to={[0, 1.85, 6.0]} look={[0, 1.7, 0]} />
          <Char position={[interpolate(run, [0, 1], [v ? -1.7 : -3.2, v ? -0.72 : -0.75]), 0, 0]} {...YOU} rotY={Math.PI / 2 - 0.3} walk={run < 1 ? 1.4 : 0} expr="smile" glow={0.4} />
          <Char position={[interpolate(run, [0, 1], [v ? 1.7 : 3.2, v ? 0.72 : 0.75]), 0, 0]} robe="#c04a8a" hair="long" skin={P.skinC} tag="FRIEND" tagColor="#ffd2e8" rotY={-Math.PI / 2 + 0.3} walk={run < 1 ? 1.4 : 0} expr="smile" glow={0.4} />
          {run >= 1 && f < yes && <QMark position={[0, 2.6, 0]} scale={pop(f, rec + 30) * 0.7} />}
          <group scale={v ? 0.62 : 1} position={[0, v ? 1.0 : 0, 0]}><YesNo show={prog(f, yes - 2, yes + 14)} arrow={prog(f, below - 2, below + 6)} /></group>
        </Valley>
      );
    }}</At>
  )},

  // "And if someone you love is fighting their body right now, send this to them."
  {s: cut('and if someone'), e: VOICE3_SEC + 0.5, scene: (L, v) => (
    <At from={0}>{(f) => {
      const love = L(w('love')), send = L(w('send'));
      const fly = prog(f, send, send + 40);
      return (
        <Valley mood="night" sheep={false} river={false}>
          <Cam from={[-1.6, 1.8, 5.2]} to={[-1.1, 1.9, 4.8]} look={[0.6, 1.4, -2.5]} />
          <Char position={[v ? -0.6 : -1.6, 0, 1.2]} {...YOU} rotY={0.7} expr="smile" gesture="hold" gestureT={1} />
          <Phone position={[v ? -0.25 : -1.25, 1.12, 1.62]} rot={[-0.5, 0.7, 0]} scale={0.6} />
          {f >= love - 2 && <Heart position={[v ? -0.6 : -1.6, 2.7, 1.2]} scale={0.3 * pop(f, love - 2)} />}
          <House position={[v ? 1.2 : 3.4, 0, -6]} rotY={-0.4} door={0.2 + fly * 0.8} />
          {f >= send && fly < 1 && <PaperPlane position={[interpolate(fly, [0, 1], [v ? -0.2 : -1.2, v ? 1.2 : 3.2]), 1.3 + Math.sin(fly * Math.PI) * 1.6, interpolate(fly, [0, 1], [1.6, -4.8])]} rot={[0, 0.9, -0.2]} scale={0.6} />}
          {fly >= 1 && <Glow position={[v ? 1.2 : 3.4, 1.4, -4.8]} size={3} color="#ffd27a" opacity={0.7} />}
        </Valley>
      );
    }}</At>
  ), vignette: 0.5},
];

export const Video3V: React.FC = () => <Video3 vertical />;

export const Video3: React.FC<{vertical?: boolean}> = ({vertical = false}) => (
  <AbsoluteFill style={{background: '#000'}}>
    {SHOTS3.map((sh, i) => {
      const from = Math.round(sh.s * FPS3);
      const to = Math.round(sh.e * FPS3);
      const L = (t: number) => Math.round(t * FPS3) - from;
      return (
        <Sequence key={i} from={from} durationInFrames={Math.max(1, to - from)} name={`scene ${i + 1}`}>
          <AbsoluteFill><Canvas v={vertical}><ShotDur.Provider value={Math.max(1, to - from)}>{sh.scene(L, vertical)}</ShotDur.Provider></Canvas></AbsoluteFill>
          <Grade vignette={sh.vignette ?? 0.4} />
        </Sequence>
      );
    })}
    <Audio src={staticFile('v3/voice.wav')} />
  </AbsoluteFill>
);
