import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { Sky } from '@react-three/drei';
import * as THREE from 'three';
import {
  FOG_COLOR,
  FOG_FAR,
  FOG_NEAR,
  SUN_DIRECTION,
  WORLD_SIZE,
} from '../../renderers/three/constants';

const SUN = new THREE.Vector3(...SUN_DIRECTION).normalize();

/**
 * Generate an image-based lighting probe from a procedural gradient sky.
 * No HDR file is downloaded, so shareable links work offline.
 */
function SkyEnvironment() {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const environmentScene = new THREE.Scene();

    const geometry = new THREE.SphereGeometry(200, 32, 16);
    const material = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        uZenith: { value: new THREE.Color('#446fae') },
        uHorizon: { value: new THREE.Color(FOG_COLOR) },
        uSun: { value: SUN.clone() },
      },
      vertexShader: `
        varying vec3 vDirection;
        void main() {
          vDirection = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uZenith;
        uniform vec3 uHorizon;
        uniform vec3 uSun;
        varying vec3 vDirection;
        void main() {
          vec3 direction = normalize(vDirection);
          float gradient = smoothstep(-0.1, 0.65, direction.y);
          vec3 color = mix(uHorizon, uZenith, gradient);
          float alignment = max(dot(direction, uSun), 0.0);
          float disc = pow(alignment, 350.0) * 2.0;
          float glow = pow(alignment, 8.0) * 0.18;
          color += vec3(1.0, 0.68, 0.42) * (disc + glow);
          gl_FragColor = vec4(color, 1.0);
        }
      `,
    });

    const dome = new THREE.Mesh(geometry, material);
    environmentScene.add(dome);

    const target = pmrem.fromScene(environmentScene, 0.04);
    scene.environment = target.texture;
    scene.environmentIntensity = 0.42;

    return () => {
      scene.environment = null;
      target.dispose();
      geometry.dispose();
      material.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  return null;
}

interface LightingProps {
  /** Shadow map resolution; 0 disables shadows entirely. */
  shadowMapSize: number;
}

/** Sky, fog, sun and fill lighting for the 3D scene. */
export function Lighting({ shadowMapSize }: LightingProps) {
  const shadows = shadowMapSize > 0;
  const mapSize = shadowMapSize || 512;

  return (
    <>
      <color attach="background" args={[FOG_COLOR]} />
      <fog attach="fog" args={[FOG_COLOR, FOG_NEAR, FOG_FAR]} />

      <Sky
        sunPosition={[SUN.x * WORLD_SIZE, SUN.y * WORLD_SIZE, SUN.z * WORLD_SIZE]}
        turbidity={6}
        rayleigh={1.2}
        mieCoefficient={0.008}
        mieDirectionalG={0.88}
      />
      <SkyEnvironment />

      <hemisphereLight args={['#b9c9d8', '#2a241f', 0.4]} />
      <ambientLight intensity={0.13} color="#ffd2a8" />
      <directionalLight
        castShadow={shadows}
        position={[SUN.x * WORLD_SIZE, SUN.y * WORLD_SIZE, SUN.z * WORLD_SIZE]}
        intensity={2.2}
        color="#ffb070"
        shadow-mapSize={[mapSize, mapSize]}
        shadow-camera-left={-80}
        shadow-camera-right={80}
        shadow-camera-top={80}
        shadow-camera-bottom={-80}
        shadow-camera-near={1}
        shadow-camera-far={260}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
    </>
  );
}
