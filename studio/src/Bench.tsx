import React from 'react';
import {AbsoluteFill} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Grade} from './ui/Grade';
import {Cam, Char, Terrain, Tree, Mountains, River, Sheep, Sky, DayLights, QMark, P, Motes} from './three/kit';

export const Bench: React.FC = () => (
  <AbsoluteFill style={{background: '#000'}}>
    <ThreeCanvas width={576} height={1024} camera={{fov: 40, position: [0, 2, 6]}} gl={{antialias: true}}>
      <Cam from={[0, 1.9, 3.6]} to={[0, 3.2, 8.5]} look={[0, 1.4, 0]} lookTo={[0, 1.2, -4]} fov={42} />
      <Sky top="#7fb7ef" bottom="#f6d9a8" />
      <fog attach="fog" args={['#f2dcb2', 18, 70]} />
      <DayLights />
      <Terrain />
      <Mountains />
      <River />
      <Tree position={[-3.2, 0, -3]} />
      <Tree position={[4, 0, -9]} scale={1.3} />
      <Sheep position={[2.5, 0, -2]} />
      <Sheep position={[3.2, 0, -2.6]} rotY={1} />
      <Char position={[-0.45, 0, 0]} tag="ADAM" robe="#8a5a32" beard rotY={0.15} expr="neutral" bob={0} />
      <Char position={[0.45, 0, 0]} tag="EVE" robe="#2f8a5a" hair="long" skin={P.skinC} rotY={-0.15} expr="smile" bob={1} tagColor="#ffd9c2" />
      <QMark position={[0, 3.4, -2]} />
      <Motes area={[8, 4, 6]} />

    </ThreeCanvas>
    <Grade />
  </AbsoluteFill>
);
