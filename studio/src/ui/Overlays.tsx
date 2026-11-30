import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, Easing} from 'remotion';

const clamp = {extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const};

/**
 * Bible verse: a glowing scroll that unrolls sideways from the center (our design;
 * the reference uses a flat parchment card on a desk).
 */
export const Verse: React.FC<{at: number; refText: string; text: string; top?: number; width?: number; out?: number}> = ({
  at, refText, text, top = 110, width = 470, out,
}) => {
  const frame = useCurrentFrame();
  const f = frame - at;
  if (f < 0) return null;
  const open = interpolate(f, [0, 14], [0.08, 1], {...clamp, easing: Easing.bezier(0.3, 0, 0.2, 1)});
  const txt = interpolate(f, [10, 22], [0, 1], clamp);
  const fade = out !== undefined ? interpolate(frame, [out - 6, out], [1, 0], clamp) : 1;
  const y = interpolate(f, [0, 14], [18, 0], clamp);
  return (
    <AbsoluteFill style={{alignItems: 'center', opacity: fade}}>
      <div style={{position: 'absolute', top: top + y, width, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        {/* teal aura */}
        <div style={{position: 'absolute', inset: -30, background: 'radial-gradient(ellipse at center, rgba(63,224,208,0.38), rgba(63,224,208,0) 70%)', filter: 'blur(6px)'}} />
        {/* left rod */}
        <Rod />
        <div
          style={{
            width: width * 0.86 * open, overflow: 'hidden', position: 'relative',
            background: 'linear-gradient(180deg,#fbeed3 0%,#f1d9ad 55%,#e6c58f 100%)',
            boxShadow: 'inset 0 0 26px rgba(120,70,20,0.45), 0 10px 30px rgba(0,0,0,0.45)',
            padding: '26px 0 22px', minHeight: 150,
          }}
        >
          <div style={{width: width * 0.86, padding: '0 34px', boxSizing: 'border-box', textAlign: 'center', opacity: txt}}>
            <div
              style={{
                display: 'inline-block', fontFamily: 'Rubik', fontWeight: 800, fontSize: 19, letterSpacing: 3,
                color: '#0d3b3a', background: '#7ff0e2', padding: '4px 14px', borderRadius: 999, marginBottom: 12,
              }}
            >
              {refText}
            </div>
            <div style={{fontFamily: 'LoraItalic', fontWeight: 600, fontSize: 29, lineHeight: 1.28, color: '#3b220f'}}>“{text}”</div>
          </div>
        </div>
        <Rod />
      </div>
    </AbsoluteFill>
  );
};

const Rod: React.FC = () => (
  <div style={{width: 20, height: 200, borderRadius: 10, background: 'linear-gradient(90deg,#5a2f14,#a8682e,#5a2f14)', boxShadow: '0 4px 10px rgba(0,0,0,0.5)', position: 'relative', zIndex: 2}}>
    <div style={{position: 'absolute', top: -10, left: -4, width: 28, height: 14, borderRadius: 7, background: '#ffcf6a'}} />
    <div style={{position: 'absolute', bottom: -10, left: -4, width: 28, height: 14, borderRadius: 7, background: '#ffcf6a'}} />
  </div>
);

/** Count-up stat panel (our design: frosted teal glass with ember numerals). */
export const Counter: React.FC<{at: number; from?: number; to: number; dur?: number; label: string; top?: number; suffix?: string; prefix?: string; value?: (f: number) => number}> = ({
  at, from = 0, to, dur = 24, label, top = 120, suffix = '', prefix = '', value,
}) => {
  const f = useCurrentFrame() - at;
  if (f < 0) return null;
  const s = interpolate(f, [0, 5, 8], [0.6, 1.08, 1], clamp);
  const v = value ? value(f + at) : Math.round(interpolate(f, [2, 2 + dur], [from, to], {...clamp, easing: Easing.out(Easing.cubic)}));
  return (
    <AbsoluteFill style={{alignItems: 'center'}}>
      <div
        style={{
          position: 'absolute', top, transform: `scale(${s})`, padding: '14px 34px 12px', borderRadius: 26,
          background: 'linear-gradient(180deg, rgba(20,40,60,0.78), rgba(10,18,40,0.86))', border: '3px solid #3fe0d0',
          boxShadow: '0 0 30px rgba(63,224,208,0.45)', textAlign: 'center',
        }}
      >
        <div style={{fontFamily: 'Rubik', fontWeight: 900, fontSize: 76, lineHeight: 1, color: '#ffb35a', textShadow: '0 0 18px rgba(255,138,61,0.8)'}}>
          {prefix}{v.toLocaleString('en-US')}{suffix}
        </div>
        <div style={{fontFamily: 'Rubik', fontWeight: 800, fontSize: 18, letterSpacing: 2.5, color: '#bff8f2', marginTop: 6}}>{label}</div>
      </div>
    </AbsoluteFill>
  );
};

/** Small floating tag (not a caption — a label on the scene, like the reference's labels). */
export const Tag: React.FC<{at: number; text: string; top?: number; color?: string; bg?: string}> = ({at, text, top = 140, color = '#2a1000', bg = '#ffc46b'}) => {
  const f = useCurrentFrame() - at;
  if (f < 0) return null;
  const s = interpolate(f, [0, 5, 8], [0.5, 1.1, 1], clamp);
  return (
    <AbsoluteFill style={{alignItems: 'center'}}>
      <div style={{position: 'absolute', top, transform: `scale(${s})`, fontFamily: 'Rubik', fontWeight: 900, fontSize: 40, letterSpacing: 2, color, background: bg, padding: '8px 26px', borderRadius: 999, boxShadow: '0 0 26px rgba(255,180,90,0.6)'}}>
        {text}
      </div>
    </AbsoluteFill>
  );
};

/** Quick white flash for hard reveals. */
export const Flash: React.FC<{at: number; len?: number; color?: string}> = ({at, len = 8, color = '#fff'}) => {
  const f = useCurrentFrame() - at;
  if (f < 0 || f > len) return null;
  return <AbsoluteFill style={{background: color, opacity: interpolate(f, [0, len], [0.7, 0])}} />;
};
