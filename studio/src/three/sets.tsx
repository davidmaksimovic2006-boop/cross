import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useCurrentFrame, useVideoConfig, interpolate} from 'remotion';
import {
  Cam, P, Char, Terrain, Tree, Pine, Mountains, River, Sheep, Rocks, QMark, Sky, Stars, Motes, DayLights, Glow, TextPlane, rng, prog,
} from './kit';

const sec = (s: number, fps = 30) => Math.round(s * fps);
const pop = (frame: number, at: number, len = 8) => {
  const p = interpolate(frame, [at, at + len * 0.6, at + len], [0, 1.15, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return p;
};

// =============== VALLEY (the world outside Eden) ===============
export type Mood = 'day' | 'dawn' | 'dusk' | 'blood' | 'night' | 'afternoon' | 'sunset';
const moods: Record<Mood, {top: string; bottom: string; fog: string; grass: string; light: string; li: number; hemi: [string, string]}> = {
  day: {top: '#2a78e0', bottom: '#f6c27a', fog: '#e8b878', grass: '#4a9a1e', light: '#fff0d4', li: 1.2, hemi: ['#cfe6ff', '#5a4a2a']},
  dawn: {top: '#6f7fe8', bottom: '#ffae70', fog: '#f5b07a', grass: '#5aa02a', light: '#ffd2a0', li: 1.3, hemi: ['#e0ccff', '#5a3a2a']},
  dusk: {top: '#4b2c6e', bottom: '#ff8f55', fog: '#d9785a', grass: '#6f8a3a', light: '#ff9a5c', li: 2.0, hemi: ['#b48ad6', '#4a2a2a']},
  blood: {top: '#3a1030', bottom: '#ff5a2e', fog: '#c2452e', grass: '#8a6a2a', light: '#ff7a40', li: 2.2, hemi: ['#ff9a7a', '#3a1a1a']},
  afternoon: {top: '#2278e8', bottom: '#8ec6f6', fog: '#9ccaf0', grass: '#489c20', light: '#fff1d0', li: 1.4, hemi: ['#cfe6ff', '#4a5a1a']},
  sunset: {top: '#4a4ad8', bottom: '#ff7a30', fog: '#ff9050', grass: '#5e9a22', light: '#ffb070', li: 1.8, hemi: ['#ffc8a0', '#4a3a1a']},
  night: {top: '#010338', bottom: '#061ec8', fog: '#06147a', grass: '#04207a', light: '#8fb0ff', li: 0.9, hemi: ['#4a6aff', '#0a1030']},
};

export const Valley: React.FC<{mood?: Mood; children?: React.ReactNode; river?: boolean; sheep?: boolean; wheat?: boolean; trees?: boolean; city?: number; fires?: number; mountains?: boolean}> = ({
  mood = 'day', children, river = true, sheep = true, wheat = false, trees = true, city = 0, fires = 0, mountains = true,
}) => {
  const m = moods[mood];
  return (
    <>
      <Sky top={m.top} bottom={m.bottom} />
      <fog attach="fog" args={[m.fog, 22, 95]} />
      <hemisphereLight args={[m.hemi[0], m.hemi[1], mood === 'night' ? 0.55 : 0.6]} />
      {mood === 'night' && <pointLight position={[1.8, 2.2, 3]} intensity={6} color={P.ember} distance={9} />}
      {mood === 'night' && <mesh position={[-14, 22, -60]}><circleGeometry args={[2.2, 32]} /><meshBasicMaterial color="#fff6dc" toneMapped={false} fog={false} /></mesh>}
      {mood === 'night' && <Stars n={400} radius={120} size={0.35} />}
      <directionalLight position={[6, 10, 6]} intensity={m.li} color={m.light} />
      <ambientLight intensity={mood === 'night' ? 0.15 : 0.25} />
      <Terrain color={m.grass} />
      {mountains && <Mountains color={mood === 'night' ? '#1a2a6a' : mood === 'blood' || mood === 'dusk' || mood === 'sunset' ? '#7a3a6a' : '#5a6ac8'} snow={mood !== 'night'} />}
      {river && <River color={mood === 'night' ? '#2a4a8a' : P.river} />}
      {trees && (
        <>
          <Tree position={[-4.5, 0, -4]} color={mood === 'night' ? '#1d3a2a' : '#4f8a2e'} />
          <Tree position={[5.5, 0, -10]} scale={1.3} color={mood === 'night' ? '#1d3a2a' : '#5a9634'} sway={2} />
          <Pine position={[-9, 0, -14]} scale={1.6} />
          <Pine position={[10, 0, -18]} scale={1.8} />
          <Tree position={[-12, 0, -24]} scale={1.6} sway={4} />
        </>
      )}
      {sheep && (
        <>
          <Sheep position={[3.2, 0, -2.5]} />
          <Sheep position={[4.0, 0, -3.3]} rotY={1.2} />
          <Sheep position={[2.6, 0, -3.8]} rotY={-0.6} />
        </>
      )}
      <Rocks position={[-2.6, 0, 1.2]} seed={4} />
      {wheat && <Wheat mood={mood} />}
      {city > 0 && <City rise={city} night={mood === 'night'} />}
      {fires > 0 && <Fires count={fires} />}
      <Motes area={[12, 5, 6]} z={-5} n={90} size={0.035} color={mood === 'night' ? '#ffd08a' : mood === 'blood' ? '#ffb070' : '#fff4c8'} seed={9} />
      {children}
    </>
  );
};

export const Wheat: React.FC<{mood: Mood}> = ({mood}) => {
  const frame = useCurrentFrame();
  const ref = React.useRef<THREE.InstancedMesh>(null);
  const n = 420;
  const r = rng(21);
  const pts = useMemo(() => Array.from({length: n}, () => [r() * 9 - 4.5, r() * 3.5 - 4.6, 0.5 + r() * 0.35]), []);
  React.useLayoutEffect(() => {
    const d = new THREE.Object3D();
    pts.forEach(([x, z, h], i) => {
      d.position.set(x, h / 2, z);
      d.rotation.set(Math.sin(frame / 15 + x) * 0.08, 0, Math.cos(frame / 17 + z) * 0.08);
      d.scale.set(1, h, 1);
      d.updateMatrix();
      ref.current!.setMatrixAt(i, d.matrix);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined as any, undefined as any, n]}>
      <coneGeometry args={[0.05, 1, 4]} />
      <meshStandardMaterial color={mood === 'blood' ? '#e0a040' : '#e8b84a'} flatShading />
    </instancedMesh>
  );
};

export const City: React.FC<{rise: number; night?: boolean}> = ({rise, night}) => {
  const r = rng(77);
  const blocks = useMemo(() => Array.from({length: 26}, (_, i) => {
    const a = (i / 26) * Math.PI * 2 + r() * 0.2, rad = 0.6 + r() * 1.6;
    return [Math.cos(a) * rad, Math.sin(a) * rad, 0.35 + r() * 0.7, 0.35 + r() * 0.3];
  }), []);
  return (
    <group position={[0, 0, -7]}>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[3, 32]} /><meshStandardMaterial color="#c9a46a" /></mesh>
      {blocks.map(([x, z, h, w], i) => {
        const p = Math.min(1, Math.max(0, rise * 1.6 - i / 26 * 0.6));
        return (
          <group key={i} position={[x, (h * p) / 2, z]} scale={[1, Math.max(0.001, p), 1]}>
            <mesh><boxGeometry args={[w, h, w]} /><meshStandardMaterial color={i % 3 ? '#d8b483' : '#c49a64'} flatShading /></mesh>
            {night && p > 0.9 && <Glow position={[0, h * 0.2, w / 2 + 0.05]} size={0.5} color={P.ember} opacity={0.9} />}
          </group>
        );
      })}
      <mesh position={[0, 0.25 * Math.min(1, rise * 1.3), 0]} scale={[1, Math.max(0.001, Math.min(1, rise * 1.3)), 1]}>
        <torusGeometry args={[2.7, 0.15, 4, 40]} />
        <meshStandardMaterial color="#b58a55" flatShading />
      </mesh>
    </group>
  );
};

export const Fires: React.FC<{count: number}> = ({count}) => {
  const frame = useCurrentFrame();
  const r = rng(99);
  const pts = useMemo(() => Array.from({length: 900}, () => [r() * 70 - 35, -(r() * 60 + 4)]), []);
  return (
    <group>
      {pts.slice(0, count).map(([x, z], i) => (
        <group key={i} position={[x, 0.3, z]}>
          <Glow size={0.9 + Math.sin(frame / 4 + i) * 0.08} color={i % 4 ? P.ember : P.amber} opacity={0.9} />
          {i % 6 === 0 && <mesh position={[0.5, 0.25, 0]}><coneGeometry args={[0.35, 0.6, 4]} /><meshStandardMaterial color="#6a5a4a" flatShading /></mesh>}
        </group>
      ))}
    </group>
  );
};

// =============== STAGE (skeptic) ===============
export const Stage: React.FC<{expr?: 'smirk' | 'angry' | 'shock' | 'neutral' | 'worried'; sign?: string[]; signAt?: number; sign2?: string[]; sign2At?: number; armR?: number; cam?: 'mid' | 'close' | 'wide'}> = ({
  expr = 'smirk', sign, signAt = 10, sign2, sign2At = 999, armR = -0.2, cam = 'mid',
}) => {
  const frame = useCurrentFrame();
  const drop = (at: number) => {
    const p = interpolate(frame, [at, at + 7, at + 11, at + 14], [4, -0.12, 0.05, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
    return p;
  };
  const showing = frame >= sign2At && sign2 ? sign2 : sign;
  const at = frame >= sign2At && sign2 ? sign2At : signAt;
  const cams = {
    mid: {from: [0, 2.2, 9.8], to: [0, 2.15, 8.8], look: [0, 2.0, 0]},
    close: {from: [0.3, 2.0, 4.6], to: [0.1, 2.0, 3.9], look: [0, 2.0, 0]},
    wide: {from: [0, 2.6, 8.8], to: [0, 2.4, 7.6], look: [0, 1.9, 0]},
  }[cam];
  return (
    <>
      <Cam from={cams.from} to={cams.to} look={cams.look} fov={40} />
      <color attach="background" args={['#0c0103']} />
      <Glow position={[0, 3, -8]} size={14} color="#b0101e" opacity={0.18} />
      <ambientLight intensity={0.06} />
      <spotLight position={[0, 7, 3]} angle={0.2} penumbra={0.4} intensity={22} distance={20} color="#ffe0c8" target-position={[0, 0, 0]} />
      <pointLight position={[2, 2.5, 3]} intensity={2.5} color={P.teal} distance={8} />
      {/* light cone */}
      <mesh position={[0, 4, 0.2]}><coneGeometry args={[1.9, 7.5, 32, 1, true]} /><meshBasicMaterial color="#ff9a7a" transparent opacity={0.03} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}><circleGeometry args={[1.3, 40]} /><meshBasicMaterial color="#6a0410" /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}><planeGeometry args={[40, 40]} /><meshStandardMaterial color="#1a0206" /></mesh>
      <Char fillK={0.3} position={[0, 0.25, -0.35]} skin="#c08a5e" robe="#3d3550" hair="short" hairColor="#7a4a2a" glasses expr={expr} tag="SKEPTIC" tagColor="#ffb3a6" armR={armR} gesture={frame > signAt ? 'point' : 'none'} gestureT={Math.min(1, Math.max(0, (frame - signAt) / 8))} />
      {/* podium: round pedestal with teal neon ring (our design) */}
      <group position={[0, 0, 0.35]}>
        <mesh position={[0, 0.55, 0]}><cylinderGeometry args={[0.62, 0.7, 1.1, 32]} /><meshStandardMaterial color="#3a0a14" roughness={0.6} /></mesh>
        <mesh position={[0, 1.1, 0]}><cylinderGeometry args={[0.66, 0.66, 0.06, 32]} /><meshStandardMaterial color="#3a3048" /></mesh>
        <mesh position={[0, 0.06, 0]}><torusGeometry args={[0.71, 0.03, 8, 48]} /><meshBasicMaterial color={P.teal} toneMapped={false} /></mesh>
        <mesh position={[0, 0.88, 0.69]}><boxGeometry args={[0.9, 0.03, 0.02]} /><meshBasicMaterial color={P.teal} toneMapped={false} /></mesh>
        <TextPlane lines={[{text: 'SKEPTIC', color: '#ff8a7a', size: 70}]} w={0.8} h={0.2} position={[0, 0.7, 0.71]} glow />
      </group>
      {showing && (
        <group scale={1.0} position={[0.12, 2.95 + drop(at), 0.1]} rotation={[0, 0, Math.sin((frame - at) / 7) * 0.03 * Math.max(0, 1 - (frame - at) / 30)]}>
          {[-0.8, 0.8].map((x) => (
            <mesh key={x} position={[x, 1.2, 0]}><cylinderGeometry args={[0.008, 0.008, 2.4, 4]} /><meshBasicMaterial color="#666" /></mesh>
          ))}
          <mesh position={[0, 0, -0.04]}><boxGeometry args={[2.05, 0.95, 0.06]} /><meshBasicMaterial color="#ffd27a" /></mesh>
          <TextPlane
            lines={showing.map((s, i) => ({text: s, font: i === 0 ? '900 {s} Rubik' : '800 {s} Rubik', color: i === 0 ? '#2a0610' : '#7a0a1e', size: i === 0 ? 120 : 56}))}
            w={2} h={0.9} px={300} bg={{color: '#ffd27a', radius: 30, border: '#3fe0d0'}} glow
          />
          <Glow position={[0, 0, -0.2]} size={3.2} color={P.ember} opacity={0.25} />
        </group>
      )}
    </>
  );
};

// =============== ATTIC STUDY (narrator) ===============
export const Study: React.FC<{expr?: 'smirk' | 'neutral' | 'worried' | 'smile' | 'shock'; look?: number}> = ({expr = 'neutral', look = 0}) => {
  const frame = useCurrentFrame();
  const flick = 1 + Math.sin(frame * 0.9) * 0.06 + Math.sin(frame * 2.3) * 0.04;
  return (
    <>
      <color attach="background" args={['#120c18']} />
      <ambientLight intensity={0.25} color="#8a7aa8" />
      <pointLight position={[0.9, 1.6, 0.9]} intensity={11 * flick} color="#ffa040" distance={8} />
      <pointLight position={[-0.6, 2.2, 2.4]} intensity={5} color="#ffd2a0" distance={7} />
      <pointLight position={[-1.5, 2.6, -1]} intensity={2.5} color={P.teal} distance={6} />
      {/* back wall planks */}
      {Array.from({length: 9}, (_, i) => (
        <mesh key={i} position={[-4 + i, 2, -1.6]}><boxGeometry args={[0.96, 5, 0.1]} /><meshStandardMaterial color={i % 2 ? '#7a3418' : '#8a3e1c'} /></mesh>
      ))}
      {/* round window with starry sky + moon (our design) */}
      <group position={[-1.1, 2.75, -1.5]}>
        <mesh><circleGeometry args={[0.85, 40]} /><meshBasicMaterial color="#13204a" /></mesh>
        <mesh position={[0, 0, 0.03]}><torusGeometry args={[0.85, 0.08, 8, 40]} /><meshStandardMaterial color="#2c1c14" /></mesh>
        <mesh position={[0, 0, 0.03]}><boxGeometry args={[1.7, 0.05, 0.04]} /><meshStandardMaterial color="#2c1c14" /></mesh>
        <mesh position={[0, 0, 0.03]}><boxGeometry args={[0.05, 1.7, 0.04]} /><meshStandardMaterial color="#2c1c14" /></mesh>
        <mesh position={[0.35, 0.3, 0.01]}><circleGeometry args={[0.16, 24]} /><meshBasicMaterial color="#fff6d8" toneMapped={false} /></mesh>
        <Glow position={[0.35, 0.3, 0.05]} size={1} color="#fff2c0" opacity={0.5} />
        {[[-0.4, 0.4], [-0.2, -0.3], [0.5, -0.4], [-0.55, -0.05], [0.1, 0.6]].map(([x, y], i) => (
          <mesh key={i} position={[x, y, 0.01]}><circleGeometry args={[0.02, 6]} /><meshBasicMaterial color="#ffffff" /></mesh>
        ))}
      </group>
      {/* shelf with books */}
      <group position={[1.6, 2.9, -1.4]}>
        <mesh><boxGeometry args={[1.6, 0.06, 0.4]} /><meshStandardMaterial color="#2c1c14" /></mesh>
        {['#b5452f', '#2f6f8a', '#d9a441', '#3f8a5a', '#7a3f8a', '#c2703a'].map((c, i) => (
          <mesh key={i} position={[-0.65 + i * 0.24, 0.27, 0]}><boxGeometry args={[0.2, 0.5 + (i % 3) * 0.06, 0.32]} /><meshStandardMaterial color={c} /></mesh>
        ))}
      </group>
      <Char position={[0, 0.05, -0.55]} skin={P.skinB} robe="#d9a441" hair="short" glasses expr={expr} look={look + Math.sin(frame / 20) * 0.15} armL={0.9} armR={-0.9} bob={2} gesture={expr === 'smirk' || expr === 'smile' ? 'point' : 'open'} gestureT={0.55 + Math.sin(frame / 11) * 0.25} />
      {/* desk */}
      <group position={[0, 0, 0.35]}>
        <mesh position={[0, 1.0, 0]}><boxGeometry args={[2.6, 0.12, 1.2]} /><meshStandardMaterial color="#6a3f26" /></mesh>
        <mesh position={[0, 0.5, 0.45]}><boxGeometry args={[2.5, 0.9, 0.08]} /><meshStandardMaterial color="#5a3420" /></mesh>
        {/* open glowing book */}
        <group position={[0, 1.08, 0.05]} rotation={[-0.15, 0, 0]}>
          <mesh position={[-0.22, 0.02, 0]} rotation={[0, 0, 0.12]}><boxGeometry args={[0.42, 0.02, 0.56]} /><meshStandardMaterial color="#fbf0d8" emissive="#ffd08a" emissiveIntensity={0.35} /></mesh>
          <mesh position={[0.22, 0.02, 0]} rotation={[0, 0, -0.12]}><boxGeometry args={[0.42, 0.02, 0.56]} /><meshStandardMaterial color="#fbf0d8" emissive="#ffd08a" emissiveIntensity={0.35} /></mesh>
          <mesh position={[0, -0.01, 0]}><boxGeometry args={[0.92, 0.03, 0.6]} /><meshStandardMaterial color="#7a1f1f" /></mesh>
          <Glow position={[0, 0.2, 0]} size={1.4} color="#ffcf8a" opacity={0.45} />
        </group>
        {/* candle */}
        <group position={[0.95, 1.06, -0.15]}>
          <mesh position={[0, 0.15, 0]}><cylinderGeometry args={[0.07, 0.07, 0.3, 12]} /><meshStandardMaterial color="#f4ead2" /></mesh>
          <mesh position={[0, 0.36, 0]} scale={[1, flick, 1]}><coneGeometry args={[0.04, 0.12, 8]} /><meshBasicMaterial color="#ffd27a" toneMapped={false} /></mesh>
          <Glow position={[0, 0.38, 0]} size={1.1 * flick} color="#ffa040" opacity={0.85} />
        </group>
      </group>
      <Motes area={[5, 3.5, 2]} z={0.2} color="#ffcf8a" n={30} size={0.012} />
    </>
  );
};

// =============== DATA SPACE ===============
export const DataSpace: React.FC<{children?: React.ReactNode; tint?: string}> = ({children, tint = '#16020a'}) => (
  <>
    <color attach="background" args={[tint]} />
    <Stars n={420} radius={50} size={0.14} />
    <Glow position={[-6, 5, -20]} size={26} color="#a01a3a" opacity={0.14} />
    <Glow position={[7, -4, -22]} size={24} color="#5a1a8a" opacity={0.12} />
    <Motes area={[10, 8, 6]} z={-3} color={P.cyan} n={50} size={0.02} />
    <ambientLight intensity={0.6} />
    {children}
  </>
);

type Branch = {a: THREE.Vector3; b: THREE.Vector3; depth: number; label?: string; id: number; parent: number};
const buildTree = () => {
  const out: Branch[] = [];
  const r = rng(5);
  let id = 0;
  const grow = (a: THREE.Vector3, dir: THREE.Vector3, len: number, depth: number, parent: number, label?: string) => {
    const b = a.clone().add(dir.clone().multiplyScalar(len));
    const me = id++;
    out.push({a, b, depth, label, id: me, parent});
    if (depth >= 5) return;
    const kids = depth === 0 ? 0 : depth === 1 ? 3 : 2 + (r() > 0.6 ? 1 : 0);
    if (depth === 0) {
      const labels = ['CAIN', 'ABEL', 'SETH'];
      [-0.75, 0.0, 0.75].forEach((ang, i) => {
        const d = new THREE.Vector3(Math.sin(ang), Math.cos(ang), 0).normalize();
        grow(b, d, len * 0.75, 1, me, labels[i]);
      });
      // other sons & daughters (unlabeled)
      [-1.2, -0.38, 0.38, 1.2].forEach((ang) => {
        const d = new THREE.Vector3(Math.sin(ang), Math.cos(ang), (r() - 0.5) * 0.4).normalize();
        grow(b, d, len * 0.6, 1, me, '·');
      });
      return;
    }
    for (let k = 0; k < kids; k++) {
      const ang = (k - (kids - 1) / 2) * 0.55 + (r() - 0.5) * 0.3;
      const d = dir.clone().applyAxisAngle(new THREE.Vector3(0, 0, 1), ang).add(new THREE.Vector3(0, 0, (r() - 0.5) * 0.4)).normalize();
      grow(b, d, len * (0.68 + r() * 0.1), depth + 1, me);
    }
  };
  grow(new THREE.Vector3(0, -2.2, 0), new THREE.Vector3(0, 1, 0), 1.6, 0, -1);
  return out;
};

/** Glowing family tree. growth 0..1; mode: show which part is lit. */
export const FamilyTree: React.FC<{growth?: number; highlight?: 'three' | 'all' | 'none'; hl?: number; fall?: number; you?: number; lineage?: number; rootLabel?: boolean}> = ({
  growth = 1, highlight = 'none', hl = 1, fall = 0, you = 0, lineage = 0, rootLabel = true,
}) => {
  const tree = useMemo(buildTree, []);
  const frame = useCurrentFrame();
  // lineage path: root -> SETH -> deepest chain
  const path = useMemo(() => {
    const seth = tree.find((b) => b.label === 'SETH')!;
    const ids = new Set<number>([0, seth.id]);
    let cur = seth;
    for (;;) {
      const kids = tree.filter((b) => b.parent === cur.id);
      if (!kids.length) break;
      cur = kids[Math.floor(kids.length / 2)];
      ids.add(cur.id);
    }
    return {ids, tip: cur};
  }, [tree]);
  const youLeaf = tree.filter((b) => b.depth === 5).sort((p, q) => Math.abs(p.b.x - 0.7) + Math.abs(p.b.y - 2.2) - (Math.abs(q.b.x - 0.7) + Math.abs(q.b.y - 2.2)))[0];
  const base = new THREE.Color('#dc760c'), redC = new THREE.Color('#ff3b3b'), cyanC = new THREE.Color(P.cyan);
  return (
    <group position={[0, 0.7, 0]}>
      {tree.map((br) => {
        const appear = Math.min(1, Math.max(0, growth * 6 - br.depth));
        if (appear <= 0) return null;
        const mid = br.a.clone().lerp(br.b, 0.5 * appear);
        const end = br.a.clone().lerp(br.b, appear);
        const len = br.a.distanceTo(end);
        const dir = end.clone().sub(br.a).normalize();
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        let col = base.clone();
        const isThree = br.depth === 1 && ['CAIN', 'ABEL', 'SETH'].includes(br.label || '');
        if (highlight === 'three' && br.depth >= 1 && !isThree) col.multiplyScalar(1 - 0.75 * hl);
        if (highlight === 'all' && br.label === '·') col.lerp(cyanC, hl);
        if (fall > 0) col.lerp(redC, Math.min(1, fall * 1.5 - br.depth * 0.15 + 0.1)).multiplyScalar(1 - fall * 0.35);
        if (lineage > 0) col = path.ids.has(br.id) && br.depth <= lineage * 6 ? col.lerp(new THREE.Color('#ffffff'), Math.min(1, lineage * 8)) : col.multiplyScalar(1 - 0.65 * Math.min(1, lineage * 5));
        const w = Math.max(0.025, 0.16 - br.depth * 0.026);
        return (
          <group key={br.id}>
            <mesh position={mid} quaternion={q}>
              <cylinderGeometry args={[w * 0.8, w, len, 6]} />
              <meshBasicMaterial color={col} toneMapped={false} />
            </mesh>
            {br.label && br.label !== '·' && appear > 0.9 && (
              <TextPlane lines={[{text: br.label, color: '#1a1030', size: 64}]} w={0.8} h={0.26} position={[br.b.x, br.b.y + 0.05, 0.2]} bg={{color: highlight === 'three' || lineage > 0 && br.label === 'SETH' ? P.amber : '#cfd6ff', radius: 40}} />
            )}
          </group>
        );
      })}
      <Glow position={[0, -2.3, 0]} size={4} color={fall > 0.5 ? '#ff4a3a' : P.amber} opacity={0.6} />
      {rootLabel && <TextPlane lines={[{text: 'ADAM & EVE', color: '#1a1030', size: 64}]} w={1.3} h={0.3} position={[0, -2.75, 0.3]} bg={{color: P.amber, radius: 40, border: '#fff3e2'}} />}
      {you > 0 && youLeaf && (
        <group position={[youLeaf.b.x, youLeaf.b.y, 0.3]} scale={pop(frame, 0, 8) * you}>
          <Glow size={1.6} color={P.cyan} opacity={0.9} />
          <TextPlane lines={[{text: 'YOU', color: '#06202a', size: 80}]} w={0.7} h={0.3} position={[0, 0.38, 0.05]} bg={{color: P.cyan, radius: 40}} />
        </group>
      )}
      {lineage > 0.95 && (
        <group position={[path.tip.b.x, path.tip.b.y + 0.1, 0.3]}>
          <Glow size={2.4} color="#ffffff" opacity={0.9} />
          <TextPlane lines={[{text: 'JESUS', color: '#2a1000', size: 80}]} w={1} h={0.34} position={[0, 0.5, 0.05]} bg={{color: '#ffffff', radius: 40, border: P.amber}} />
        </group>
      )}
    </group>
  );
};

/** Grid of little people icons that multiplies. */
export const People: React.FC<{count: number; color?: string}> = ({count, color = P.amber}) => {
  const ref = React.useRef<THREE.InstancedMesh>(null);
  const headRef = React.useRef<THREE.InstancedMesh>(null);
  const max = 1200;
  React.useLayoutEffect(() => {
    const d = new THREE.Object3D();
    // spiral layout from center
    for (let i = 0; i < max; i++) {
      const a = i * 2.39996, r = Math.sqrt(i) * 0.24;
      const vis = i < count ? 1 : 0.0001;
      const s = vis * Math.max(0.85, 4.2 * Math.pow(Math.max(count, 2) / 2, -0.33));
      const spread = Math.max(0.72, 2.6 * Math.pow(Math.max(count, 2) / 2, -0.25));
      d.position.set(Math.cos(a) * r * spread, Math.sin(a) * r * spread, 0);
      d.scale.set(s, s, s);
      d.updateMatrix();
      ref.current!.setMatrixAt(i, d.matrix);
      d.position.y += 0.12 * s;
      d.updateMatrix();
      headRef.current!.setMatrixAt(i, d.matrix);
    }
    ref.current!.instanceMatrix.needsUpdate = true;
    headRef.current!.instanceMatrix.needsUpdate = true;
  });
  return (
    <group>
      <instancedMesh ref={ref} args={[undefined as any, undefined as any, max]}>
        <capsuleGeometry args={[0.045, 0.08, 4, 8]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={headRef} args={[undefined as any, undefined as any, max]}>
        <sphereGeometry args={[0.045, 8, 6]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </instancedMesh>
    </group>
  );
};

/** DNA helix with mutation dots. */
export const Helix: React.FC<{x?: number; dots?: number; clean?: boolean; seed?: number; spin?: number; color?: string}> = ({x = 0, dots = 0, clean, seed = 3, spin = 0, color}) => {
  const frame = useCurrentFrame();
  const r = rng(seed);
  const rungs = 26;
  const dotIdx = useMemo(() => Array.from({length: 60}, () => Math.floor(r() * rungs)), []);
  const a = frame * 0.03 + spin;
  const cA = clean ? '#fff2c4' : color ?? P.amber, cB = clean ? '#ffe08a' : P.cyan;
  return (
    <group position={[x, 0, 0]}>
      {Array.from({length: rungs}, (_, i) => {
        const y = -3.2 + i * 0.25, th = a + i * 0.42;
        const p1 = [Math.cos(th) * 0.55, y, Math.sin(th) * 0.55], p2 = [-p1[0], y, -p1[2]];
        const hasDot = dotIdx.slice(0, dots).includes(i);
        return (
          <group key={i}>
            <mesh position={p1 as any}><sphereGeometry args={[0.07, 10, 8]} /><meshBasicMaterial color={cA} toneMapped={false} /></mesh>
            <mesh position={p2 as any}><sphereGeometry args={[0.07, 10, 8]} /><meshBasicMaterial color={cB} toneMapped={false} /></mesh>
            <mesh position={[0, y, 0]} rotation={[0, -th, Math.PI / 2]}><cylinderGeometry args={[0.018, 0.018, 1.1, 5]} /><meshBasicMaterial color={hasDot ? '#ff4a4a' : '#9aa4d8'} toneMapped={false} /></mesh>
            {hasDot && <><mesh position={[Math.cos(th) * 0.2, y, Math.sin(th) * 0.2]}><sphereGeometry args={[0.07, 10, 8]} /><meshBasicMaterial color="#ff3030" toneMapped={false} /></mesh><Glow position={[Math.cos(th) * 0.2, y, Math.sin(th) * 0.2]} size={0.45} color="#ff4040" opacity={0.8} /></>}
          </group>
        );
      })}
      {clean && <Glow position={[0, 0, -0.5]} size={6} color="#ffd98a" opacity={0.45} />}
    </group>
  );
};

// =============== EDEN ===============
export const Eden: React.FC<{children?: React.ReactNode; serpent?: boolean; rays?: number; crush?: number}> = ({children, serpent = true, rays = 1, crush = 0}) => {
  const frame = useCurrentFrame();
  const coil = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 60; i++) {
      const t = i / 60, a = t * Math.PI * 5;
      pts.push(new THREE.Vector3(Math.cos(a) * (0.32 + t * 0.05), 0.3 + t * 2.1, Math.sin(a) * (0.32 + t * 0.05)));
    }
    pts.push(new THREE.Vector3(0.6, 2.55, 0.5));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.09, 8, false);
  }, []);
  return (
    <>
      <Sky top="#1e96f0" bottom="#f6d880" />
      <fog attach="fog" args={['#f6f0c8', 20, 80]} />
      <hemisphereLight args={['#fff2c0', '#2a5a1a', 0.65]} />
      <directionalLight position={[2, 12, 4]} intensity={1.5} color="#fff0c8" />
      <Terrain color="#2f9a10" amp={1.0} seed={8} />
      <Mountains color="#8fa0c8" />
      <River z={-5} color="#4cc3ee" />
      {/* the tree of knowledge */}
      <group position={[0, 0, -2.2]} scale={1.5}>
        <mesh position={[0, 1.8, 0]}><cylinderGeometry args={[0.3, 0.45, 3.6, 8]} /><meshStandardMaterial color="#7a4e2c" flatShading /></mesh>
        {[[0, 4.3, 0, 1.5], [1.1, 3.9, 0.3, 1.0], [-1.1, 4.0, 0.2, 1.1], [0.4, 4.9, -0.3, 1.0]].map(([x, y, z, s], i) => (
          <mesh key={i} position={[x, y, z]}><icosahedronGeometry args={[s, 0]} /><meshStandardMaterial color={i % 2 ? '#3f9a3a' : '#4aaa42'} flatShading /></mesh>
        ))}
        {[[0.9, 3.7, 0.9], [-0.7, 3.5, 0.9], [0.3, 4.6, 1.2], [-1.3, 4.3, 0.7], [1.5, 4.2, 0.5], [0.0, 3.9, 1.4]].map((p, i) => (
          <mesh key={i} position={p as any}><sphereGeometry args={[0.13, 12, 10]} /><meshStandardMaterial color="#e43a2a" emissive="#a01a10" emissiveIntensity={0.35} /></mesh>
        ))}
        {serpent && (
          <group scale={[1, 1 - crush * 0.6, 1]} position={[0, -crush * 0.3, 0]}>
            <mesh geometry={coil}><meshStandardMaterial color="#5fae2e" emissive="#203a10" flatShading /></mesh>
            <group position={[0.6, 2.55, 0.5]} rotation={[0, -1.2, Math.sin(frame / 10) * 0.15]} scale={1.4}>
              <mesh scale={[1.3, 0.8, 1]}><sphereGeometry args={[0.17, 14, 10]} /><meshStandardMaterial color="#4f9a26" flatShading /></mesh>
              {[-0.075, 0.075].map((z) => <group key={z} position={[0.13, 0.07, z]}><mesh><sphereGeometry args={[0.05, 10, 8]} /><meshBasicMaterial color="#ffe040" toneMapped={false} /></mesh><mesh position={[0.04, 0, 0]} scale={[0.3, 1, 0.4]}><sphereGeometry args={[0.04, 8, 6]} /><meshBasicMaterial color="#111" /></mesh></group>)}
            </group>
          </group>
        )}
      </group>
      {/* god rays */}
      {[-1.6, -0.4, 0.9, 2.0].map((x, i) => (
        <mesh key={i} position={[x, 6, -1.5 + i * 0.4]} rotation={[0.15, 0, 0.35 - i * 0.05]}>
          <coneGeometry args={[0.9 + i * 0.15, 14, 16, 1, true]} />
          <meshBasicMaterial color="#fff0a0" transparent opacity={0.05 * rays * (1 + Math.sin(frame / 25 + i) * 0.25)} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      ))}
      {/* flowers */}
      {Array.from({length: 40}, (_, i) => {
        const r = rng(i + 3);
        return <mesh key={i} position={[r() * 12 - 6, 0.08, r() * 6 - 3]}><sphereGeometry args={[0.06, 6, 5]} /><meshStandardMaterial color={['#ff7ab0', '#fff', '#ffd040', '#9a7aff'][i % 4]} /></mesh>;
      })}
      <Tree position={[-6, 0, -6]} fruit color="#3f9a3a" />
      <Tree position={[6.5, 0, -7]} fruit scale={1.2} color="#4aaa42" sway={1} />
      <Motes area={[10, 5, 6]} z={-1} color="#fff6c0" n={45} size={0.025} />
      {children}
    </>
  );
};

