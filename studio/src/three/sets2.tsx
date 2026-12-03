import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useCurrentFrame, interpolate} from 'remotion';
import {P, Char, Glow, TextPlane, rng} from './kit';

const clamp = {extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const};

// ---------- branching glowing paths on the ground: "every choice you would ever make" ----------
type Seg = {a: THREE.Vector2; b: THREE.Vector2; depth: number};
const buildPaths = (seed: number) => {
  const r = rng(seed);
  const out: Seg[] = [];
  const grow = (a: THREE.Vector2, ang: number, len: number, depth: number) => {
    const b = new THREE.Vector2(a.x + Math.sin(ang) * len, a.y - Math.cos(ang) * len);
    out.push({a, b, depth});
    if (depth >= 6) return;
    const kids = depth === 0 ? 3 : 2;
    for (let k = 0; k < kids; k++) {
      const spread = depth === 0 ? (k - 1) * 0.9 : (k - 0.5) * (0.55 + r() * 0.35);
      grow(b, ang + spread + (r() - 0.5) * 0.25, len * (0.78 + r() * 0.15), depth + 1);
    }
  };
  grow(new THREE.Vector2(0, 0.3), 0, 2.5, 0);
  // a second fan behind (choices in every direction)
  grow(new THREE.Vector2(0, 0.3), Math.PI * 0.75, 2.0, 1);
  grow(new THREE.Vector2(0, 0.3), -Math.PI * 0.75, 2.0, 1);
  grow(new THREE.Vector2(0, 0.3), Math.PI * 0.4, 2.0, 1);
  grow(new THREE.Vector2(0, 0.3), -Math.PI * 0.4, 2.0, 1);
  return out;
};

export const GlowPaths: React.FC<{grow?: number; color?: string; color2?: string; seed?: number; converge?: number}> = ({grow = 1, color = '#ffb347', color2 = '#5ff2e4', seed = 7, converge = 0}) => {
  const segs = useMemo(() => buildPaths(seed), [seed]);
  const frame = useCurrentFrame();
  return (
    <group position={[0, 0.03, 0]}>
      {segs.map((s, i) => {
        const appear = Math.min(1, Math.max(0, grow * 7 - s.depth));
        if (appear <= 0) return null;
        const end = s.a.clone().lerp(s.b, appear);
        const len = s.a.distanceTo(end);
        const mid = s.a.clone().lerp(end, 0.5);
        const ang = Math.atan2(end.x - s.a.x, end.y - s.a.y);
        const pulse = 0.75 + 0.25 * Math.sin(frame / 6 - s.depth * 0.9);
        const c = new THREE.Color(s.depth % 2 ? color : color2).lerp(new THREE.Color('#fff2c8'), converge).multiplyScalar(pulse);
        const w = Math.max(0.05, 0.2 - s.depth * 0.022);
        return (
          <group key={i}>
            <mesh position={[mid.x, 0, mid.y]} rotation={[0, ang, 0]}>
              <boxGeometry args={[w, 0.02, len]} />
              <meshBasicMaterial color={c} toneMapped={false} />
            </mesh>
            {appear > 0.98 && s.depth >= 2 && i % 2 === 0 && <Glow position={[s.b.x, 0.05, s.b.y]} size={0.9} color={s.depth % 2 ? color : color2} opacity={0.8} />}
          </group>
        );
      })}
    </group>
  );
};

/** Column of light from above. */
export const SkyBeam: React.FC<{position?: number[]; radius?: number; height?: number; opacity?: number; color?: string}> = ({position = [0, 0, 0], radius = 0.9, height = 30, opacity = 0.16, color = '#fff2c8'}) => {
  const frame = useCurrentFrame();
  return (
    <group position={position as any}>
      <mesh position={[0, height / 2, 0]}>
        <cylinderGeometry args={[radius * 0.6, radius, height, 32, 1, true]} />
        <meshBasicMaterial color={color} transparent opacity={opacity * (0.9 + Math.sin(frame / 12) * 0.1)} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      <Glow position={[0, 0.2, 0]} size={radius * 2.2} color={color} opacity={0.35} />
    </group>
  );
};

