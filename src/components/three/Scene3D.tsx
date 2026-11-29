import { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import {
  CAMERA_FAR,
  CAMERA_FOV,
  CAMERA_NEAR,
  HEIGHT_SCALE,
  WORLD_SIZE,
} from '../../renderers/three/constants';
import { generateScatter } from '../../renderers/three/scatter';
import {
  DEFAULT_CAMERA_MODE,
  DEFAULT_QUALITY,
  QUALITY_SETTINGS,
  type CameraMode,
  type Island,
  type Quality,
} from '../../types';
import { CameraRig } from './CameraRig';
import { Lighting } from './Lighting';
import { PostFX } from './PostFX';
import { Rocks } from './Rocks';
import { TerrainMesh } from './TerrainMesh';
import { Vegetation } from './Vegetation';
import { Water } from './Water';

interface Scene3DProps {
  island: Island;
  quality?: Quality;
  mode?: CameraMode;
}

/** The 3D viewport: declarative scene with procedural terrain and props. */
export function Scene3D({
  island,
  quality = DEFAULT_QUALITY,
  mode = DEFAULT_CAMERA_MODE,
}: Scene3DProps) {
  const settings = QUALITY_SETTINGS[quality];
  const waterY = island.seaLevel * HEIGHT_SCALE;

  const scatter = useMemo(
    () =>
      generateScatter(island, {
        trees: settings.trees,
        rocks: settings.rocks,
      }),
    [island, settings.trees, settings.rocks],
  );

  return (
    <Canvas
      shadows={{ type: THREE.PCFShadowMap }}
      dpr={settings.dpr}
      camera={{
        fov: CAMERA_FOV,
        near: CAMERA_NEAR,
        far: CAMERA_FAR,
        position: [WORLD_SIZE * 0.85, WORLD_SIZE * 0.3, WORLD_SIZE * 0.58],
      }}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1,
      }}
    >
      <Lighting shadowMapSize={settings.shadowMapSize} />

      <TerrainMesh island={island} segments={settings.segments} />
      <Vegetation scatter={scatter} />
      <Rocks items={scatter.rocks} />
      <Water island={island} />

      <OrbitControls
        makeDefault
        enabled={mode === 'orbit'}
        enableDamping
        dampingFactor={0.08}
        target={[0, waterY + 8, 0]}
        minDistance={20}
        maxDistance={WORLD_SIZE * 2.2}
        maxPolarAngle={Math.PI * 0.48}
      />
      <CameraRig island={island} mode={mode} scatter={scatter} />

      {settings.postFx && <PostFX ssao={settings.ssao} />}
    </Canvas>
  );
}
