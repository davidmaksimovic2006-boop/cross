import React, {useLayoutEffect, useMemo} from 'react';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {interpolate, Easing, useCurrentFrame, useVideoConfig} from 'remotion';

// ---------- palette (our own: ember/amber warmth with a teal-cyan accent) ----------
export const P = {
  skinA: '#8a5634',
  skinB: '#6e4127',
  skinC: '#a46b43',
  hair: '#2a1a12',
  grass: '#7da844',
  grassDark: '#5c8a33',
  hill: '#9bb556',
  dirt: '#b98a4e',
  river: '#3fa9d6',
  mountain: '#8d8fa8',
  ember: '#ff8a3d',
  amber: '#ffc46b',
  teal: '#3fe0d0',
  cyan: '#8ff4ff',
  night: '#0d1030',
  plum: '#2a1530',
  blood: '#d23a2a',
  cream: '#fff3e2',
};

// ---------- helpers ----------
export const ease = Easing.bezier(0.45, 0, 0.25, 1);
export const lerp3 = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t) as [number, number, number];

/** Duration of the current shot (useVideoConfig() inside a Sequence returns the whole video's length). */
export const ShotDur = React.createContext<number | null>(null);
/** Camera distance multiplier (used to reframe the same scene for a vertical 9:16 frame). */
export const CamK = React.createContext(1);
export const useShotT = () => {
  const frame = useCurrentFrame();
  const cfg = useVideoConfig();
  const durationInFrames = React.useContext(ShotDur) ?? cfg.durationInFrames;
  return {frame, dur: durationInFrames, t: Math.min(1, frame / Math.max(1, durationInFrames - 1))};
};

export const prog = (frame: number, a: number, b: number) =>
  interpolate(frame, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});

/** Deterministic camera: moves from `from` to `to` over the shot, looking from `look` to `lookTo`. */
export const Cam: React.FC<{
  from: number[]; to?: number[]; look?: number[]; lookTo?: number[]; fov?: number; fovTo?: number; shake?: number; orbit?: number;
}> = ({from, to, look = [0, 1, 0], lookTo, fov = 40, fovTo, shake = 0, orbit = 0.18}) => {
  const {camera} = useThree();
  const camK = React.useContext(CamK);
  const {t, frame} = useShotT();
  const k = ease(t);
  useLayoutEffect(() => {
    const l0 = lerp3(look, lookTo ?? look, k);
    const travel = Math.hypot(...(to ?? from).map((v, i) => v - from[i]));
    const st = 1;
    const p0 = lerp3(from, to ?? from, st * k - (st - 1) / 2);
    // slight orbit around the look point for constant parallax (reference camera is never still)
    const ang = orbit * (k - 0.5);
    const dx = p0[0] - l0[0], dz = p0[2] - l0[2];
    const pr = [l0[0] + dx * Math.cos(ang) - dz * Math.sin(ang), p0[1], l0[2] + dx * Math.sin(ang) + dz * Math.cos(ang)];
    const p = pr.map((v, i) => l0[i] + (v - l0[i]) * camK);
    const s = shake ? [Math.sin(frame * 1.7) * shake, Math.cos(frame * 2.3) * shake, 0] : [0, 0, 0];
    camera.position.set(p[0] + s[0], p[1] + s[1], p[2]);
    const l = lerp3(look, lookTo ?? look, k);
    camera.lookAt(l[0], l[1], l[2]);
    const c = camera as THREE.PerspectiveCamera;
    c.fov = fov + ((fovTo ?? fov) - fov) * k;
    c.updateProjectionMatrix();
  });
  return null;
};

/** Soft additive glow halo (replaces post-process bloom, which does not render headless). */
let _glowTex: THREE.Texture | null = null;
const glowTex = () => {
  if (_glowTex) return _glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  _glowTex = new THREE.CanvasTexture(c);
  return _glowTex;
};
export const Glow: React.FC<{position?: number[]; size?: number; color?: string; opacity?: number}> = ({position = [0, 0, 0], size = 2, color = P.amber, opacity = 0.8}) => (
  <sprite position={position as any} scale={[size, size, size]}>
    <spriteMaterial map={glowTex()} color={color} transparent opacity={opacity} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
  </sprite>
);

/** Seeded random. */
export const rng = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