// ---------- the Father's house ----------
export const House: React.FC<{position?: number[]; rotY?: number; door?: number; scale?: number; color?: string}> = ({position = [0, 0, 0], rotY = 0, door = 1, scale = 1, color = '#d8b48a'}) => (
  <group position={position as any} rotation={[0, rotY, 0]} scale={scale}>
    <mesh position={[0, 1.1, 0]}><boxGeometry args={[2.6, 2.2, 2.2]} /><meshStandardMaterial color={color} flatShading /></mesh>
    <mesh position={[0, 2.65, 0]} rotation={[0, 0, 0]} scale={[1.55, 0.9, 1.25]}>
      <cylinderGeometry args={[1, 1, 1.9, 3]} />
      <meshStandardMaterial color="#a8442a" flatShading />
    </mesh>
    {/* door: warm light when open */}
    <mesh position={[0, 0.8, 1.11]}><planeGeometry args={[0.8, 1.5]} /><meshBasicMaterial color={new THREE.Color('#3a2414').lerp(new THREE.Color('#ffcf7a'), door)} toneMapped={false} /></mesh>
    {door > 0.05 && <Glow position={[0, 0.8, 1.4]} size={2.4 * door} color="#ffb860" opacity={0.75} />}
    {[-0.85, 0.85].map((x) => (
      <group key={x}>
        <mesh position={[x, 1.35, 1.11]}><planeGeometry args={[0.45, 0.45]} /><meshBasicMaterial color="#ffd27a" toneMapped={false} /></mesh>
        <Glow position={[x, 1.35, 1.3]} size={0.9} color="#ffb860" opacity={0.5} />
      </group>
    ))}
  </group>
);

// ---------- dominoes toppling toward a character ----------
export const Dominoes: React.FC<{n?: number; t: number; color?: string}> = ({n = 14, t, color = '#f2e6cf'}) => (
  <group>
    {Array.from({length: n}, (_, i) => {
      const p = Math.min(1, Math.max(0, t * (n + 2) - i));
      return (
        <group key={i} position={[0, 0, -i * 0.42]} rotation={[-p * 1.25, 0, 0]}>
          <mesh position={[0, 0.5, 0]}><boxGeometry args={[0.5, 1.0, 0.1]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.25} /></mesh>
          {[0.3, 0.65].map((y) => <mesh key={y} position={[0, y, 0.052]}><circleGeometry args={[0.05, 10]} /><meshBasicMaterial color="#1a1020" /></mesh>)}
        </group>
      );
    })}
  </group>
);

// ---------- icons ----------
export const EyeIcon: React.FC<{position?: number[]; scale?: number; color?: string}> = ({position = [0, 0, 0], scale = 1, color = P.cyan}) => {
  const frame = useCurrentFrame();
  const blink = (frame % 80) < 4 ? 0.15 : 1;
  return (
    <group position={position as any} scale={scale}>
      <mesh scale={[1.6, 0.85 * blink, 1]}><torusGeometry args={[0.7, 0.06, 10, 48]} /><meshBasicMaterial color={color} toneMapped={false} /></mesh>
      <mesh scale={[1, blink, 1]}><circleGeometry args={[0.42, 32]} /><meshBasicMaterial color={color} toneMapped={false} /></mesh>
      <mesh position={[Math.sin(frame / 20) * 0.08, 0, 0.01]} scale={[1, blink, 1]}><circleGeometry args={[0.2, 24]} /><meshBasicMaterial color="#061a1c" /></mesh>
      <Glow size={3.4} color={color} opacity={0.45} />
    </group>
  );
};