// =============== VILLAGE (Jesus) ===============
export const Village: React.FC<{children?: React.ReactNode}> = ({children}) => {
  const frame = useCurrentFrame();
  return (
    <>
      <Sky top="#2a1e4a" bottom="#d88a50" />
      <fog attach="fog" args={['#e0906a', 12, 45]} />
      <hemisphereLight args={['#f0c090', '#3a1a10', 0.3]} />
      <directionalLight position={[-4, 6, 6]} intensity={1.0} color="#ffb880" />
      <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[60, 60]} /><meshStandardMaterial color="#8a6040" /></mesh>
      {/* stone houses */}
      {[[-3.2, -3, 2.2], [3.4, -3.5, 2.6], [-4.5, -9, 3], [4.8, -10, 3.4], [0, -15, 4]].map(([x, z, h], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, h / 2, 0]}><boxGeometry args={[3, h, 3]} /><meshStandardMaterial color={i % 2 ? '#c9a77a' : '#b8946a'} flatShading /></mesh>
          <mesh position={[0, h + 0.1, 0]}><boxGeometry args={[3.2, 0.2, 3.2]} /><meshStandardMaterial color="#8a6a4a" /></mesh>
          <mesh position={[x < 0 ? 1.51 : -1.51, 1.2, 0.4]}><boxGeometry args={[0.02, 0.7, 0.5]} /><meshBasicMaterial color="#ffb050" toneMapped={false} /></mesh>
          <Glow position={[x < 0 ? 1.6 : -1.6, 1.2, 0.4]} size={1.3} color={P.ember} opacity={0.7} />
        </group>
      ))}
      {/* awning stall */}
      <group position={[2.2, 0, -1.2]}>
        <mesh position={[0, 1.6, 0]} rotation={[0.25, 0, 0]}><boxGeometry args={[1.8, 0.05, 1.1]} /><meshStandardMaterial color="#2f8a8a" /></mesh>
        <mesh position={[0, 0.5, 0]}><boxGeometry args={[1.6, 0.9, 0.7]} /><meshStandardMaterial color="#7a4e2c" /></mesh>
        {[[-0.5, 1.02], [0, 1.02], [0.5, 1.02]].map(([x, y], i) => <mesh key={i} position={[x, y, 0]}><sphereGeometry args={[0.12, 10, 8]} /><meshStandardMaterial color={['#e0402f', '#ffb040', '#7ac040'][i]} /></mesh>)}
      </group>
      <Motes area={[8, 4, 6]} z={-2} color="#ffd8a0" n={40} size={0.02} />
      <Glow position={[0, 3.5, -12]} size={14} color="#ff9050" opacity={0.2 + Math.sin(frame / 40) * 0.02} />
      {children}
    </>
  );
};