// ---------- text textures (canvas) ----------
export const textTexture = (
  lines: {text: string; font: string; color: string; size: number}[],
  w: number, h: number, bg?: {color: string; radius: number; border?: string},
) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  if (bg) {
    g.fillStyle = bg.color;
    g.beginPath(); (g as any).roundRect(4, 4, w - 8, h - 8, bg.radius); g.fill();
    if (bg.border) {g.lineWidth = 6; g.strokeStyle = bg.border; g.stroke();}
  }
  const total = lines.reduce((s, l) => s + l.size * 1.15, 0);
  let y = (h - total) / 2;
  for (const l of lines) {
    let size = l.size;
    g.font = `${l.font}`.replace('{s}', `${size}px`);
    const maxW = (bg ? w - 2 * Math.min(bg.radius, h * 0.4) - 16 : w - 12);
    const mw = g.measureText(l.text).width;
    if (mw > maxW) { size = Math.floor(size * maxW / mw); g.font = `${l.font}`.replace('{s}', `${size}px`); }
    g.fillStyle = l.color; g.textAlign = 'center'; g.textBaseline = 'top';
    g.fillText(l.text, w / 2, y + (l.size - size) / 2 + l.size * 0.08);
    y += l.size * 1.15;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
};

export const TextPlane: React.FC<{
  lines: {text: string; font?: string; color?: string; size?: number}[];
  w?: number; h?: number; px?: number; bg?: {color: string; radius: number; border?: string};
  position?: number[]; rotation?: number[]; scale?: number; glow?: boolean; opacity?: number;
}> = ({lines, w = 2, h = 1, px = 256, bg, position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, glow, opacity = 1}) => {
  const key = JSON.stringify([lines, w, h, bg]);
  const tex = useMemo(
    () => textTexture(lines.map((l) => ({text: l.text, font: l.font ?? '800 {s} Rubik', color: l.color ?? '#fff', size: l.size ?? 80})), Math.round(w * px), Math.round(h * px), bg),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  );
  return (
    <mesh position={position as any} rotation={rotation as any} scale={scale}>
      <planeGeometry args={[w, h]} />
      <meshBasicMaterial map={tex} transparent opacity={opacity} toneMapped={!glow} depthWrite={false} />
    </mesh>
  );
};

// ---------- characters ----------
export type Expr = 'neutral' | 'smile' | 'worried' | 'sad' | 'shock' | 'smirk' | 'angry';
export type Gesture = 'none' | 'wave' | 'point' | 'armsUp' | 'headHands' | 'open' | 'shrug' | 'hold' | 'fist';

/** Clean, evenly-lit material: self-fill keeps faces/robes from going muddy in shadow (reference look). */
export const FillCtx = React.createContext(1);
const CM: React.FC<{color: string; fill?: number; rough?: number; side?: THREE.Side}> = ({color, fill = 0.38, rough = 0.75, side}) => {
  const k = React.useContext(FillCtx);
  return <meshStandardMaterial color={color} emissive={color} emissiveIntensity={fill * k} roughness={rough} metalness={0} side={side} />;
};