export const PushIcon: React.FC<{position?: number[]; scale?: number; t?: number; color?: string}> = ({position = [0, 0, 0], scale = 1, t = 1, color = '#ff4a3a'}) => {
  const frame = useCurrentFrame();
  const x = -0.5 + Math.sin(frame / 5) * 0.12 * t;
  return (
    <group position={position as any} scale={scale}>
      <group position={[x, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <mesh position={[0, -0.3, 0]}><cylinderGeometry args={[0.12, 0.12, 0.8, 16]} /><meshBasicMaterial color={color} toneMapped={false} /></mesh>
        <mesh position={[0, 0.25, 0]}><coneGeometry args={[0.3, 0.45, 20]} /><meshBasicMaterial color={color} toneMapped={false} /></mesh>
      </group>
      <group position={[0.55, -0.55, 0]} rotation={[0, 0, -0.35 * t]}>
        <mesh position={[0, 0.5, 0]}><boxGeometry args={[0.35, 1.0, 0.1]} /><meshBasicMaterial color="#f2e6cf" /></mesh>
      </group>
      <Glow size={3.0} color={color} opacity={0.35} />
    </group>
  );
};

// ---------- road fork with signposts; optional life / death sides ----------
export const Fork: React.FC<{labels?: [string, string]; lifeDeath?: boolean; bloom?: number}> = ({labels = ['LEFT', 'RIGHT'], lifeDeath, bloom = 0}) => {
  const road = '#c9a46a';
  const r = rng(31);
  const flowers = useMemo(() => Array.from({length: 70}, () => [-1.5 - r() * 5, -1 - r() * 9, r()]), []);
  const dead = useMemo(() => Array.from({length: 7}, () => [1.6 + r() * 4, -2 - r() * 8]), []);
  return (
    <group>
      {/* main road and two branches */}
      <mesh position={[0, 0.02, 1.8]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1.1, 4]} /><meshStandardMaterial color={road} /></mesh>
      <mesh position={[-1.6, 0.021, -2.6]} rotation={[-Math.PI / 2, 0, -0.42]}><planeGeometry args={[1.0, 9]} /><meshStandardMaterial color={lifeDeath ? '#d8b878' : road} /></mesh>
      <mesh position={[1.6, 0.021, -2.6]} rotation={[-Math.PI / 2, 0, 0.42]}><planeGeometry args={[1.0, 9]} /><meshStandardMaterial color={lifeDeath ? '#7a7068' : road} /></mesh>
      {lifeDeath && (
        <>
          <mesh position={[4.5, 0.015, -4]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[7, 12]} /><meshStandardMaterial color="#6a6258" /></mesh>
          {dead.map(([x, z], i) => (
            <group key={i} position={[x, 0, z]}>
              <mesh position={[0, 0.8, 0]}><cylinderGeometry args={[0.05, 0.1, 1.6, 5]} /><meshStandardMaterial color="#3a3028" /></mesh>
              <mesh position={[0.25, 1.3, 0]} rotation={[0, 0, -0.8]}><cylinderGeometry args={[0.03, 0.04, 0.6, 4]} /><meshStandardMaterial color="#3a3028" /></mesh>
              <mesh position={[-0.2, 1.1, 0]} rotation={[0, 0, 0.9]}><cylinderGeometry args={[0.03, 0.04, 0.5, 4]} /><meshStandardMaterial color="#3a3028" /></mesh>
            </group>
          ))}
          {flowers.map(([x, z, c], i) => (
            <mesh key={i} position={[x, 0.08, z]} scale={0.4 + bloom * 0.8}><sphereGeometry args={[0.07, 6, 5]} /><meshStandardMaterial color={['#ff6ab0', '#ffe040', '#ffffff', '#8a6aff'][i % 4]} emissive={['#ff6ab0', '#ffe040', '#ffffff', '#8a6aff'][i % 4]} emissiveIntensity={0.3 + bloom * 0.5} /></mesh>
          ))}
          {bloom > 0 && <Glow position={[-3, 0.5, -4]} size={6 * bloom} color="#fff2a0" opacity={0.4} />}
        </>
      )}
      {/* signpost */}
      <group position={[0, 0, 0.1]}>
        <mesh position={[0, 1.0, 0]}><cylinderGeometry args={[0.05, 0.06, 2.0, 8]} /><meshStandardMaterial color="#6b4426" /></mesh>
        <group position={[-0.5, 1.7, 0.05]} rotation={[0, 0, 0.08]}>
          <mesh><boxGeometry args={[1.0, 0.3, 0.05]} /><meshStandardMaterial color="#8a5a32" /></mesh>
          <TextPlane lines={[{text: labels[0], color: '#fff3e2', size: 70}]} w={0.95} h={0.28} position={[0, 0, 0.03]} />
        </group>
        <group position={[0.5, 1.35, 0.05]} rotation={[0, 0, -0.08]}>
          <mesh><boxGeometry args={[1.0, 0.3, 0.05]} /><meshStandardMaterial color="#8a5a32" /></mesh>
          <TextPlane lines={[{text: labels[1], color: '#fff3e2', size: 70}]} w={0.95} h={0.28} position={[0, 0, 0.03]} />
        </group>
      </group>
    </group>
  );
};

// ---------- heart ----------
export const Heart: React.FC<{position?: number[]; scale?: number; color?: string; beat?: boolean}> = ({position = [0, 0, 0], scale = 1, color = '#ff3a5a', beat = true}) => {
  const frame = useCurrentFrame();
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, -0.9);
    s.bezierCurveTo(-1.2, -0.1, -1.05, 0.85, -0.5, 0.85);
    s.bezierCurveTo(-0.15, 0.85, 0, 0.6, 0, 0.45);
    s.bezierCurveTo(0, 0.6, 0.15, 0.85, 0.5, 0.85);
    s.bezierCurveTo(1.05, 0.85, 1.2, -0.1, 0, -0.9);
    const g = new THREE.ExtrudeGeometry(s, {depth: 0.35, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 4, curveSegments: 24});
    g.center();
    return g;
  }, []);
  const b = beat ? 1 + Math.max(0, Math.sin(frame / 4.5)) ** 8 * 0.12 : 1;
  return (
    <group position={position as any} scale={scale * b}>
      <mesh geometry={geo}><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.55} roughness={0.35} /></mesh>
      <Glow size={4.2} color={color} opacity={0.55} />
    </group>
  );
};

