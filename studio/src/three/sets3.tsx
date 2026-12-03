import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useCurrentFrame, interpolate} from 'remotion';
import {P, Glow, TextPlane, rng} from './kit';

const clamp = {extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const};
const M: React.FC<{c: string; e?: number; t?: number; side?: THREE.Side}> = ({c, e = 0.25, t, side}) => (
  <meshStandardMaterial color={c} emissive={c} emissiveIntensity={e} roughness={0.7} transparent={t !== undefined} opacity={t ?? 1} side={side} />
);

/** Grilled fish with char marks. */
export const Fish: React.FC<{position?: number[]; scale?: number; bite?: number; rot?: number[]}> = ({position = [0, 0, 0], scale = 1, bite = 0, rot = [0, 0, 0]}) => (
  <group position={position as any} scale={scale} rotation={rot as any}>
    <mesh scale={[1 - bite * 0.45, 0.42, 0.32]} position={[-bite * 0.12, 0, 0]}><sphereGeometry args={[0.5, 24, 16]} /><M c="#d8883a" e={0.3} /></mesh>
    <mesh position={[0.55 - bite * 0.3, 0, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.3]}><coneGeometry args={[0.2, 0.28, 3]} /><M c="#c0702a" /></mesh>
    {bite < 0.6 && <mesh position={[-0.38, 0.06, 0.12]}><sphereGeometry args={[0.035, 8, 6]} /><meshBasicMaterial color="#1a0f0a" /></mesh>}
    {[-0.15, 0.05, 0.25].map((x, i) => (bite < 0.4 + i * 0.2 ? <mesh key={x} position={[x - bite * 0.12, 0.08, 0.14]} rotation={[0, 0, 0.6]}><boxGeometry args={[0.03, 0.22, 0.02]} /><meshBasicMaterial color="#5a2a10" /></mesh> : null))}
  </group>
);

export const Plate: React.FC<{position?: number[]; scale?: number}> = ({position = [0, 0, 0], scale = 1}) => (
  <group position={position as any} scale={scale}>
    <mesh><cylinderGeometry args={[0.6, 0.5, 0.06, 32]} /><M c="#f2ead8" e={0.3} /></mesh>
  </group>
);

export const Table: React.FC<{position?: number[]; w?: number; d?: number}> = ({position = [0, 0, 0], w = 3, d = 1.4}) => (
  <group position={position as any}>
    <mesh position={[0, 0.9, 0]}><boxGeometry args={[w, 0.1, d]} /><M c="#8a5226" e={0.2} /></mesh>
    {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z], i) => (
      <mesh key={i} position={[x * (w / 2 - 0.15), 0.45, z * (d / 2 - 0.15)]}><boxGeometry args={[0.1, 0.9, 0.1]} /><M c="#6a3e1c" /></mesh>
    ))}
  </group>
);