export const Char: React.FC<{
  position?: number[]; rotY?: number; scale?: number;
  skin?: string; robe?: string; sash?: string; hair?: 'short' | 'long' | 'bald' | 'cap'; hairColor?: string; beard?: boolean;
  tag?: string; tagColor?: string; expr?: Expr; look?: number; armL?: number; armR?: number; sweat?: boolean;
  bob?: number; baby?: boolean; headTilt?: number; blink?: boolean; glasses?: boolean; glow?: number;
  walk?: number; gesture?: Gesture; gestureT?: number; fall?: number; jump?: number; fillK?: number;
}> = ({
  position = [0, 0, 0], rotY = 0, scale = 1, skin = P.skinA, robe = '#7a4b2a', sash, hair = 'short', hairColor = P.hair, beard,
  tag, tagColor = '#f5e6c8', expr = 'neutral', look = 0, armL = 0.25, armR = -0.25, sweat, bob = 0, baby, headTilt = 0, blink, glasses, glow = 0,
  walk = 0, gesture = 'none', gestureT = 1, fall = 0, jump = 0, fillK = 1,
}) => {
  const FK = React.useContext(FillCtx) * fillK;
  const frame = useCurrentFrame();
  const ph = frame * 0.32 * Math.max(1, walk) + bob * 2;          // walk phase
  const stride = Math.min(1, walk);
  const step = Math.sin(ph) * 0.55 * stride;
  const hop = jump > 0 ? Math.abs(Math.sin(frame / 6 + bob)) * 0.25 * jump : 0;
  const breathe = Math.sin(frame / 14 + bob * 3) * 0.015 + Math.abs(Math.sin(ph)) * 0.06 * stride + hop;
  const blinkNow = blink !== false && (frame + 40 + Math.round(bob * 37)) % 97 < 3;
  const brow: Record<Expr, [number, number, number]> = {
    neutral: [0, 0, 0], smile: [0.05, 0.1, -0.1], worried: [0.04, 0.35, -0.35], sad: [0, 0.3, -0.3],
    shock: [0.1, 0.05, -0.05], smirk: [0.0, -0.15, 0.25], angry: [-0.03, -0.4, 0.4],
  };
  const [by, bl, br] = brow[expr];
  const mouth: Record<Expr, {s: number; arc: number; rot: number; o?: boolean}> = {
    neutral: {s: 0.06, arc: 0.6, rot: Math.PI * 1.2}, smile: {s: 0.1, arc: 2.6, rot: Math.PI * 1.08 + 0.15},
    worried: {s: 0.07, arc: 2.2, rot: Math.PI * 0.08 + 0.4}, sad: {s: 0.08, arc: 2.4, rot: 0.38},
    shock: {s: 0.07, arc: 6.28, rot: 0, o: true}, smirk: {s: 0.08, arc: 1.6, rot: Math.PI * 1.25},
    angry: {s: 0.08, arc: 1.8, rot: 0.6},
  };
  const m = mouth[expr];
  const tagTex = useMemo(
    () => (tag ? textTexture([{text: tag, font: '800 {s} Rubik', color: '#2b1a12', size: 70}], 360, 120, {color: tagColor, radius: 56, border: '#2b1a12'}) : null),
    [tag, tagColor],
  );
  // arm angles: [z, x] per side (z: outward/up, x: forward)
  const g = Math.max(0, Math.min(1, gestureT));
  const sway = (s: number) => Math.sin(frame / 13 + s + bob) * 0.09;
  const base = (s: number, a: number): [number, number] => [a + s * 0.35 + sway(s), Math.sin(frame / 23 + s + bob) * 0.12 - s * step * 0.8 * 0];
  const armPose = (s: number, a: number): [number, number] => {
    const [bz, bx] = base(s, a);
    const walkSwing = -Math.sin(ph) * 0.6 * stride * s;              // opposite to legs
    let tz = bz, tx = bx + walkSwing;
    const right = s > 0;
    switch (gesture) {
      case 'wave': if (right) { tz = 2.5 + Math.sin(frame / 3) * 0.35; tx = 0; } break;
      case 'point': if (right) { tz = 0.5; tx = -1.45; } break;
      case 'armsUp': tz = s * 2.55 + Math.sin(frame / 5 + s) * 0.12; tx = 0; break;
      case 'headHands': tz = s * 2.25; tx = -0.55; break;
      case 'open': tz = s * 1.25 + Math.sin(frame / 10) * 0.05; tx = -0.35; break;
      case 'shrug': tz = s * 1.0; tx = -0.6; break;
      case 'hold': tz = s * 0.55; tx = -1.0 + Math.sin(frame / 9) * 0.12; break;
      case 'fist': if (right) { tz = 2.2 + Math.sin(frame / 2.5) * 0.25; tx = -0.4; } break;
    }
    return [bz + (tz - bz) * g, bx + walkSwing + (tx - bx - walkSwing) * g];
  };
  const fallRot = -Math.PI / 2 * Math.min(1, fall);
  return (
    <FillCtx.Provider value={FK}>
    <group position={position as any} rotation={[0, rotY, 0]} scale={scale}>
      <group position={[0, breathe, -0.0]} rotation={[fallRot, 0, 0]}>
        {/* legs (swing when walking) */}
        {[-0.14, 0.14].map((x, i) => (
          <group key={x} position={[x, 0.44, 0]} rotation={[(i ? 1 : -1) * step, 0, 0]}>
            <mesh position={[0, -0.22, 0]}><cylinderGeometry args={[0.03, 0.03, 0.44, 6]} /><CM color="#3a2416" fill={0.15} /></mesh>
            <mesh position={[0, -0.42, 0.04]}><sphereGeometry args={[0.07, 10, 8]} /><CM color="#3a2416" fill={0.15} /></mesh>
          </group>
        ))}
        {/* robe body */}
        <mesh position={[0, 0.78, 0]}>
          <cylinderGeometry args={[0.24, 0.36, 0.78, 20]} />
          <CM color={robe} fill={0.26} />
        </mesh>
        {sash && (
          <mesh position={[0, 0.8, 0.0]} rotation={[0, 0, 0.75]}>
            <torusGeometry args={[0.3, 0.035, 6, 24, Math.PI * 0.55]} />
            <CM color={sash} />
          </mesh>
        )}
        {/* belt (our detail) */}
        <mesh position={[0, 0.66, 0]}><torusGeometry args={[0.305, 0.025, 6, 24]} /><CM color="#3b2414" fill={0.2} /></mesh>
        {/* arms */}
        {[[-1, armL], [1, armR]].map(([side, a]) => {
          const [z, x] = armPose(side, a);
          return (
            <group key={side} position={[0.27 * side, 1.08, 0]} rotation={[x, 0, z]}>
              <mesh position={[0, -0.25, 0]}><cylinderGeometry args={[0.028, 0.028, 0.5, 6]} /><CM color="#3a2416" fill={0.15} /></mesh>
              <mesh position={[0, -0.52, 0]}><sphereGeometry args={[0.06, 12, 10]} /><CM color={skin} fill={0.42} /></mesh>
            </group>
          );
        })}
        {baby && (
          <group position={[0, 0.98, 0.32]} rotation={[0, 0, 0.25 + Math.sin(frame / 10) * 0.12]}>
            <mesh><capsuleGeometry args={[0.13, 0.32, 6, 12]} /><CM color="#fbf3e6" fill={0.35} /></mesh>
            <mesh position={[0.05, 0.27, 0.02]}><sphereGeometry args={[0.11, 14, 12]} /><CM color={P.skinC} fill={0.42} /></mesh>
          </group>
        )}
        {/* neck + head */}
        <mesh position={[0, 1.22, 0]}><cylinderGeometry args={[0.04, 0.05, 0.12, 8]} /><CM color={skin} fill={0.42} /></mesh>
        <group position={[0, 1.62, 0]} rotation={[Math.sin(frame / 17 + bob) * 0.05, look + Math.sin(frame / 29 + bob * 2) * 0.08, headTilt + Math.sin(frame / 21 + bob) * 0.04 + Math.sin(ph) * 0.05 * stride]}>
          <mesh><sphereGeometry args={[0.43, 40, 30]} /><CM color={skin} fill={0.36} rough={0.55} /></mesh>
          {hair === 'short' && (
            <mesh position={[0, 0.12, -0.04]} rotation={[-0.35, 0, 0]}><sphereGeometry args={[0.44, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.42]} /><CM color={hairColor} fill={0.25} /></mesh>
          )}
          {hair === 'long' && (
            <>
              <mesh position={[0, 0.06, -0.06]} rotation={[-0.2, 0, 0]}><sphereGeometry args={[0.46, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5]} /><CM color={hairColor} fill={0.25} /></mesh>
              <mesh position={[0, -0.18, -0.16]}><cylinderGeometry args={[0.4, 0.34, 0.6, 18, 1, true, Math.PI * 0.55, Math.PI * 0.9]} /><CM color={hairColor} fill={0.25} side={THREE.DoubleSide} /></mesh>
            </>
          )}
          {hair === 'cap' && (
            <mesh position={[0, 0.2, 0]}><sphereGeometry args={[0.45, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.32]} /><CM color="#efe6d6" /></mesh>
          )}
          {beard && (
            <mesh position={[0, -0.16, 0.06]} rotation={[0.25, 0, 0]}><sphereGeometry args={[0.4, 24, 14, Math.PI * 1.15, Math.PI * 0.7, Math.PI * 0.45, Math.PI * 0.4]} /><CM color={hairColor} fill={0.25} side={THREE.DoubleSide} /></mesh>
          )}
          {/* eyes */}
          {[-0.15, 0.15].map((x) => (
            <group key={x} position={[x, 0.05, 0.37]}>
              <mesh scale={[1, blinkNow ? 0.12 : expr === 'shock' ? 1.25 : 1, 0.6]}><sphereGeometry args={[0.085, 16, 12]} /><meshBasicMaterial color="#fffaf2" /></mesh>
              {!blinkNow && <mesh position={[0, 0, 0.05]}><sphereGeometry args={[0.042, 12, 10]} /><meshBasicMaterial color="#1a0f0a" /></mesh>}
              {!blinkNow && <mesh position={[0.015, 0.02, 0.085]}><sphereGeometry args={[0.012, 6, 6]} /><meshBasicMaterial color="#ffffff" /></mesh>}
              <mesh position={[0, 0.13 + by, 0.02]} rotation={[0, 0, x < 0 ? bl : br]}><boxGeometry args={[0.15, 0.03, 0.03]} /><meshBasicMaterial color="#1f130c" /></mesh>
            </group>
          ))}
          {/* mouth */}
          <mesh position={[0, -0.14, 0.4]} rotation={[0, 0, m.rot]}>
            {m.o ? <circleGeometry args={[m.s, 16]} /> : <torusGeometry args={[m.s, 0.016, 6, 16, m.arc]} />}
            <meshBasicMaterial color="#3a120c" side={THREE.DoubleSide} />
          </mesh>
          {/* cheeks (our detail) */}
          {[-0.25, 0.25].map((x) => (
            <mesh key={x} position={[x, -0.06, 0.33]}><circleGeometry args={[0.055, 12]} /><meshBasicMaterial color="#e0705a" transparent opacity={0.4} /></mesh>
          ))}
          {glasses && [-0.15, 0.15].map((x) => (
            <mesh key={'g' + x} position={[x, 0.05, 0.42]}><torusGeometry args={[0.1, 0.014, 6, 20]} /><meshBasicMaterial color="#1b1b22" /></mesh>
          ))}
          {sweat && (
            <mesh position={[0.36, 0.18, 0.18]} scale={[0.6, 1, 0.6]}><sphereGeometry args={[0.06, 10, 8]} /><meshBasicMaterial color="#bfe9ff" /></mesh>
          )}
        </group>
        {tagTex && (
          <mesh position={[0, 0.98, 0.34]} rotation={[-0.08, 0, 0]}>
            <planeGeometry args={[0.36, 0.12]} />
            <meshBasicMaterial map={tagTex} transparent />
          </mesh>
        )}
      </group>
      {glow > 0 && <Glow position={[0, 1.2, -0.3]} size={3.2} color={P.amber} opacity={0.55 * glow} />}
    </group>
    </FillCtx.Provider>
  );
};