// ---------- blueprint table ----------
let _bp: THREE.Texture | null = null;
const blueprintTex = () => {
  if (_bp) return _bp;
  const c = document.createElement('canvas'); c.width = 512; c.height = 640;
  const g = c.getContext('2d')!;
  g.fillStyle = '#0d3f86'; g.fillRect(0, 0, 512, 640);
  g.strokeStyle = 'rgba(160,210,255,0.25)'; g.lineWidth = 1;
  for (let x = 0; x <= 512; x += 32) {g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 640); g.stroke();}
  for (let y = 0; y <= 640; y += 32) {g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke();}
  g.strokeStyle = '#d8ecff'; g.lineWidth = 4;
  g.beginPath(); g.arc(256, 190, 70, 0, Math.PI * 2); g.stroke();                 // head
  g.beginPath(); g.moveTo(200, 270); g.lineTo(312, 270); g.lineTo(350, 470); g.lineTo(162, 470); g.closePath(); g.stroke(); // robe
  g.beginPath(); g.moveTo(200, 280); g.lineTo(130, 400); g.moveTo(312, 280); g.lineTo(382, 400); g.stroke();
  g.beginPath(); g.arc(256, 380, 26, 0, Math.PI * 2); g.stroke();                 // heart spot
  g.setLineDash([8, 8]); g.beginPath(); g.moveTo(60, 560); g.lineTo(452, 560); g.stroke();
  g.font = '700 26px Rubik'; g.fillStyle = '#d8ecff'; g.fillText('HUMAN  ·  FREE TO CHOOSE', 92, 610);
  _bp = new THREE.CanvasTexture(c); _bp.colorSpace = THREE.SRGBColorSpace;
  return _bp;
};
export const Blueprint: React.FC<{stamp?: number; cross?: number}> = ({stamp = 0, cross = 0}) => (
  <group>
    <mesh position={[0, -0.05, 0]}><boxGeometry args={[4.2, 0.1, 5.2]} /><meshStandardMaterial color="#5a3420" /></mesh>
    <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[3.2, 4.0]} /><meshBasicMaterial map={blueprintTex()} /></mesh>
    {stamp > 0 && (
      <group position={[-0.05, 0.03, 0.9]} rotation={[-Math.PI / 2, 0, 0.25]} scale={interpolate(stamp, [0, 0.6, 1], [1.8, 0.92, 1])}>
        <TextPlane lines={[{text: 'FLAW?', color: '#ff3a3a', size: 140, font: '900 {s} Rubik'}]} w={2.2} h={0.8} bg={{color: 'rgba(0,0,0,0)', radius: 20, border: '#ff3a3a'}} />
      </group>
    )}
    {cross > 0 && (
      <group position={[-0.05, 0.05, 0.9]} rotation={[-Math.PI / 2, 0, 0.25]}>
        <mesh scale={[cross, 1, 1]}><planeGeometry args={[2.6, 0.12]} /><meshBasicMaterial color="#3fe0d0" toneMapped={false} /></mesh>
      </group>
    )}
  </group>
);

/** A crowd of adults (people God makes). */
export const Crowd: React.FC<{n: number; radius?: number; appearAt?: number; every?: number; z?: number; seed?: number; scale?: number}> = ({n, radius = 3, appearAt = 0, every = 2, z = 0, seed = 2, scale = 0.8}) => {
  const f = useCurrentFrame();
  const robes = ['#e0703a', '#3aa0c0', '#c04a8a', '#5aa04a', '#e0b030', '#7a5ad0', '#d0503a', '#40b0a0', '#b0703a', '#4a6ad0'];
  return (
    <>
      {Array.from({length: n}, (_, i) => {
        const a = (i / n) * Math.PI * 1.4 - Math.PI * 0.7;
        const rr = radius * (0.75 + ((i * 13 + seed) % 5) * 0.08);
        const at = appearAt + i * every;
        const sc = interpolate(f, [at, at + 5, at + 8], [0, scale * 1.15, scale], clamp);
        if (sc <= 0) return null;
        return <Char key={i} position={[Math.sin(a) * rr, 0, z - Math.cos(a) * rr * 0.5]} scale={sc} robe={robes[(i + seed) % robes.length]} hair={i % 2 ? 'long' : 'short'}
          skin={[P.skinA, P.skinB, P.skinC][i % 3]} expr="smile" bob={i * 0.6} gesture={i % 3 === 0 ? 'wave' : 'none'} rotY={-Math.sin(a) * 0.3} />;
      })}
    </>
  );
};

