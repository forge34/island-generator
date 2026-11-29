import { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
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
import { Lighting } from './Lighting';
import { Rocks } from './Rocks';
import { TerrainMesh } from './TerrainMesh';
import { Vegetation } from './Vegetation';
import { WaterPlane } from './WaterPlane';

/** The 3D viewport: declarative scene with procedural terrain and props. */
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
      shadows="soft"
      dpr={[1, 2]}
      camera={{
        fov: CAMERA_FOV,
        near: CAMERA_NEAR,
        far: CAMERA_FAR,
        position: [WORLD_SIZE * 0.46, WORLD_SIZE * 0.38, WORLD_SIZE * 0.64],
      }}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1,
      }}
    >
      <Lighting shadowMapSize={2048} />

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