// ---------- environment ----------
export const Terrain: React.FC<{color?: string; size?: number; seed?: number; amp?: number; position?: number[]}> = ({
  color = P.grass, size = 80, seed = 3, amp = 1.4, position = [0, 0, 0],
}) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(size, size, 60, 60);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const d = Math.sqrt(x * x + z * z);
      const flat = Math.min(1, Math.max(0, (d - 6) / 10));
      const y = (Math.sin(x * 0.21 + seed) * Math.cos(z * 0.17 + seed * 2) + Math.sin(x * 0.07 - z * 0.05 + seed) * 1.6) * amp * flat;
      pos.setY(i, y);
    }
    g.computeVertexNormals();
    return g;
  }, [size, seed, amp]);
  return (
    <mesh geometry={geo} position={position as any} receiveShadow>
      <meshStandardMaterial color={color} flatShading roughness={0.95} />
    </mesh>
  );
};

export const Tree: React.FC<{position?: number[]; scale?: number; color?: string; trunk?: string; fruit?: boolean; sway?: number}> = ({
  position = [0, 0, 0], scale = 1, color = '#4f8a2e', trunk = '#6b4426', fruit, sway = 0,
}) => {
  const frame = useCurrentFrame();
  return (
    <group position={position as any} scale={scale} rotation={[0, 0, Math.sin(frame / 30 + sway) * 0.015]}>
      <mesh position={[0, 0.8, 0]}><cylinderGeometry args={[0.12, 0.2, 1.6, 7]} /><meshStandardMaterial color={trunk} flatShading /></mesh>
      <mesh position={[0, 2.0, 0]}><icosahedronGeometry args={[1, 0]} /><meshStandardMaterial color={color} flatShading /></mesh>
      <mesh position={[0.55, 1.7, 0.2]}><icosahedronGeometry args={[0.65, 0]} /><meshStandardMaterial color={color} flatShading /></mesh>
      <mesh position={[-0.5, 1.75, -0.1]}><icosahedronGeometry args={[0.7, 0]} /><meshStandardMaterial color={color} flatShading /></mesh>
      {fruit && [[0.5, 2.1, 0.6], [-0.4, 1.6, 0.6], [0.1, 2.5, 0.7], [-0.7, 2.2, 0.3], [0.8, 1.6, 0.4]].map((p, i) => (
        <mesh key={i} position={p as any}><sphereGeometry args={[0.1, 10, 8]} /><meshStandardMaterial color="#e0402f" emissive="#a01e10" emissiveIntensity={0.3} /></mesh>
      ))}
    </group>
  );
};