// ---------- courtroom: gallery of people + gavel that slams "case closed" ----------
export const Courtroom: React.FC<{slam?: number}> = ({slam = 0}) => {
  const frame = useCurrentFrame();
  // gavel: raised until slam, hits at slam=1
  const lift = slam < 1 ? 0.9 * (1 - slam) ** 2 + 0.25 : 0;
  const rot = slam < 1 ? -0.9 * (1 - slam) : 0;
  return (
    <>
      <color attach="background" args={['#1a0d08']} />
      <ambientLight intensity={0.35} color="#ffd8b0" />
      <pointLight position={[0, 4.5, 3]} intensity={14} color="#ffcf90" distance={12} />
      <pointLight position={[-3, 3, -2]} intensity={4} color="#3fe0d0" distance={8} />
      {/* back wall panels */}
      {Array.from({length: 9}, (_, i) => (
        <mesh key={i} position={[-4 + i, 2.4, -4]}><boxGeometry args={[0.94, 5, 0.1]} /><meshStandardMaterial color={i % 2 ? '#6a3416' : '#5a2c12'} /></mesh>
      ))}
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[30, 30]} /><meshStandardMaterial color="#3a1e10" /></mesh>
      {/* gallery benches with people */}
      {[0, 1].map((row) => (
        <group key={row} position={[0, row * 0.35, 1.2 + row * 1.3]}>
          <mesh position={[0, 0.45, 0.35]}><boxGeometry args={[6, 0.9, 0.2]} /><meshStandardMaterial color="#7a3e1a" /></mesh>
          {Array.from({length: 6}, (_, i) => (
            <Char key={i} position={[-2.5 + i, 0, 0]} rotY={Math.PI} scale={0.7} robe={['#e0703a', '#3aa0c0', '#c04a8a', '#5aa04a', '#e0b030', '#7a5ad0'][(i + row * 2) % 6]}
              hair={(i + row) % 2 ? 'long' : 'short'} skin={[P.skinA, P.skinB, P.skinC][i % 3]} bob={i + row} look={Math.sin(frame / 20 + i) * 0.2} />
          ))}
        </group>
      ))}
      {/* judge bench */}
      <group position={[0, 0, -2.6]}>
        <mesh position={[0, 0.8, 0]}><boxGeometry args={[3.4, 1.6, 1.0]} /><meshStandardMaterial color="#8a4a1e" /></mesh>
        <mesh position={[0, 1.62, 0]}><boxGeometry args={[3.6, 0.08, 1.2]} /><meshStandardMaterial color="#a85a26" /></mesh>
        <TextPlane lines={[{text: 'THE ARGUMENT', color: '#ffe2b0', size: 64}]} w={2.0} h={0.3} position={[0, 0.95, 0.51]} />
        {/* sound block + gavel */}
        <mesh position={[0.5, 1.72, 0.2]}><cylinderGeometry args={[0.28, 0.3, 0.12, 24]} /><meshStandardMaterial color="#5a2c12" /></mesh>
        <group position={[0.5, 1.78 + lift, 0.2]} rotation={[0, 0, rot]}>
          <mesh position={[0, 0.12, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.13, 0.13, 0.5, 20]} /><meshStandardMaterial color="#c88a4a" /></mesh>
          <mesh position={[0.45, 0.12, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.035, 0.035, 0.8, 10]} /><meshStandardMaterial color="#a86a32" /></mesh>
        </group>
        {slam >= 1 && <Glow position={[0.5, 1.8, 0.3]} size={1.6} color="#ffd27a" opacity={0.7} />}
      </group>
    </>
  );
};

// =====================================================================
// Sets made only for video 2 (no reuse of video 1 environments)
// =====================================================================

/** Midnight-teal void with a glossy grid floor — this video's own "idea space". */
export const Void2: React.FC<{children?: React.ReactNode; accent?: string; floorY?: number}> = ({children, accent = '#3fe0d0', floorY = -1.6}) => {
  const frame = useCurrentFrame();
  const r = rng(17);
  const motes = useMemo(() => Array.from({length: 60}, () => [r() * 12 - 6, r() * 6, -r() * 8, r() * 6.28]), []);
  return (
    <>
      <color attach="background" args={['#04121e']} />
      <fog attach="fog" args={['#04121e', 8, 26]} />
      <ambientLight intensity={0.55} color="#b8e8ff" />
      <pointLight position={[0, 5, 4]} intensity={10} color="#e8f8ff" distance={14} />
      <pointLight position={[-3, 1.5, -2]} intensity={6} color={accent} distance={8} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, floorY, 0]}><planeGeometry args={[60, 60]} /><meshStandardMaterial color="#062636" metalness={0.5} roughness={0.35} /></mesh>
      <gridHelper args={[60, 60, '#1e6a7a', '#0e3a4a']} position={[0, floorY + 0.01, 0]} />
      <Glow position={[0, 1, -10]} size={18} color="#1a6a8a" opacity={0.35} />
      {motes.map(([x, y, z, ph], i) => (
        <mesh key={i} position={[x + Math.sin(frame / 30 + ph) * 0.2, ((y + frame * 0.006) % 6) - 1.5, z]}><sphereGeometry args={[0.025, 6, 6]} /><meshBasicMaterial color="#9ff6ff" toneMapped={false} /></mesh>
      ))}
      {children}
    </>
  );
};

