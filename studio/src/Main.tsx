import React from 'react';
import {AbsoluteFill, Sequence, Audio, staticFile, useCurrentFrame, interpolate} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import words from '../data/words.json';
import {Cam, Char, P, QMark, Glow, prog, ShotDur, Sheep} from './three/kit';
import {Valley, Stage, Study, DataSpace, FamilyTree, People, Helix, Eden, Village, DuskGraves, Timeline} from './three/sets';
import {Verse, Counter, Tag, Flash} from './ui/Overlays';
import {Grade} from './ui/Grade';
import {SFX} from './sfx';

export const FPS = 30;
export const VOICE_SEC = 104.02;
export const TOTAL = Math.ceil(VOICE_SEC * FPS);

/** start time (s) of the n-th occurrence of a spoken phrase (one or more words) */
const WL = (words as {w: string; s: number}[]).map((x) => ({w: x.w.replace(/\(\d\)$/, ''), s: x.s}));
export const w = (phrase: string, n = 1): number => {
  const p = phrase.toLowerCase().split(' ');
  let c = 0;
  for (let i = 0; i + p.length <= WL.length; i++) {
    if (p.every((x, k) => WL[i + k].w === x) && ++c === n) return WL[i].s;
  }
  throw new Error('phrase not found: ' + phrase + ' #' + n);
};