export const Pine: React.FC<{position?: number[]; scale?: number; color?: string}> = ({position = [0, 0, 0], scale = 1, color = '#2f6b3a'}) => (
  <group position={position as any} scale={scale}>
    <mesh position={[0, 0.4, 0]}><cylinderGeometry args={[0.08, 0.12, 0.8, 6]} /><meshStandardMaterial color="#5a3a22" /></mesh>
    {[0, 1, 2].map((i) => (
      <mesh key={i} position={[0, 1 + i * 0.55, 0]}><coneGeometry args={[0.8 - i * 0.2, 0.9, 7]} /><meshStandardMaterial color={color} flatShading /></mesh>
    ))}
  </group>
);

export const Mountains: React.FC<{z?: number; color?: string; snow?: boolean; scale?: number}> = ({z = -75, color = '#7d86a8', snow = true, scale = 1.4}) => (
  <group position={[0, -1, z]} scale={scale}>
    {[[-22, 14, 9], [-8, 18, 11], [8, 15, 10], [24, 12, 8], [0, 10, 14]].map(([x, h, r], i) => (
      <group key={i} position={[x, 0, -i * 2]}>
        <mesh position={[0, h / 2, 0]}><coneGeometry args={[r, h, 5]} /><meshStandardMaterial color={color} flatShading /></mesh>
        {snow && <mesh position={[0, h * 0.85, 0]}><coneGeometry args={[r * 0.3, h * 0.3, 5]} /><meshStandardMaterial color="#f2f0f6" flatShading /></mesh>}
      </group>
    ))}
  </group>
);