/** Two glowing liquids pouring into one glass and blending. */
export const BlendGlass: React.FC<{t: number}> = ({t}) => {
  const level = 0.15 + Math.min(1, t) * 1.15;
  const mix = new THREE.Color('#3fe0d0').lerp(new THREE.Color('#ff4a5a'), 0.5).lerp(new THREE.Color('#a04ae0'), Math.min(1, t * 1.4));
  const stream = (x: number, color: string, tilt: number) => (
    <group position={[x, 2.25, 0]} rotation={[0, 0, tilt]}>
      <mesh position={[0, 0.35, 0]}><cylinderGeometry args={[0.28, 0.22, 0.7, 20]} /><meshStandardMaterial color="#d8f0ff" transparent opacity={0.35} /></mesh>
      <mesh position={[0, -0.9 + 0.5, 0]}><cylinderGeometry args={[0.05, 0.05, 1.8, 10]} /><meshBasicMaterial color={color} toneMapped={false} /></mesh>
      <Glow position={[0, -0.6, 0]} size={1.4} color={color} opacity={0.6} />
    </group>
  );
  return (
    <group>
      {/* table */}
      <mesh position={[0, -0.05, 0]}><cylinderGeometry args={[2.2, 2.2, 0.1, 40]} /><meshStandardMaterial color="#1a2a3a" metalness={0.4} roughness={0.4} /></mesh>
      {/* glass */}
      <mesh position={[0, 0.8, 0]}><cylinderGeometry args={[0.55, 0.45, 1.6, 32, 1, true]} /><meshStandardMaterial color="#e8f8ff" transparent opacity={0.25} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, 0.05 + level / 2, 0]}><cylinderGeometry args={[0.52 - level * 0.02, 0.44, level, 32]} /><meshBasicMaterial color={mix} toneMapped={false} transparent opacity={0.9} /></mesh>
      <Glow position={[0, 0.6, 0.2]} size={2.6} color={mix.getStyle()} opacity={0.5} />
      {stream(-0.75, '#3fe0d0', -0.55)}
      {stream(0.75, '#ff4a5a', 0.55)}
      <TextPlane lines={[{text: 'KNOWING', color: '#04201e', size: 64}]} w={1.15} h={0.28} position={[-0.85, 3.45, 0]} bg={{color: '#3fe0d0', radius: 40}} />
      <TextPlane lines={[{text: 'CAUSING', color: '#2a0000', size: 64}]} w={1.15} h={0.28} position={[0.85, 3.45, 0]} bg={{color: '#ff6a5a', radius: 40}} />
    </group>
  );
};

/** Farmyard at golden hour: house, fence, well. */
export const Farmyard: React.FC<{children?: React.ReactNode}> = ({children}) => (
  <>
    <House position={[-1.2, 0, -3.2]} rotY={0.25} />
    {Array.from({length: 9}, (_, i) => (
      <group key={i} position={[1.2 + i * 0.7, 0, -1.2 - i * 0.25]}>
        <mesh position={[0, 0.45, 0]}><boxGeometry args={[0.1, 0.9, 0.1]} /><meshStandardMaterial color="#8a5a32" /></mesh>
        {i < 8 && <mesh position={[0.35, 0.6, -0.12]} rotation={[0, 0.34, 0]}><boxGeometry args={[0.75, 0.07, 0.05]} /><meshStandardMaterial color="#a8703a" /></mesh>}
        {i < 8 && <mesh position={[0.35, 0.3, -0.12]} rotation={[0, 0.34, 0]}><boxGeometry args={[0.75, 0.07, 0.05]} /><meshStandardMaterial color="#a8703a" /></mesh>}
      </group>
    ))}
    <group position={[2.4, 0, -4.2]}>
      <mesh position={[0, 0.35, 0]}><cylinderGeometry args={[0.45, 0.5, 0.7, 16]} /><meshStandardMaterial color="#9a9088" flatShading /></mesh>
      {[-0.4, 0.4].map((x) => <mesh key={x} position={[x, 1.0, 0]}><boxGeometry args={[0.06, 1.0, 0.06]} /><meshStandardMaterial color="#6b4426" /></mesh>)}
      <mesh position={[0, 1.55, 0]} rotation={[0, 0, 0]} scale={[0.6, 0.3, 0.45]}><cylinderGeometry args={[1, 1, 1.9, 3]} /><meshStandardMaterial color="#a8442a" flatShading /></mesh>
    </group>
    {children}
  </>
);

