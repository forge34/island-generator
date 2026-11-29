import { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Sky } from '@react-three/drei';
import {
  CAMERA_FAR,
  CAMERA_FOV,
  CAMERA_NEAR,
  DEFAULT_ROCK_COUNT,
  DEFAULT_TREE_COUNT,
  HEIGHT_SCALE,
  WORLD_SIZE,
} from '../../renderers/three/constants';
import { generateScatter } from '../../renderers/three/scatter';
import type { Island } from '../../types';
import { CameraRig } from './CameraRig';
import { Rocks } from './Rocks';
import { TerrainMesh } from './TerrainMesh';
import { Vegetation } from './Vegetation';
import { WaterPlane } from './WaterPlane';

/**
 * The 3D viewport. Declarative scene: lights, procedural sky, terrain and
 * water. Camera movement is handled by OrbitControls plus CameraRig.
 */
export function Scene3D({ island }: { island: Island }) {
  const waterY = island.seaLevel * HEIGHT_SCALE;
  const scatter = useMemo(
    () =>
      generateScatter(island, {
        trees: DEFAULT_TREE_COUNT,
        rocks: DEFAULT_ROCK_COUNT,
      }),
    [island],
  );

  return (
    <Canvas
      dpr={[1, 2]}
      camera={{
        fov: CAMERA_FOV,
        near: CAMERA_NEAR,
        far: CAMERA_FAR,
        position: [WORLD_SIZE * 0.46, WORLD_SIZE * 0.38, WORLD_SIZE * 0.64],
      }}
      gl={{ antialias: true }}
    >
      <color attach="background" args={['#d3e2ec']} />
      <fog attach="fog" args={['#d3e2ec', WORLD_SIZE * 1.5, WORLD_SIZE * 3.8]} />

      <Sky
        sunPosition={[0.7, 0.3, 1]}
        turbidity={3.5}
        rayleigh={1.6}
        mieCoefficient={0.005}
        mieDirectionalG={0.8}
      />
      <hemisphereLight args={['#cfe6ff', '#20303a', 0.7]} />
      <directionalLight
        position={[WORLD_SIZE * 0.6, WORLD_SIZE * 0.9, WORLD_SIZE * 0.3]}
        intensity={2}
        color="#fff3e0"
      />

      <TerrainMesh island={island} />
      <Vegetation scatter={scatter} />
      <Rocks items={scatter.rocks} />
      <WaterPlane seaLevel={island.seaLevel} />

      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        target={[0, waterY, 0]}
        minDistance={12}
        maxDistance={WORLD_SIZE * 1.6}
        maxPolarAngle={Math.PI * 0.48}
      />
      <CameraRig />
    </Canvas>
  );
}