export const River: React.FC<{z?: number; width?: number; color?: string}> = ({z = -6, width = 1.6, color = P.river}) => {
  const frame = useCurrentFrame();
  const geo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = -40; i <= 40; i += 2) pts.push(new THREE.Vector3(i, 0.06, z + Math.sin(i * 0.15) * 2.5));
    const curve = new THREE.CatmullRomCurve3(pts);
    const shape = new THREE.Shape([new THREE.Vector2(-width / 2, 0), new THREE.Vector2(width / 2, 0), new THREE.Vector2(width / 2, 0.01), new THREE.Vector2(-width / 2, 0.01)]);
    return new THREE.ExtrudeGeometry(shape, {steps: 120, extrudePath: curve});
  }, [z, width]);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.15 + Math.sin(frame / 10) * 0.03} roughness={0.2} metalness={0.1} />
    </mesh>
  );
};

export const Sheep: React.FC<{position?: number[]; rotY?: number}> = ({position = [0, 0, 0], rotY = 0}) => {
  const frame = useCurrentFrame();
  return (
    <group position={position as any} rotation={[0, rotY, 0]} scale={0.5}>
      <mesh position={[0, 0.55 + Math.abs(Math.sin(frame / 9 + position[0])) * 0.02, 0]}><icosahedronGeometry args={[0.45, 1]} /><meshStandardMaterial color="#f4f1ea" flatShading /></mesh>
      <mesh position={[0.45, 0.6, 0]}><sphereGeometry args={[0.18, 10, 8]} /><meshStandardMaterial color="#2c2420" /></mesh>
      {[[-0.2, -0.15], [0.2, -0.15], [-0.2, 0.15], [0.2, 0.15]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.15, z]}><cylinderGeometry args={[0.04, 0.04, 0.3, 5]} /><meshStandardMaterial color="#2c2420" /></mesh>
      ))}
    </group>
  );
};