/** Warm nursery interior: wall with window, cradle. */
export const Nursery: React.FC<{children?: React.ReactNode}> = ({children}) => {
  const frame = useCurrentFrame();
  return (
    <>
      <color attach="background" args={['#2a160c']} />
      <ambientLight intensity={0.55} color="#ffd8b0" />
      <pointLight position={[1.5, 2.6, 2]} intensity={9} color="#ffcf90" distance={9} />
      <mesh position={[0, 2, -1.6]}><planeGeometry args={[10, 5]} /><meshStandardMaterial color="#c9824a" /></mesh>
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[10, 10]} /><meshStandardMaterial color="#7a4a26" /></mesh>
      {/* window with dawn sky */}
      <group position={[-1.2, 2.3, -1.55]}>
        <mesh><planeGeometry args={[1.3, 1.5]} /><meshBasicMaterial color="#ffc890" /></mesh>
        <mesh position={[0, 0, 0.02]}><boxGeometry args={[1.4, 0.06, 0.04]} /><meshStandardMaterial color="#5a3018" /></mesh>
        <mesh position={[0, 0, 0.02]}><boxGeometry args={[0.06, 1.6, 0.04]} /><meshStandardMaterial color="#5a3018" /></mesh>
        <Glow position={[0, 0, 0.1]} size={3} color="#ffd8a0" opacity={0.4} />
      </group>
      {/* cradle */}
      <group position={[1.4, 0, -0.6]} rotation={[0, 0, Math.sin(frame / 18) * 0.06]}>
        <mesh position={[0, 0.45, 0]} scale={[1, 0.6, 0.65]}><sphereGeometry args={[0.55, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} /><meshStandardMaterial color="#e8c08a" side={THREE.DoubleSide} /></mesh>
        <mesh position={[0, 0.12, 0]}><torusGeometry args={[0.45, 0.04, 8, 24, Math.PI]} /><meshStandardMaterial color="#8a5a32" /></mesh>
      </group>
      {children}
    </>
  );
};

/** Clouds parting over a hill, light pouring down. */
export const CloudsPart: React.FC<{t: number}> = ({t}) => {
  const r = rng(5);
  const puffs = useMemo(() => Array.from({length: 14}, () => [r() * 4 + 1, r() * 1.5, r() * 1.2 + 0.8]), []);
  const open = -0.4 + t * 3.6;
  return (
    <group position={[0, 5.2, -4]}>
      {puffs.map(([x, y, s], i) => (
        <mesh key={i} position={[(i % 2 ? 1 : -1) * (x * 0.55 + open), y, (i % 3) * 0.4]} scale={[s * 1.3, s * 0.8, s * 0.8]}>
          <sphereGeometry args={[1, 16, 12]} />
          <meshStandardMaterial color="#fff0f6" emissive="#ffd8e8" emissiveIntensity={0.3} />
        </mesh>
      ))}
      <Glow position={[0, 1, -2]} size={10 * (0.4 + t)} color="#fff2c8" opacity={0.7} />
    </group>
  );
};

/** Night bridge with lanterns over the river. */
export const Bridge: React.FC = () => (
  <group>
    <mesh position={[0, 0.25, 0]} rotation={[0, 0, 0]}><boxGeometry args={[1.6, 0.12, 8]} /><meshStandardMaterial color="#8a5a32" /></mesh>
    {[-0.75, 0.75].map((x) => (
      <group key={x}>
        <mesh position={[x, 0.75, 0]}><boxGeometry args={[0.06, 0.06, 8]} /><meshStandardMaterial color="#6b4426" /></mesh>
        {[-3.5, -1.5, 0.5, 2.5].map((z) => (
          <group key={z} position={[x, 0, z]}>
            <mesh position={[0, 0.5, 0]}><boxGeometry args={[0.08, 0.6, 0.08]} /><meshStandardMaterial color="#6b4426" /></mesh>
            {z % 2 === 0 || z === -1.5 ? (
              <>
                <mesh position={[0, 1.05, 0]}><boxGeometry args={[0.14, 0.18, 0.14]} /><meshBasicMaterial color="#ffcf7a" toneMapped={false} /></mesh>
                <Glow position={[0, 1.05, 0]} size={0.9} color="#ffb860" opacity={0.8} />
              </>
            ) : null}
          </group>
        ))}
      </group>
    ))}
    <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[30, 3.2]} /><meshStandardMaterial color="#1a4aa0" emissive="#0a2a70" emissiveIntensity={0.4} /></mesh>
  </group>
);