/** Rock tomb with the round stone rolled aside; light pours out. */
export const Tomb: React.FC<{position?: number[]; open?: number; scale?: number}> = ({position = [0, 0, 0], open = 1, scale = 1}) => (
  <group position={position as any} scale={scale}>
    <mesh position={[0, 1.1, 0]} scale={[2.2, 1.4, 1.4]}><sphereGeometry args={[1, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#a89880" flatShading /></mesh>
    <mesh position={[0, 0.75, 1.32]}><circleGeometry args={[0.55, 24]} /><meshBasicMaterial color={new THREE.Color('#2a2018').lerp(new THREE.Color('#fff4d0'), open)} toneMapped={false} /></mesh>
    <mesh position={[0.6 + open * 1.0, 0.7, 1.4]} rotation={[0, 0, -open * 2.2]}><cylinderGeometry args={[0.7, 0.7, 0.25, 20]} /><meshStandardMaterial color="#8a7a66" flatShading /></mesh>
    {open > 0 && <Glow position={[0, 0.8, 1.7]} size={3.4 * open} color="#fff2c0" opacity={0.75} />}
  </group>
);

/** Cartoon "ghost spirit" with a little harp — the cliché picture of heaven. */
export const Spirit: React.FC<{position?: number[]; scale?: number; opacity?: number; harp?: boolean}> = ({position = [0, 0, 0], scale = 1, opacity = 0.55, harp = true}) => {
  const f = useCurrentFrame();
  return (
    <group position={[position[0], position[1] + Math.sin(f / 18 + position[0]) * 0.12, position[2]]} scale={scale}>
      <mesh position={[0, 0.9, 0]}><sphereGeometry args={[0.38, 24, 16]} /><M c="#eef6ff" e={0.6} t={opacity} /></mesh>
      <mesh position={[0, 0.35, 0]}><coneGeometry args={[0.45, 1.0, 24, 1, true]} /><M c="#eef6ff" e={0.6} t={opacity} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, 1.38, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.24, 0.03, 8, 24]} /><meshBasicMaterial color="#ffe27a" toneMapped={false} /></mesh>
      {[-0.12, 0.12].map((x) => <mesh key={x} position={[x, 0.95, 0.34]}><sphereGeometry args={[0.05, 8, 6]} /><meshBasicMaterial color="#2a3a5a" transparent opacity={opacity + 0.2} /></mesh>)}
      {harp && (
        <group position={[0.45, 0.5, 0.15]} rotation={[0, 0, -0.2]}>
          <mesh><torusGeometry args={[0.18, 0.025, 6, 16, Math.PI * 1.2]} /><meshBasicMaterial color="#ffd27a" toneMapped={false} /></mesh>
          {[-0.08, 0, 0.08].map((x) => <mesh key={x} position={[x, 0.02, 0]}><boxGeometry args={[0.008, 0.3, 0.008]} /><meshBasicMaterial color="#fff4c8" /></mesh>)}
        </group>
      )}
    </group>
  );
};

export const CloudBank: React.FC<{position?: number[]; scale?: number; seed?: number}> = ({position = [0, 0, 0], scale = 1, seed = 3}) => {
  const r = rng(seed);
  const puffs = useMemo(() => Array.from({length: 9}, (_, i) => [(i - 4) * 0.7 + r() * 0.3, r() * 0.3, r() * 0.4, 0.5 + r() * 0.4]), []);
  return (
    <group position={position as any} scale={scale}>
      {puffs.map(([x, y, z, s], i) => <mesh key={i} position={[x, y, z]} scale={[s * 1.4, s, s]}><sphereGeometry args={[1, 16, 12]} /><M c="#ffffff" e={0.45} /></mesh>)}
    </group>
  );
};

/** Easel with a picture frame (the frame can hold a texture of the cliché heaven). */
export const Easel: React.FC<{position?: number[]; tip?: number; children?: React.ReactNode}> = ({position = [0, 0, 0], tip = 0, children}) => (
  <group position={position as any}>
    {[-0.5, 0.5].map((x) => <mesh key={x} position={[x * 0.9, 1.1, 0]} rotation={[0.08, 0, -x * 0.25]}><boxGeometry args={[0.07, 2.3, 0.07]} /><M c="#8a5226" /></mesh>)}
    <group position={[0, 1.55, 0.08]} rotation={[0, 0, -tip * 1.3]}>
      <mesh><boxGeometry args={[1.9, 1.35, 0.08]} /><M c="#c8902a" e={0.3} /></mesh>
      <mesh position={[0, 0, 0.045]}><planeGeometry args={[1.7, 1.15]} /><meshBasicMaterial color="#b8d8ff" /></mesh>
      <group position={[0, 0, 0.06]} scale={0.32}>{children}</group>
    </group>
  </group>
);