// cast
const ADAM = {tag: 'ADAM', robe: '#8a5a32', beard: true, skin: P.skinA};
const EVE = {tag: 'EVE', robe: '#2f8a6a', hair: 'long' as const, skin: P.skinC, tagColor: '#ffd9c2'};
const CAIN = {tag: 'CAIN', robe: '#a14a28', beard: true, skin: P.skinB, tagColor: '#ffc9a8'};
const WIFE = {robe: '#7a4a9a', hair: 'long' as const, skin: P.skinA, tagColor: '#e9d2ff'};
const ABEL = {tag: 'ABEL', robe: '#d8c9a8', skin: P.skinC, tagColor: '#e8f4d0'};
const SETH = {tag: 'SETH', robe: '#3a7ac0', skin: P.skinA, tagColor: '#d6e8ff'};
const KID_ROBES = ['#e0703a', '#3aa0c0', '#c04a8a', '#5aa04a', '#e0b030', '#7a5ad0', '#d0503a', '#40b0a0', '#b0703a', '#4a6ad0', '#e08ab0', '#8ab040'];
/** A crowd of Adam's other sons and daughters popping in around the family. */
const Kids: React.FC<{n: number; startAt: number; every?: number; radius?: number; z?: number; seed?: number}> = ({n, startAt, every = 3, radius = 2.4, z = -0.6, seed = 1}) => {
  const f = useCurrentFrame();
  return (
    <>
      {Array.from({length: n}, (_, i) => {
        const a = (i / n) * Math.PI * 1.6 - Math.PI * 0.8 + ((i * 37 + seed) % 7) * 0.03;
        const rr = radius * (0.8 + ((i * 13 + seed) % 5) * 0.08);
        const at = startAt + i * every;
        const sc = interpolate(f, [at, at + 5, at + 8], [0, 0.72, 0.62], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
        if (sc <= 0) return null;
        const girl = i % 2 === 0;
        return <Char key={i} position={[Math.sin(a) * rr, 0, z - Math.cos(a) * rr * 0.6]} scale={sc} robe={KID_ROBES[(i + seed) % KID_ROBES.length]}
          hair={girl ? 'long' : 'short'} skin={[P.skinA, P.skinB, P.skinC][i % 3]} expr="smile" bob={i * 0.7} jump={i % 3 === 0 ? 0.6 : 0}
          gesture={i % 4 === 1 ? 'wave' : i % 4 === 3 ? 'armsUp' : 'none'} rotY={-Math.sin(a) * 0.4} />;
      })}
    </>
  );
};
const JESUS = {tag: 'JESUS', robe: '#f3eee4', sash: '#e0962e', hair: 'long' as const, beard: true, skin: P.skinB, tagColor: '#fff3d6'};

const crowd = (L: (t: number) => number, f: number) => {
  const k = L(w('kids grandkids')), g = L(w('grandkids')), gg = L(w('great')), end = L(w('so by the time'));
  return f < k ? 2 : f < g ? Math.round(interpolate(f, [k, g], [2, 9])) : f < gg ? Math.round(interpolate(f, [g, gg], [9, 60])) : Math.round(interpolate(f, [gg, end], [60, 900], {extrapolateRight: 'clamp'}));
};

type Shot = {cat: string; s: number; e: number; scene: (L: (t: number) => number) => React.ReactNode; overlay?: (L: (t: number) => number) => React.ReactNode; grade?: {vignette?: number; warm?: number}};

const Canvas: React.FC<{children: React.ReactNode}> = ({children}) => (
  <ThreeCanvas width={576} height={1024} camera={{fov: 40, position: [0, 2, 6], near: 0.05, far: 500}} gl={{antialias: true, toneMapping: THREE.NoToneMapping}}>
    {children}
  </ThreeCanvas>
);

/** helper components that read the shot-local frame */
const At: React.FC<{from: number; children: (f: number) => React.ReactNode}> = ({from, children}) => {
  const f = useCurrentFrame();
  return <>{children(f - from)}</>;
};

export const SHOTS: Shot[] = [
  // 1 HOOK — Adam & Eve alone, camera cranes back to an empty world, "?" appears
  {cat: 'field', s: 0, e: w("the bible's"), scene: (L) => (
    <Valley mood="dawn">
      <Cam from={[0, 1.6, 4.3]} to={[0, 4.6, 13]} look={[0, 1.25, 0]} lookTo={[0, 1.0, -6]} fov={40} fovTo={46} />
      <At from={0}>{(f) => <>
        <Char position={[-0.48, 0, 0]} {...ADAM} rotY={0.18} look={Math.sin(f / 12) * 0.5} expr="neutral" gesture={f > L(w('who')) ? 'shrug' : 'none'} gestureT={prog(f, L(w('who')), L(w('who')) + 8)} />
        <Char position={[0.48, 0, 0]} {...EVE} rotY={-0.18} look={-0.15 + Math.sin(f / 15 + 1) * 0.4} expr="smile" bob={1} gesture="wave" gestureT={prog(f, L(w('two')), L(w('two')) + 6) * (1 - prog(f, L(w('who')) - 4, L(w('who')) + 4))} />
      </>}</At>
      <At from={L(w('who'))}>{(f) => <QMark position={[0, 4.4, -5]} scale={1.6} appear={prog(f, 0, 8)} />}</At>
    </Valley>
  ), overlay: (L) => <Tag at={L(w('two'))} text="ONLY 2?" top={150} />},

  // 2 SKEPTIC — sign drops: PLOT HOLE?
  {cat: 'stage', s: w("the bible's"), e: w('cain'), scene: (L) => (
    <Stage expr="smirk" sign={['PLOT HOLE?', 'GENESIS 4']} signAt={3} armR={-0.9}>
    </Stage>
  ), grade: {vignette: 0.85}},

  // 3 CAIN kills Abel — natural afternoon wheat field; Abel falls behind the wheat; Cain panics
  {cat: 'field', s: w('cain'), e: w('anyone'), scene: (L) => (
    <At from={0}>{(f) => {
      const k = L(w('kills')), pan = L(w('and he panics'));
      return (
        <Valley mood="afternoon" wheat sheep={false}>
          <Cam from={[0.2, 1.7, 6.6]} to={[0.1, 1.6, 5.4]} look={[0.05, 1.05, 0]} />
          <Char position={[interpolate(f, [0, k], [-0.95, -0.45], {extrapolateRight: 'clamp'}), 0, 0.2]} {...CAIN} rotY={0.9} walk={f < k ? 1 : 0}
            expr={f >= pan ? 'shock' : 'angry'} gesture={f >= pan ? 'headHands' : f >= k - 6 ? 'fist' : 'none'} gestureT={f >= pan ? prog(f, pan, pan + 6) : prog(f, k - 6, k)} sweat={f >= pan} look={f >= pan ? -0.6 : 0} />
          <Char position={[0.55, 0, -0.3]} {...ABEL} rotY={-0.9} expr={f >= k ? 'shock' : 'smile'} fall={prog(f, k + 2, k + 14)} />
          <Sheep position={[1.8, 0, -1.2]} rotY={-0.4} />
          <Sheep position={[2.4, 0, -1.8]} rotY={0.6} />
        </Valley>
      );
    }}</At>
  )},

  // 4 "Anyone who finds me will kill me" — Cain runs through the field at sunset, looking back over his shoulder
  {cat: 'cain_dusk', s: w('anyone'), e: w('anyone', 2), scene: () => (
    <At from={0}>{(f) => (
      <Valley mood="sunset" sheep={false}>
        <Cam from={[-1.2, 1.4, 5.4]} to={[1.6, 1.4, 5.2]} look={[-1.3, 1.0, 0]} lookTo={[1.6, 1.0, 0]} />
        <Char position={[interpolate(f, [0, 52], [-1.6, 1.7]), 0, 0]} {...CAIN} rotY={Math.PI / 2} walk={2.2} expr="worried" sweat look={-1.15} gesture="none" />
      </Valley>
    )}</At>
  ), grade: {vignette: 0.55}},

  // 5 "Anyone? Who?" — Cain from behind, distant lights in the dark
  {cat: 'night', s: w('anyone', 2), e: w('then'), scene: (L) => (
    <Valley mood="night" sheep={false} fires={14}>
      <Cam from={[0, 1.6, 4.4]} to={[0, 1.6, 3.6]} look={[0, 1.3, 0]} />
      <At from={0}>{(f) => <Char position={[0, 0, 0]} {...CAIN} expr="worried" sweat look={Math.sin(f / 7) * 0.6} />}</At>
      <At from={L(w('who then'))}>{(f) => <QMark position={[1.3, 3.0, -3]} scale={0.8} appear={prog(f, 0, 7)} />}</At>
    </Valley>
  ), grade: {vignette: 0.65}},

  // 6 "Then he gets married. To who?"
  {cat: 'field', s: w('then'), e: w('then', 2), scene: (L) => (
    <Valley mood="day">
      <Cam from={[0, 1.5, 6.4]} to={[0, 1.5, 5.4]} look={[0, 1.15, 0]} />
      <At from={L(w('to who'))}>{(f) => <>
        <Char position={[-0.48, 0, 0]} {...CAIN} rotY={0.25} look={0.3} expr="smile" gesture="shrug" gestureT={prog(f, 0, 6)} />
        <Char position={[0.48, 0, 0]} {...WIFE} tag="???" rotY={-0.25} look={-0.3} expr="smile" bob={2} gesture="wave" />
      </>}</At>
      <At from={L(w('to who'))}>{(f) => <QMark position={[0.5, 2.75, 0]} scale={0.55} appear={prog(f, 0, 7)} />}</At>
    </Valley>
  )},

  // 7 "Then he builds a city. For who?"
  {cat: 'field', s: w('then', 2), e: w('but'), scene: (L) => (
    <At from={L(w('builds')) - 4}>{(f) => (
      <Valley mood="day" city={prog(f, 0, 26)} sheep={false}>
        <Cam from={[0, 2.6, 2.5]} to={[0, 2.2, 0.5]} look={[0, 0.8, -7]} />
        <At from={L(w('for who'))}>{(g) => <QMark position={[0, 3.6, -7]} scale={1.2} appear={prog(g, 0, 7)} />}</At>
      </Valley>
    )}</At>
  )},

  // 8 Narrator: "But it's not a plot hole... you just won't love it."
  {cat: 'study', s: w('but'), e: w('genesis', 2), scene: (L) => (
    <At from={L(w('you'))}>{(f) => (
      <>
        <Study expr={f >= 0 ? 'smirk' : 'neutral'} />
        <Cam from={[0, 2.0, 4.4]} to={[0, 1.9, 3.3]} look={[0, 1.5, -0.4]} />
      </>
    )}</At>
  )},

  // 9 GENESIS 5 — Adam & Eve in the valley as their sons and daughters appear around them
  {cat: 'field', s: w('genesis', 2), e: w('and he had nine'), scene: (L) => (
    <Valley mood="afternoon">
      <Cam from={[0, 1.6, 6.2]} to={[0, 2.4, 9.0]} look={[0, 1.15, -0.4]} />
      <Char position={[-0.48, 0, 0]} {...ADAM} rotY={0.2} expr="smile" gesture="open" />
      <Char position={[0.48, 0, 0]} {...EVE} rotY={-0.2} expr="smile" bob={1} gesture="wave" />
      <Kids n={10} startAt={L(w('it says')) - 2} every={4} radius={2.3} />
    </Valley>
  ), overlay: (L) => <Verse at={L(w('family')) - 4} refText="GENESIS 5:4" text="…and he had sons and daughters." top={90} />},

  // 10 930 years -> the story follows three boys (tree)
  {cat: 'data', s: w('and he had nine'), e: w('it never says'), scene: (L) => (
    <DataSpace>
      <Cam from={[0, 0.3, 8.0]} to={[0, 0.9, 9.4]} look={[0, 0.2, 0]} orbit={0.25} />
      <At from={0}>{(f) => <FamilyTree growth={0.35 + prog(f, 0, 70) * 0.65} highlight={f >= L(w('the story only')) ? 'three' : 'none'} hl={prog(f, L(w('the story only')), L(w('the story only')) + 12)} />}</At>
    </DataSpace>
  ), overlay: (L) => <Counter at={L(w('nine')) - 3} to={930} dur={40} label="YEARS ADAM LIVED" top={90} />},

  // 11 "It never says they were the only ones" — the three brothers, then the camera pulls back on many sisters & brothers
  {cat: 'field', s: w('it never says'), e: w('because'), scene: (L) => (
    <Valley mood="afternoon">
      <Cam from={[0, 1.5, 4.6]} to={[0, 3.2, 10.5]} look={[0, 1.1, 0]} lookTo={[0, 0.9, -1]} />
      <Char position={[-0.9, 0, 0.3]} {...CAIN} expr="smile" rotY={0.2} gesture="shrug" />
      <Char position={[0, 0, 0.4]} {...ABEL} expr="smile" bob={1} />
      <Char position={[0.9, 0, 0.3]} {...SETH} expr="smile" rotY={-0.2} bob={2} gesture="wave" />
      <Kids n={14} startAt={L(w('only ones')) - 8} every={2} radius={3.0} z={-1.2} seed={3} />
    </Valley>
  ), overlay: (L) => <Tag at={L(w('only ones')) + 2} text="+ SONS & DAUGHTERS" top={150} />},

  // 12 "fill the earth" — Adam & Eve stride out of the garden; Adam points to the land, Eve throws her arms up
  {cat: 'eden', s: w('because'), e: w('seth'), scene: (L) => (
    <At from={0}>{(f) => {
      const c = L(w('fill the earth'));
      const walking = f < c + 6;
      const z = interpolate(f, [0, c + 6], [-1.4, 0.8], {extrapolateRight: 'clamp'});
      return (
        <Eden serpent={false}>
          <Cam from={[0.4, 1.5, 6.2]} to={[-0.6, 1.9, 7.6]} look={[0, 1.4, -0.6]} />
          <Char position={[-0.5, 0, z]} {...ADAM} expr="smile" walk={walking ? 1 : 0} gesture={walking ? 'none' : 'point'} gestureT={prog(f, c + 6, c + 12)} rotY={walking ? 0 : -0.5} glow={0.3} />
          <Char position={[0.5, 0, z]} {...EVE} expr="smile" bob={1} walk={walking ? 1 : 0} jump={walking ? 0 : 0.5} gesture={walking ? 'none' : 'armsUp'} gestureT={prog(f, c + 6, c + 12)} glow={0.3} />
        </Eden>
      );
    }}</At>
  ), overlay: (L) => <Verse at={L(w('command')) - 2} refText="GENESIS 1:28" text="Be fruitful and multiply; fill the earth." top={90} />},

  // 13 Seth born when Adam was 130
  {cat: 'field', s: w('seth'), e: w("that's a hundred"), scene: () => (
    <Valley mood="day">
      <Cam from={[0, 1.5, 5.8]} to={[0.2, 1.5, 4.9]} look={[0, 1.15, 0]} />
      <Char position={[-0.48, 0, 0]} {...ADAM} hairColor="#e9e3da" expr="smile" baby rotY={0.2} gesture="hold" />
      <Char position={[0.48, 0, 0]} {...EVE} hairColor="#d9d3cc" expr="smile" rotY={-0.3} look={-0.4} bob={1} gesture="open" />
    </Valley>
  ), overlay: (L) => <Counter at={L(w('hundred', 2)) - 6} to={130} dur={20} label="ADAM'S AGE" top={90} />},

  // 14 130 years of kids, grandkids, great-grandkids
  {cat: 'data', s: w("that's a hundred"), e: w('so by the time'), scene: (L) => (
    <DataSpace>
      <Cam from={[0, 0, 7.5]} to={[0, 0, 6.2]} look={[0, 0, 0]} />
      <At from={0}>{(f) => <People count={crowd(L, f)} />}</At>
    </DataSpace>
  ), overlay: (L) => <Counter at={0} to={0} label="DESCENDANTS" top={80} value={(f) => crowd(L, f)} />},

  // 15 by the time Cain ran -> thousands -> that's who he was afraid of (one dolly-in)
  {cat: 'night', s: w('so by the time'), e: w('so who did cain'), scene: (L) => (
    <At from={0}>{(f) => (
      <Valley mood="night" sheep={false} fires={Math.round(interpolate(f, [0, 70], [60, 900], {extrapolateRight: 'clamp'}))}>
        <Cam from={[0, 3.4, 8]} to={[0.1, 1.55, 2.5]} look={[0, 0.8, -12]} lookTo={[0, 1.45, 0]} />
        <Char position={[interpolate(f, [0, 60], [-2.2, 0], {extrapolateRight: 'clamp'}), 0, 0]} {...CAIN} rotY={interpolate(f, [40, 70], [Math.PI / 2, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} expr={f >= L(w("that's who he")) ? 'shock' : 'worried'} sweat={f >= L(w("that's who he"))} />
      </Valley>
    )}</At>
  ), overlay: (L) => <Tag at={L(w('thousands')) - 2} text="THOUSANDS" top={150} bg="#ff8a3d" />, grade: {vignette: 0.55}},

  // 17 Narrator: So who did Cain marry? only one honest answer
  {cat: 'study', s: w('so who did cain'), e: w('his sister'), scene: () => (
    <>
      <Study expr="worried" look={-0.3} />
      <Cam from={[1.3, 2.0, 4.0]} to={[0.7, 1.9, 3.4]} look={[0, 1.5, -0.4]} />
    </>
  )},

  // 18 His sister. Or a niece.
  {cat: 'field', s: w('his sister'), e: w('now'), scene: (L) => (
    <At from={L(w('or a niece'))}>{(f) => (
      <Valley mood="day">
        <Cam from={[0, 1.5, 6.0]} to={[0, 1.5, 5.2]} look={[0, 1.15, 0]} />
        <Char position={[-0.48, 0, 0]} {...CAIN} rotY={0.25} look={0.3} expr={f >= 0 ? 'smirk' : 'smile'} gesture="shrug" gestureT={prog(f, 0, 6)} />
        <Char position={[0.48, 0, 0]} {...WIFE} tag={f >= 0 ? 'NIECE' : 'SISTER'} rotY={-0.25} look={-0.3} expr="smile" bob={2} gesture="wave" />
      </Valley>
    )}</At>
  )},

  // 19 Skeptic: That's incest. / And today, it is.
  {cat: 'stage', s: w('now'), e: w('but that law'), scene: (L) => (
    <At from={L(w('and today'))}>{(f) => (
      <Stage expr={f >= 0 ? 'smirk' : 'angry'} sign={["THAT'S INCEST!", 'CASE CLOSED']} signAt={L(w('incest')) - 3} sign2={['TODAY? YES.', 'LEVITICUS 18']} sign2At={L(w('and today'))} armR={-1.1} />
    )}</At>
  ), grade: {vignette: 0.85}},

  // 20 Leviticus came 2000 years later -> so why forbid it then?
  {cat: 'data', s: w('but that law'), e: w('because', 2), scene: (L) => (
    <DataSpace>
      <Cam from={[0, 0, 8]} to={[0, 0.1, 6.8]} look={[0, -0.6, 0]} orbit={-0.2} />
      <At from={L(w('two', 2)) - 4}>{(f) => <Timeline progress={prog(f, 0, 28)} />}</At>
    </DataSpace>
  ), overlay: (L) => (
    <>
      <Verse at={L(w('leviticus')) - 4} refText="LEVITICUS 18:6" text="None of you shall approach anyone who is near of kin to him." top={90} out={L(w('so why forbid'))} />
      <Counter at={L(w('two', 2)) - 2} to={2000} dur={22} label="YEARS AFTER CAIN" suffix="+" top={470} />
      <Tag at={L(w('so why forbid'))} text="SO WHY THEN?" top={150} bg="#ff6a5a" color="#2a0000" />
    </>
  )},

  // 22 dozens of new genetic mistakes -> close relatives share the same ones
  {cat: 'data', s: w('because', 2), e: w('but the first family'), scene: (L) => (
    <DataSpace>
      <Cam from={[0, 0, 6.6]} to={[0, 0.2, 8.4]} look={[0, 0, 0]} orbit={0.3} />
      <At from={0}>{(f) => {
        const c = L(w('close')), d = L(w('dozens'));
        const split = prog(f, c, c + 14);
        return (<>
          <Helix x={-1.1 * split} dots={Math.max(0, Math.min(14, Math.round((f - d) / 3)))} />
          {split > 0 && <group scale={split}><Helix x={1.1} dots={14} spin={0.6} /></group>}
        </>);
      }}</At>
    </DataSpace>
  ), overlay: (L) => (
    <>
      <Counter at={L(w('dozens')) - 2} to={60} dur={30} prefix="~" label="NEW MUTATIONS IN EACH OF US" top={80} />
      <Tag at={L(w('same')) - 2} text="SAME ERRORS" top={250} bg="#ff6a5a" color="#2a0000" />
    </>
  )},

  // 24 the first family came straight from God's hands
  {cat: 'eden', s: w('but the first family'), e: w('they had almost'), scene: (L) => (
    <Eden serpent={false} rays={1.8}>
      <Cam from={[0, 1.9, 7.6]} to={[0, 1.8, 6.4]} look={[0, 1.6, -1]} />
      <Char position={[-0.5, 0, 0.6]} {...ADAM} expr="smile" glow={1} gesture="armsUp" />
      <Char position={[0.5, 0, 0.6]} {...EVE} expr="smile" glow={1} bob={1} gesture="open" jump={0.3} />
    </Eden>
  ),},

  // 25 almost nothing to pass down -> over time the mistakes piled up -> God drew the line
  {cat: 'data', s: w('they had almost'), e: w('so where did'), scene: (L) => (
    <At from={0}>{(f) => {
      const o = L(w('over'));
      return (
        <DataSpace>
          <Cam from={[0, 0, 6.2]} to={[0, 0, 7.6]} look={[0, 0, 0]} orbit={-0.3} />
          <Helix clean={f < o + 6} dots={f < o ? 0 : Math.min(55, Math.round((f - o) / 1.2))} />
          <At from={L(w('line'))}>{(g) => (g >= 0 ? (
            <group position={[0, 0, 0.8]} scale={[prog(g, 0, 6), 1, 1]}>
              <mesh><boxGeometry args={[6, 0.08, 0.08]} /><meshBasicMaterial color={P.cyan} toneMapped={false} /></mesh>
              <Glow size={2 + prog(g, 0, 8) * 1.5} color={P.cyan} opacity={0.7} />
            </group>
          ) : null)}</At>
        </DataSpace>
      );
    }}</At>
  ), overlay: (L) => (
    <>
      <Tag at={L(w('nothing')) - 2} text="CLEAN CODE" top={140} />
      <Tag at={L(w('line')) + 2} text="LEVITICUS 18" top={230} bg="#3fe0d0" color="#04201e" />
    </>
  )},

  // 27 So where did everyone else come from? ... one family ... the whole family fell (one shot)
  {cat: 'data', s: w('so where did'), e: w('so how do you'), scene: (L) => (
    <At from={0}>{(f) => (
      <DataSpace>
        <Cam from={[0, 0.4, 10]} to={[0, 0.3, 8.2]} look={[0, 0.3, 0]} orbit={0.25} />
        <FamilyTree growth={1} you={f >= L(w('you', 2)) ? 1 : 0} fall={prog(f, L(w('fell')), L(w('fell')) + 40)} />
      </DataSpace>
    )}</At>
  ), overlay: (L) => <Tag at={L(w('one', 2))} text="ONE FAMILY" top={120} />},

  // 29 Narrator: So how do you rescue a family? From the inside.
  {cat: 'study', s: w('so how do you'), e: w('eve', 2), scene: (L) => (
    <At from={L(w('from', 3))}>{(f) => (
      <>
        <Study expr={f >= 0 ? 'smile' : 'neutral'} />
        <Cam from={[0, 2.0, 4.2]} to={[0, 1.9, 3.2]} look={[0, 1.5, -0.4]} />
      </>
    )}</At>
  )},

  // 30 Eve had lost both sons
  {cat: 'dusk', s: w('eve', 2), e: w('then', 4), scene: () => (
    <DuskGraves>
      <Cam from={[-0.6, 1.6, 5.0]} to={[-0.2, 1.5, 4.3]} look={[0.15, 1.05, -0.2]} />
      <Char position={[0, 0, 0.4]} {...EVE} expr="sad" rotY={0.12} look={0.15} headTilt={0.12} gesture="hold" />
    </DuskGraves>
  ), grade: {vignette: 0.6}},

  // 31 Then she held Seth: "God has given me another seed."
  {cat: 'field', s: w('then', 4), e: w('seed', 2), scene: () => (
    <Valley mood="dawn">
      <Cam from={[0, 1.3, 4.3]} to={[0, 1.3, 3.6]} look={[0, 1.45, 0]} />
      <Char position={[0, 0, 0]} {...EVE} expr="smile" baby gesture="hold" glow={0.5} />
    </Valley>
  ), overlay: (L) => <Verse at={L(w('god has given')) - 3} refText="GENESIS 4:25" text="God has appointed another seed for me." top={70} />},

  // 32 Seed? the word from the garden — the seed would crush the serpent
  {cat: 'eden', s: w('seed', 2), e: w('and luke'), scene: (L) => (
    <Eden>
      <At from={0}>{(f) => <>
        <Cam from={[2.4, 3.6, 3.4]} to={[1.9, 3.7, 2.6]} look={[0.9, 3.4, -1.5]} />
        <Glow position={[0.9, 6.8 - prog(f, 0, 40) * 2.6, -1.0]} size={1.4 + Math.sin(f / 5) * 0.1} color="#fff6c0" opacity={0.95} />
      </>}</At>
      <At from={L(w('crush'))}>{(f) => <group />}</At>
    </Eden>
  ), overlay: (L) => (
    <>
      <Verse at={L(w('word')) - 2} refText="GENESIS 3:15" text="Her Seed… shall bruise your head." top={100} />
    </>
  )},

  // 33 Luke traces Jesus back through Seth to Adam
  {cat: 'data', s: w('and luke'), e: w('cain was afraid someone'), scene: (L) => (
    <DataSpace>
      <Cam from={[0, 0.2, 9]} to={[0, 0.8, 8]} look={[0, 0.3, 0]} />
      <At from={L(w('traces'))}>{(f) => <FamilyTree growth={1} lineage={prog(f, 0, 75)} />}</At>
    </DataSpace>
  ), overlay: (L) => <Tag at={L(w('luke'))} text="LUKE 3:38" top={110} bg="#ffffff" />},

  // 34 Cain was afraid someone would come looking for him
  {cat: 'night', s: w('cain was afraid someone'), e: w('then', 5), scene: () => (
    <Valley mood="night" sheep={false} fires={200}>
      <Cam from={[0, 1.55, 3.0]} to={[0.3, 1.55, 2.4]} look={[0, 1.45, 0]} />
      <At from={0}>{(f) => <Char position={[0, 0, 0]} {...CAIN} expr="worried" look={Math.sin(f / 9) * 0.8} sweat gesture="hold" />}</At>
    </Valley>
  ), grade: {vignette: 0.6}},

  // 35 Then someone was born into that family... and came looking for you. Not to kill you. To save you.
  {cat: 'village', s: w('then', 5), e: VOICE_SEC, scene: (L) => (
    <At from={0}>{(f) => (
      <Village>
        <Cam from={[0, 1.8, 6.2]} to={[0, 1.55, 2.2]} look={[0, 1.4, -2]} lookTo={[0, 1.45, 0]} />
        <Char position={[0, 0, interpolate(f, [0, 70], [-3, 0], {extrapolateRight: 'clamp'})]} {...JESUS} expr="smile" blink={false} walk={f < 70 ? 1 : 0} gesture="open" gestureT={prog(f, L(w('save')) - 6, L(w('save')) + 4)} glow={f >= L(w('save')) ? 1.3 : 0.6} />
      </Village>
    )}</At>
  )},
];

export const Main: React.FC = () => (
  <AbsoluteFill style={{background: '#000'}}>
    {SHOTS.map((sh, i) => {
      const from = Math.round(sh.s * FPS);
      const to = Math.round(sh.e * FPS);
      const L = (t: number) => Math.round(t * FPS) - from;
      return (
        <Sequence key={i} from={from} durationInFrames={Math.max(1, to - from)} name={`shot ${i + 1}`}>
          <AbsoluteFill><Canvas><ShotDur.Provider value={Math.max(1, to - from)}>{sh.scene(L)}</ShotDur.Provider></Canvas></AbsoluteFill>
          {sh.overlay?.(L)}
          <Grade {...sh.grade} />
        </Sequence>
      );
    })}
    <Audio src={staticFile('voice.mp3')} />
    <SFX />
  </AbsoluteFill>
);