// =============== EVE AT DUSK ===============
export const DuskGraves: React.FC<{children?: React.ReactNode}> = ({children}) => (
  <>
    <Sky top="#6a3ab8" bottom="#ff8a40" />
    <fog attach="fog" args={['#e8805a', 14, 60]} />
    <hemisphereLight args={['#f0b0ff', '#7a4a18', 2.7]} />
    <directionalLight position={[-6, 4, -4]} intensity={3.4} color="#ffa060" />
    <pointLight position={[0.6, 2.0, 3.2]} intensity={8} color="#ffc89a" distance={8} />
    <Terrain color="#9a8a2a" amp={1.2} seed={12} />
    <Mountains color="#5a3a6a" snow={false} />
    {/* two stone cairns */}
    <Rocks position={[1.3, 0, -0.8]} n={7} seed={8} color="#6a6070" />
    <Rocks position={[2.4, 0, -1.6]} n={4} seed={9} color="#6a6070" />
    <Tree position={[-3, 0, -4]} color="#4a6a2a" />
    {children}
  </>
);

/** Timeline bar: CAIN ----- 2000+ years ----- LEVITICUS */
export const Timeline: React.FC<{progress: number}> = ({progress}) => {
  const x0 = -1.3, x1 = 1.3, xe = x0 + (x1 - x0) * progress;
  return (
    <group position={[0, -1.6, 0]}>
      <mesh position={[(x0 + xe) / 2, 0, 0]}><boxGeometry args={[Math.max(0.001, xe - x0), 0.06, 0.06]} /><meshBasicMaterial color={P.amber} toneMapped={false} /></mesh>
      {Array.from({length: 21}, (_, i) => x0 + (x1 - x0) * i / 20).filter((x) => x <= xe).map((x, i) => (
        <mesh key={i} position={[x, 0, 0]}><boxGeometry args={[0.02, i % 5 ? 0.14 : 0.3, 0.02]} /><meshBasicMaterial color={P.amber} toneMapped={false} /></mesh>
      ))}
      <Glow position={[x0, 0, 0.1]} size={1.2} color={P.ember} opacity={0.9} />
      <TextPlane lines={[{text: 'CAIN', color: '#2a1000', size: 70}]} w={0.8} h={0.28} position={[x0 + 0.1, 0.42, 0.1]} bg={{color: P.amber, radius: 40}} />
      {progress > 0.97 && (
        <>
          <Glow position={[x1, 0, 0.1]} size={1.4} color={P.cyan} opacity={0.9} />
          <TextPlane lines={[{text: 'LEVITICUS', color: '#04201e', size: 70}]} w={1.2} h={0.28} position={[x1 - 0.35, 0.42, 0.1]} bg={{color: P.cyan, radius: 40}} />
        </>
      )}
    </group>
  );
};