/** Big open Bible with a glow. */
export const Book: React.FC<{position?: number[]; open?: number; scale?: number}> = ({position = [0, 0, 0], open = 1, scale = 1}) => (
  <group position={position as any} scale={scale}>
    <mesh position={[0, 0, 0]}><boxGeometry args={[1.5, 0.12, 1.0]} /><M c="#6a1a1a" e={0.3} /></mesh>
    <group position={[-0.37, 0.08, 0]} rotation={[0, 0, open * 0.18]}><mesh position={[0, 0, 0]}><boxGeometry args={[0.72, 0.04, 0.92]} /><M c="#fbf2dc" e={0.45} /></mesh></group>
    <group position={[0.37, 0.08, 0]} rotation={[0, 0, -open * 0.18]}><mesh><boxGeometry args={[0.72, 0.04, 0.92]} /><M c="#fbf2dc" e={0.45} /></mesh></group>
    {[0, 1, 2, 3].map((i) => <mesh key={i} position={[-0.37, 0.11, -0.25 + i * 0.16]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.5, 0.03]} /><meshBasicMaterial color="#8a7a66" /></mesh>)}
    {[0, 1, 2, 3].map((i) => <mesh key={i} position={[0.37, 0.11, -0.25 + i * 0.16]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.5, 0.03]} /><meshBasicMaterial color="#8a7a66" /></mesh>)}
    {open > 0 && <Glow position={[0, 0.5, 0]} size={2.8 * open} color="#ffe8a0" opacity={0.5} />}
  </group>
);

/** Night window looking at a hill with three crosses. */
export const NightWindow: React.FC<{crosses?: number}> = ({crosses = 1}) => (
  <group>
    <mesh position={[0, 0, -0.05]}><planeGeometry args={[3.2, 2.2]} /><meshBasicMaterial color="#0a1440" /></mesh>
    <mesh position={[1.0, 0.6, -0.04]}><circleGeometry args={[0.22, 24]} /><meshBasicMaterial color="#fff6d8" toneMapped={false} /></mesh>
    <Glow position={[1.0, 0.6, 0]} size={1.2} color="#fff2c0" opacity={0.45} />
    <mesh position={[0, -0.9, -0.03]} scale={[2.2, 0.6, 1]}><circleGeometry args={[1, 32, 0, Math.PI]} /><meshBasicMaterial color="#1a1030" /></mesh>
    {[-0.45, 0, 0.45].map((x, i) => (
      <group key={x} position={[x, -0.45 + (i === 1 ? 0.08 : 0), -0.02]} scale={interpolate(crosses, [i * 0.33, i * 0.33 + 0.2], [0, 1], clamp)}>
        <mesh><planeGeometry args={[0.06, 0.55]} /><meshBasicMaterial color="#05030a" /></mesh>
        <mesh position={[0, 0.12, 0]}><planeGeometry args={[0.32, 0.06]} /><meshBasicMaterial color="#05030a" /></mesh>
      </group>
    ))}
    {/* frame */}
    {[[0, 1.12, 3.4, 0.1], [0, -1.12, 3.4, 0.1], [-1.65, 0, 0.1, 2.3], [1.65, 0, 0.1, 2.3], [0, 0, 0.08, 2.3], [0, 0.0, 3.4, 0.08]].map(([x, y, w, h], i) => (
      <mesh key={i} position={[x, y, 0]}><boxGeometry args={[w, h, 0.08]} /><M c="#4a2a14" /></mesh>
    ))}
  </group>
);

/** Interior room: back wall, wooden door with a bolt that slides shut. */
export const Room: React.FC<{lock?: number; warm?: number}> = ({lock = 0, warm = 0}) => (
  <group>
    <mesh position={[0, 2.5, -2.5]}><planeGeometry args={[16, 6]} /><M c="#6a4a3a" e={0.2} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[16, 10]} /><M c="#4a3022" e={0.15} /></mesh>
    <group position={[3.2, 0, -2.45]}>
      <mesh position={[0, 1.3, 0]}><boxGeometry args={[1.3, 2.6, 0.1]} /><M c="#7a4a26" e={0.25} /></mesh>
      {[0.5, 1.3, 2.1].map((y) => <mesh key={y} position={[0, y, 0.06]}><boxGeometry args={[1.3, 0.08, 0.02]} /><M c="#4a2a14" /></mesh>)}
      {/* bolt */}
      <mesh position={[-0.05, 1.3, 0.1]}><boxGeometry args={[0.6, 0.12, 0.08]} /><meshStandardMaterial color="#9aa0a8" metalness={0.8} roughness={0.3} /></mesh>
      <mesh position={[-0.35 + lock * 0.55, 1.3, 0.14]}><boxGeometry args={[0.45, 0.07, 0.07]} /><meshStandardMaterial color="#c8ccd2" metalness={0.8} roughness={0.25} /></mesh>
      {lock > 0.95 && <mesh position={[0.4, 1.3, 0.12]}><boxGeometry args={[0.12, 0.2, 0.1]} /><meshStandardMaterial color="#9aa0a8" metalness={0.8} roughness={0.3} /></mesh>}
    </group>
    {/* oil lamp */}
    <group position={[-3, 1.6, -2.3]}>
      <mesh><sphereGeometry args={[0.12, 12, 10]} /><meshBasicMaterial color="#ffcf7a" toneMapped={false} /></mesh>
      <Glow size={1.6} color="#ffb860" opacity={0.7} />
    </group>
    {warm > 0 && <Glow position={[0, 1.6, -1]} size={6 * warm} color="#fff2c8" opacity={0.5} />}
  </group>
);