/** Open birdcage with a small bird that can fly out and back. */
export const Birdcage: React.FC<{position?: number[]; door?: number}> = ({position = [0, 0, 0], door = 1}) => (
  <group position={position as any}>
    {Array.from({length: 14}, (_, i) => {
      const a = (i / 14) * Math.PI * 2;
      if (door > 0.5 && (i === 0 || i === 1)) return null;
      return <mesh key={i} position={[Math.sin(a) * 0.45, 0.6, Math.cos(a) * 0.45]}><cylinderGeometry args={[0.012, 0.012, 1.2, 6]} /><meshStandardMaterial color="#e8c060" metalness={0.6} roughness={0.3} /></mesh>;
    })}
    <mesh position={[0, 1.2, 0]}><sphereGeometry args={[0.46, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#e8c060" metalness={0.6} roughness={0.3} wireframe /></mesh>
    <mesh position={[0, 0, 0]}><cylinderGeometry args={[0.5, 0.5, 0.06, 24]} /><meshStandardMaterial color="#c8a040" metalness={0.6} roughness={0.3} /></mesh>
    <mesh position={[0, 0.5, 0]}><cylinderGeometry args={[0.012, 0.012, 0.8, 6]} /><meshStandardMaterial color="#8a5a32" /></mesh>
    {door > 0 && <mesh position={[0.18, 0.6, 0.48]} rotation={[0, -door * 1.4, 0]}><planeGeometry args={[0.3, 0.9]} /><meshStandardMaterial color="#e8c060" wireframe side={THREE.DoubleSide} /></mesh>}
  </group>
);

export const Bird: React.FC<{position: number[]; flap?: boolean; color?: string}> = ({position, flap = true, color = '#ffd23a'}) => {
  const frame = useCurrentFrame();
  const wing = flap ? Math.sin(frame * 0.9) * 0.9 : 0.1;
  return (
    <group position={position as any}>
      <mesh scale={[1, 0.85, 1.3]}><sphereGeometry args={[0.13, 14, 10]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.35} /></mesh>
      <mesh position={[0, 0.1, 0.13]}><sphereGeometry args={[0.08, 12, 10]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.35} /></mesh>
      <mesh position={[0, 0.09, 0.23]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.03, 0.08, 8]} /><meshStandardMaterial color="#ff8a2a" /></mesh>
      <mesh position={[0.03, 0.13, 0.19]}><sphereGeometry args={[0.015, 6, 6]} /><meshBasicMaterial color="#111" /></mesh>
      <mesh position={[-0.03, 0.13, 0.19]}><sphereGeometry args={[0.015, 6, 6]} /><meshBasicMaterial color="#111" /></mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.1, 0.02, 0]} rotation={[0, 0, s * wing]}><boxGeometry args={[0.22, 0.02, 0.14]} /><meshStandardMaterial color="#ffb020" /></mesh>
      ))}
      <Glow size={0.6} color={color} opacity={0.4} />
    </group>
  );
};

/** Cliff: a path on a rock plateau that runs straight to a broken edge over a deep drop. */
export const Cliff: React.FC = () => (
  <>
    <Sky2 />
    <fog attach="fog" args={['#f0b080', 25, 90]} />
    <hemisphereLight args={['#ffd8b0', '#3a2010', 0.7]} />
    <directionalLight position={[4, 8, 4]} intensity={1.6} color="#ffd0a0" />
    {/* near plateau */}
    <mesh position={[0, -2.5, 1.5]}><boxGeometry args={[8, 5, 8]} /><meshStandardMaterial color="#9a6a42" flatShading /></mesh>
    <mesh position={[0, 0.01, 1.5]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[8, 8]} /><meshStandardMaterial color="#5e9a2a" /></mesh>
    <mesh position={[0, 0.02, 1.8]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.9, 7.4]} /><meshStandardMaterial color="#d8b07a" /></mesh>
    {/* broken bridge planks hanging over the edge */}
    {[0, 1, 2].map((i) => (
      <mesh key={i} position={[0, -0.05 - i * 0.12, -2.7 - i * 0.45]} rotation={[0.25 + i * 0.25, 0, (i - 1) * 0.12]}><boxGeometry args={[0.9, 0.08, 0.4]} /><meshStandardMaterial color="#8a5a32" /></mesh>
    ))}
    {/* far plateau, unreachable */}
    <mesh position={[0, -2.5, -14.5]}><boxGeometry args={[10, 5, 8]} /><meshStandardMaterial color="#9a6a42" flatShading /></mesh>
    <mesh position={[0, 0.01, -14]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[10, 8]} /><meshStandardMaterial color="#5e9a2a" /></mesh>
    <mesh position={[0, 0.02, -11]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.9, 2]} /><meshStandardMaterial color="#d8b07a" /></mesh>
    {/* the drop */}
    <mesh position={[0, -8, -6.5]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[40, 8]} /><meshBasicMaterial color="#140806" fog={false} /></mesh>
    <mesh position={[0, -5, -2.52]}><planeGeometry args={[8, 10]} /><meshStandardMaterial color="#6a4228" /></mesh>
  </>
);

const Sky2: React.FC = () => {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: {top: {value: new THREE.Color('#4a5ad8')}, bottom: {value: new THREE.Color('#ff9a5a')}},
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = clamp(vP.y*1.6+0.25,0.0,1.0); gl_FragColor = vec4(mix(bottom, top, h),1.0); }',
  }), []);
  return <mesh material={mat}><sphereGeometry args={[150, 32, 16]} /></mesh>;
};