export const Rocks: React.FC<{position?: number[]; n?: number; seed?: number; color?: string}> = ({position = [0, 0, 0], n = 5, seed = 1, color = '#8c8a8f'}) => {
  const r = rng(seed);
  const items = Array.from({length: n}, () => [r() * 1.6 - 0.8, r() * 0.8 - 0.4, 0.2 + r() * 0.25]);
  return (
    <group position={position as any}>
      {items.map(([x, z, s], i) => (
        <mesh key={i} position={[x, s * 0.6, z]}><dodecahedronGeometry args={[s, 0]} /><meshStandardMaterial color={color} flatShading /></mesh>
      ))}
    </group>
  );
};

/** Glowing question-mark lantern (our take on the reference's "?" glow). */
export const QMark: React.FC<{position?: number[]; scale?: number; appear?: number; color?: string}> = ({position = [0, 3, 0], scale = 1, appear = 1, color = P.teal}) => {
  const frame = useCurrentFrame();
  const s = scale * appear * (1 + Math.sin(frame / 8) * 0.04);
  return (
    <group position={position as any} scale={s}>
      <TextPlane lines={[{text: '?', font: '900 {s} Rubik', color: '#e9fffd', size: 200}]} w={1.2} h={1.4} px={220} glow />
      <Glow position={[0, 0, -0.1]} size={2.6} color={color} opacity={0.7} />
    </group>
  );
};

export const Sky: React.FC<{top: string; bottom: string}> = ({top, bottom}) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false,
        uniforms: {top: {value: new THREE.Color(top)}, bottom: {value: new THREE.Color(bottom)}},
        vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
        fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = clamp(vP.y*1.6+0.25,0.0,1.0); gl_FragColor = vec4(mix(bottom, top, h),1.0); }',
      }),
    [top, bottom],
  );
  return <mesh material={mat}><sphereGeometry args={[200, 32, 16]} /></mesh>;
};

export const Stars: React.FC<{n?: number; radius?: number; color?: string; size?: number}> = ({n = 600, radius = 60, color = '#ffffff', size = 0.18}) => {
  const geo = useMemo(() => {
    const r = rng(11);
    const pts = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const th = r() * Math.PI * 2, ph = Math.acos(2 * r() - 1);
      pts.set([radius * Math.sin(ph) * Math.cos(th), radius * Math.cos(ph), radius * Math.sin(ph) * Math.sin(th)], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    return g;
  }, [n, radius]);
  return <points geometry={geo}><pointsMaterial color={color} size={size} sizeAttenuation toneMapped={false} fog={false} /></points>;
};

/** Floating dust/firefly motes. */
export const Motes: React.FC<{n?: number; area?: number[]; color?: string; size?: number; seed?: number; z?: number}> = ({n = 40, area = [10, 5, 6], color = P.amber, size = 0.025, seed = 5, z = -2}) => {
  const frame = useCurrentFrame();
  const r = rng(seed);
  const base = useMemo(() => Array.from({length: n}, () => [r() - 0.5, r(), r() - 0.5, r() * 6.28]), [n]);
  return (
    <group>
      {base.map(([x, y, rz, ph], i) => (
        <mesh key={i} position={[x * area[0], (y * area[1] + frame * 0.004) % area[1], rz * area[2] + z + Math.sin(frame / 40 + ph) * 0.2]}>
          <sphereGeometry args={[size, 6, 6]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};

/** Standard daylight rig. */
export const DayLights: React.FC<{warm?: string; intensity?: number; sky?: string; ground?: string}> = ({warm = '#fff1d6', intensity = 2.2, sky = '#cfe6ff', ground = '#6b5a3a'}) => (
  <>
    <hemisphereLight args={[sky, ground, 1.1]} />
    <directionalLight position={[6, 10, 6]} intensity={intensity} color={warm} />
    <ambientLight intensity={0.25} />
  </>
);