/** Thought bubble containing a ghost silhouette. */
export const ThoughtGhost: React.FC<{position?: number[]; s?: number}> = ({position = [0, 0, 0], s = 1}) => (
  <group position={position as any} scale={s}>
    <mesh><circleGeometry args={[0.7, 32]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.92} /></mesh>
    {[[-0.55, -0.72, 0.14], [-0.75, -0.95, 0.08]].map(([x, y, r], i) => <mesh key={i} position={[x, y, 0]}><circleGeometry args={[r, 16]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.92} /></mesh>)}
    <mesh position={[0, 0.12, 0.01]}><circleGeometry args={[0.25, 24]} /><meshBasicMaterial color="#9ab0d0" /></mesh>
    <mesh position={[0, -0.2, 0.01]}><planeGeometry args={[0.5, 0.45]} /><meshBasicMaterial color="#9ab0d0" /></mesh>
    {[-0.09, 0.09].map((x) => <mesh key={x} position={[x, 0.14, 0.02]}><circleGeometry args={[0.04, 10]} /><meshBasicMaterial color="#1a2030" /></mesh>)}
  </group>
);

/** A big open hand seen from the front (palm), optional scar mark. */
export const Palm: React.FC<{position?: number[]; scale?: number; scar?: number; skin?: string}> = ({position = [0, 0, 0], scale = 1, scar = 0, skin = P.skinB}) => (
  <group position={position as any} scale={scale}>
    <mesh scale={[1, 1.15, 0.35]}><sphereGeometry args={[0.6, 28, 20]} /><meshStandardMaterial color={skin} emissive={skin} emissiveIntensity={0.35} /></mesh>
    {[-0.36, -0.12, 0.12, 0.36].map((x, i) => (
      <mesh key={x} position={[x, 0.85 + (i === 1 || i === 2 ? 0.08 : 0), 0]} scale={[1, 1, 0.8]}><capsuleGeometry args={[0.11, 0.45, 6, 12]} /><meshStandardMaterial color={skin} emissive={skin} emissiveIntensity={0.35} /></mesh>
    ))}
    <mesh position={[0.68, 0.05, 0]} rotation={[0, 0, -0.9]} scale={[1, 1, 0.8]}><capsuleGeometry args={[0.12, 0.38, 6, 12]} /><meshStandardMaterial color={skin} emissive={skin} emissiveIntensity={0.35} /></mesh>
    {scar > 0 && (
      <group position={[0, 0.05, 0.22]} scale={scar}>
        <mesh><circleGeometry args={[0.13, 20]} /><meshBasicMaterial color="#5a1a14" /></mesh>
        <mesh position={[0, 0, 0.005]}><ringGeometry args={[0.13, 0.17, 20]} /><meshBasicMaterial color="#8a3a2a" /></mesh>
      </group>
    )}
  </group>
);

export const Magnifier: React.FC<{position?: number[]; scale?: number}> = ({position = [0, 0, 0], scale = 1}) => (
  <group position={position as any} scale={scale}>
    <mesh><torusGeometry args={[0.45, 0.06, 12, 40]} /><meshStandardMaterial color="#2a2a30" metalness={0.6} roughness={0.3} /></mesh>
    <mesh><circleGeometry args={[0.44, 32]} /><meshStandardMaterial color="#cfefff" transparent opacity={0.18} /></mesh>
    <mesh position={[0.5, -0.5, 0]} rotation={[0, 0, Math.PI / 4]}><cylinderGeometry args={[0.06, 0.07, 0.7, 12]} /><meshStandardMaterial color="#6a3a1a" /></mesh>
  </group>
);

/** Hourglass; `stop` freezes the sand and turns it to light. */
export const Hourglass: React.FC<{position?: number[]; scale?: number; stop?: number}> = ({position = [0, 0, 0], scale = 1, stop = 0}) => {
  const f = useCurrentFrame();
  const sandTop = Math.max(0.05, 0.4 - ((f % 120) / 120) * 0.3 * (1 - stop));
  const c = new THREE.Color('#e8b860').lerp(new THREE.Color('#fff6c8'), stop);
  return (
    <group position={position as any} scale={scale}>
      {[-0.95, 0.95].map((y) => <mesh key={y} position={[0, y, 0]}><cylinderGeometry args={[0.55, 0.55, 0.1, 24]} /><M c="#7a4a26" /></mesh>)}
      {[-1, 1].map((s) => <mesh key={s} position={[0, s * 0.45, 0]} rotation={[s < 0 ? 0 : Math.PI, 0, 0]}><coneGeometry args={[0.42, 0.9, 24, 1, true]} /><meshStandardMaterial color="#e8f4ff" transparent opacity={0.3} side={THREE.DoubleSide} /></mesh>)}
      <mesh position={[0, 0.2 + sandTop / 2, 0]}><coneGeometry args={[0.32 * sandTop / 0.4, sandTop, 20]} /><meshBasicMaterial color={c} toneMapped={false} /></mesh>
      <mesh position={[0, -0.75, 0]}><coneGeometry args={[0.36, 0.35, 20]} /><meshBasicMaterial color={c} toneMapped={false} /></mesh>
      {stop < 0.5 && <mesh position={[0, -0.25, 0]}><cylinderGeometry args={[0.015, 0.015, 0.5, 6]} /><meshBasicMaterial color={c} /></mesh>}
      {stop > 0 && <Glow size={3 * stop} color="#fff2c0" opacity={0.6} />}
    </group>
  );
};

/** Scroll with a quill (Paul's letter). */
export const LetterScroll: React.FC<{position?: number[]; scale?: number; open?: number}> = ({position = [0, 0, 0], scale = 1, open = 1}) => (
  <group position={position as any} scale={scale}>
    <mesh scale={[open, 1, 1]}><planeGeometry args={[1.6, 1.0]} /><M c="#f4e2bc" e={0.4} /></mesh>
    {[0, 1, 2, 3, 4].map((i) => <mesh key={i} position={[-0.1, 0.3 - i * 0.15, 0.01]} scale={[open, 1, 1]}><planeGeometry args={[1.1, 0.03]} /><meshBasicMaterial color="#7a5a3a" /></mesh>)}
    {[-0.85, 0.85].map((x) => <mesh key={x} position={[x * open, 0, 0.02]}><cylinderGeometry args={[0.07, 0.07, 1.15, 12]} /><M c="#8a5226" /></mesh>)}
    <group position={[0.55, 0.15, 0.1]} rotation={[0, 0, -0.7]}>
      <mesh scale={[0.25, 1, 0.05]}><sphereGeometry args={[0.3, 12, 10]} /><M c="#ffffff" e={0.3} /></mesh>
      <mesh position={[0, -0.32, 0]}><cylinderGeometry args={[0.01, 0.01, 0.3, 6]} /><meshBasicMaterial color="#3a2a1a" /></mesh>
    </group>
  </group>
);

/** Standing mirror. */
export const Mirror: React.FC<{position?: number[]; shine?: number}> = ({position = [0, 0, 0], shine = 0}) => (
  <group position={position as any}>
    <mesh position={[0, 1.4, 0]}><torusGeometry args={[0.75, 0.08, 10, 40]} /><M c="#c8902a" e={0.35} /></mesh>
    <mesh position={[0, 1.4, -0.02]}><circleGeometry args={[0.74, 40]} /><meshStandardMaterial color="#cfe6f4" metalness={0.9} roughness={0.1} emissive="#cfe6f4" emissiveIntensity={0.2 + shine * 0.4} /></mesh>
    <mesh position={[0, 0.3, 0]}><cylinderGeometry args={[0.05, 0.08, 0.6, 10]} /><M c="#8a5226" /></mesh>
    <mesh position={[0, 0.02, 0]}><cylinderGeometry args={[0.35, 0.4, 0.05, 20]} /><M c="#8a5226" /></mesh>
    {shine > 0 && <Glow position={[0, 1.4, 0.1]} size={2.2 * shine} color="#ffffff" opacity={0.4} />}
  </group>
);

// sickness / aging / pain / goodbye icons
export const Thermometer: React.FC = () => (
  <group rotation={[0, 0, 0.3]}>
    <mesh><capsuleGeometry args={[0.1, 1.4, 6, 12]} /><meshStandardMaterial color="#f0f6ff" transparent opacity={0.8} /></mesh>
    <mesh position={[0, -0.75, 0]}><sphereGeometry args={[0.17, 16, 12]} /><meshBasicMaterial color="#ff3a3a" /></mesh>
    <mesh position={[0, -0.3, 0.02]}><boxGeometry args={[0.06, 0.9, 0.02]} /><meshBasicMaterial color="#ff3a3a" /></mesh>
  </group>
);
export const Cane: React.FC = () => (
  <group>
    <mesh position={[0, -0.2, 0]}><cylinderGeometry args={[0.06, 0.06, 1.8, 10]} /><M c="#7a4a26" /></mesh>
    <mesh position={[-0.22, 0.7, 0]} rotation={[0, 0, 0]}><torusGeometry args={[0.22, 0.06, 8, 20, Math.PI]} /><M c="#7a4a26" /></mesh>
  </group>
);
export const Bandage: React.FC = () => (
  <group rotation={[0, 0, 0.6]}>
    <mesh><boxGeometry args={[1.6, 0.45, 0.06]} /><M c="#f0d2b0" e={0.3} /></mesh>
    <mesh position={[0, 0, 0.04]}><boxGeometry args={[0.5, 0.4, 0.04]} /><M c="#ffffff" e={0.3} /></mesh>
    {[-0.6, 0.6].map((x) => [0.1, -0.1].map((y) => <mesh key={`${x}${y}`} position={[x, y, 0.035]}><circleGeometry args={[0.03, 8]} /><meshBasicMaterial color="#c8a080" /></mesh>))}
  </group>
);
export const HospitalBed: React.FC = () => (
  <group scale={0.7}>
    <mesh position={[0, 0.7, 0]}><boxGeometry args={[2.2, 0.25, 1]} /><M c="#e8f0f6" e={0.3} /></mesh>
    <mesh position={[-0.75, 0.9, 0]}><boxGeometry args={[0.55, 0.18, 0.8]} /><M c="#ffffff" e={0.35} /></mesh>
    {[-1.05, 1.05].map((x) => <mesh key={x} position={[x, 0.75, 0]}><boxGeometry args={[0.06, 1.0, 1.0]} /><meshStandardMaterial color="#9aa0a8" metalness={0.6} /></mesh>)}
    <mesh position={[-1.5, 1.4, 0]}><cylinderGeometry args={[0.02, 0.02, 2, 6]} /><meshStandardMaterial color="#9aa0a8" metalness={0.6} /></mesh>
    <mesh position={[-1.5, 2.3, 0.1]}><boxGeometry args={[0.2, 0.3, 0.06]} /><meshStandardMaterial color="#cfe8ff" transparent opacity={0.7} /></mesh>
  </group>
);

/** Seed in soil that sprouts into a glowing tree. */
export const SeedTree: React.FC<{plant?: number; grow?: number}> = ({plant = 0, grow = 0}) => {
  const f = useCurrentFrame();
  return (
    <group>
      <mesh position={[0, -0.05, 0]} scale={[1.6, 0.25, 1.6]}><sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><M c="#5a3a22" /></mesh>
      {grow < 0.2 && <mesh position={[0, 1.5 - plant * 1.55, 0]} scale={[0.6, 0.85, 0.6]}><sphereGeometry args={[0.2, 16, 12]} /><M c="#c8a060" e={0.3} /></mesh>}
      {grow > 0 && (
        <group scale={grow}>
          <mesh position={[0, 1.0, 0]}><cylinderGeometry args={[0.08, 0.16, 2, 8]} /><M c="#7a4e2c" /></mesh>
          {[[0, 2.3, 0, 0.9], [0.6, 2.0, 0.2, 0.6], [-0.6, 2.05, 0.1, 0.65], [0.2, 2.75, -0.2, 0.55]].map(([x, y, z, s], i) => (
            <mesh key={i} position={[x, y, z]} scale={1 + Math.sin(f / 15 + i) * 0.03}><icosahedronGeometry args={[s, 0]} /><M c={i % 2 ? '#4ab84a' : '#5ad05a'} e={0.4} /></mesh>
          ))}
          {[[0.5, 2.4, 0.6], [-0.4, 2.2, 0.6], [0.1, 2.9, 0.4], [-0.7, 2.6, 0.3]].map((p, i) => (
            <mesh key={i} position={p as any}><sphereGeometry args={[0.1, 10, 8]} /><meshBasicMaterial color={['#ffffff', '#ffd23a', '#ff8ac0', '#ffffff'][i]} toneMapped={false} /></mesh>
          ))}
          <Glow position={[0, 2.3, 0]} size={4} color="#fff2a0" opacity={0.5} />
        </group>
      )}
    </group>
  );
};

/** Smartphone with glowing screen. */
export const Phone: React.FC<{position?: number[]; rot?: number[]; scale?: number}> = ({position = [0, 0, 0], rot = [0, 0, 0], scale = 1}) => (
  <group position={position as any} rotation={rot as any} scale={scale}>
    <mesh><boxGeometry args={[0.36, 0.7, 0.04]} /><meshStandardMaterial color="#1a1a22" /></mesh>
    <mesh position={[0, 0, 0.022]}><planeGeometry args={[0.32, 0.62]} /><meshBasicMaterial color="#8fe8ff" toneMapped={false} /></mesh>
  </group>
);

export const PaperPlane: React.FC<{position?: number[]; rot?: number[]; scale?: number}> = ({position = [0, 0, 0], rot = [0, 0, 0], scale = 1}) => {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0.6, -0.4, 0, -0.3, 0, 0.05, -0.2, 0, 0, 0.6, 0, 0.05, -0.2, 0.4, 0, -0.3, 0, 0, 0.6, 0, -0.15, -0.25, 0, 0.05, -0.2]), 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <group position={position as any} rotation={rot as any} scale={scale}>
      <mesh geometry={geo}><meshBasicMaterial color="#ffffff" side={THREE.DoubleSide} toneMapped={false} /></mesh>
      <Glow size={1.2} color="#bff8ff" opacity={0.6} />
    </group>
  );
};

/** YES / NO signs and a down arrow. */
export const YesNo: React.FC<{show?: number; arrow?: number}> = ({show = 0, arrow = 0}) => {
  const f = useCurrentFrame();
  return (
    <group>
      {[[-1.2, 'YES', '#3fe08a'], [1.2, 'NO', '#ff6a5a']].map(([x, t, c], i) => (
        <group key={t as string} position={[x as number, 2.6, 0]} scale={interpolate(show, [i * 0.25, i * 0.25 + 0.5, i * 0.25 + 0.75], [0, 1.15, 1], clamp)}>
          <TextPlane lines={[{text: t as string, color: '#102010', size: 120}]} w={1.5} h={0.7} bg={{color: c as string, radius: 40}} />
        </group>
      ))}
      {arrow > 0 && (
        <group position={[0, 1.2 - Math.abs(Math.sin(f / 6)) * 0.25, 0.5]} scale={arrow}>
          <mesh position={[0, 0.35, 0]}><boxGeometry args={[0.2, 0.7, 0.05]} /><meshBasicMaterial color="#ffd27a" toneMapped={false} /></mesh>
          <mesh position={[0, -0.15, 0]} rotation={[0, 0, Math.PI]}><coneGeometry args={[0.35, 0.4, 3]} /><meshBasicMaterial color="#ffd27a" toneMapped={false} /></mesh>
        </group>
      )}
    </group>
  );
};
