import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  FOG_COLOR,
  FOG_FAR,
  FOG_NEAR,
  HEIGHT_SCALE,
  SUN_DIRECTION,
  WATER_PLANE_SIZE,
  WORLD_SIZE,
} from '../../renderers/three/constants';
import { createHeightTexture } from '../../renderers/three/heightTexture';
import { createRippleTexture } from '../../renderers/three/textures';
import type { Island } from '../../types';

/**
 * Procedural water.
 *
 * A depth texture built from the island heightmap drives shallow-water colour
 * and a shoreline foam band. Ripples come from a generated normal map, the
 * sky reflection is a Fresnel blend, and the surface has gentle Gerstner-style
 * swell. No external textures or reflection passes are needed.
 */

const vertexShader = /* glsl */ `
  uniform float uTime;

  varying vec3 vWorldPosition;
  varying vec3 vViewDirection;

  void main() {
    vec3 displaced = position;

    float wave1 = sin(dot(position.xz, normalize(vec2(1.0, 0.35))) * 0.32 + uTime * 0.7) * 0.16;
    float wave2 = sin(dot(position.xz, normalize(vec2(-0.45, 1.0))) * 0.52 + uTime * 1.05) * 0.08;
    float wave3 = sin(dot(position.xz, normalize(vec2(0.7, -0.8))) * 0.9 + uTime * 1.5) * 0.035;
    displaced.y += wave1 + wave2 + wave3;

    vec4 world = modelMatrix * vec4(displaced, 1.0);
    vWorldPosition = world.xyz;
    vViewDirection = normalize(cameraPosition - world.xyz);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const fragmentShader = /* glsl */ `
  #include <common>

  uniform sampler2D uHeightMap;
  uniform sampler2D uRippleMap;
  uniform float uTime;
  uniform float uSeaLevel;
  uniform float uWorldSize;
  uniform vec3 uSunDirection;
  uniform vec3 uDeepColor;
  uniform vec3 uShallowColor;
  uniform vec3 uFoamColor;
  uniform vec3 uSkyColor;
  uniform float uFogNear;
  uniform float uFogFar;

  varying vec3 vWorldPosition;
  varying vec3 vViewDirection;

  void main() {
    vec2 rawUv = vWorldPosition.xz / uWorldSize + 0.5;
    vec2 mapUv = clamp(rawUv, 0.0, 1.0);
    float terrainHeight = texture2D(uHeightMap, mapUv).r;
    // Past the island tile the clamped edge height would otherwise keep the
    // water discarded and expose the dark seabed at the horizon. Treat all
    // off-map positions as deep ocean instead.
    float outside = max(max(-rawUv.x, rawUv.x - 1.0), max(-rawUv.y, rawUv.y - 1.0));
    terrainHeight = mix(terrainHeight, -0.5, step(0.0, outside));
    float depth = uSeaLevel - terrainHeight;
    if (depth < -0.004) discard;

    vec2 rippleUv1 = vWorldPosition.xz * 0.055 + vec2(uTime * 0.011, uTime * 0.007);
    vec2 rippleUv2 = vWorldPosition.xz * 0.11 - vec2(uTime * 0.008, uTime * 0.013);
    vec3 ripple1 = texture2D(uRippleMap, rippleUv1).rgb * 2.0 - 1.0;
    vec3 ripple2 = texture2D(uRippleMap, rippleUv2).rgb * 2.0 - 1.0;
    vec3 normal = normalize(vec3(ripple1.x + ripple2.x, 3.2, ripple1.y + ripple2.y));

    float shallow = 1.0 - smoothstep(0.01, 0.22, max(depth, 0.0));
    vec3 color = mix(uDeepColor, uShallowColor, shallow);

    float viewDot = max(dot(normalize(vViewDirection), normal), 0.0);
    float fresnel = pow(1.0 - viewDot, 3.0);
    color = mix(color, uSkyColor, fresnel * 0.72);

    vec3 halfVector = normalize(uSunDirection + normalize(vViewDirection));
    float specular = pow(max(dot(normal, halfVector), 0.0), 80.0);
    color += vec3(1.0, 0.82, 0.62) * specular * 0.7;

    float foam = 1.0 - smoothstep(0.0, 0.03, max(depth, 0.0));
    color = mix(color, uFoamColor, foam * 0.8);

    float distanceToCamera = length(cameraPosition - vWorldPosition);
    float fogFactor = smoothstep(uFogNear, uFogFar, distanceToCamera);
    color = mix(color, uSkyColor, fogFactor);

    // Fully fogged water becomes opaque sky colour so the horizon has no seam
    // against the background (the dark seabed must not bleed through).
    float alpha = mix(mix(0.82, 0.98, fresnel), 1.0, fogFactor);
    gl_FragColor = vec4(color, alpha);

    // The procedural sky/background is not tone mapped, so skip tone mapping
    // here too: fogged water then resolves to exactly FOG_COLOR at the horizon.
    #include <colorspace_fragment>
  }
`;

export function Water({ island }: { island: Island }) {
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const time = useRef(0);

  const heightTexture = useMemo(() => createHeightTexture(island), [island]);
  const rippleTexture = useMemo(() => createRippleTexture(), []);
  const geometry = useMemo(() => {
    const plane = new THREE.PlaneGeometry(WATER_PLANE_SIZE, WATER_PLANE_SIZE, 256, 256);
    plane.rotateX(-Math.PI / 2);
    return plane;
  }, []);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uHeightMap: { value: heightTexture },
      uRippleMap: { value: rippleTexture },
      uSeaLevel: { value: island.seaLevel },
      uWorldSize: { value: WORLD_SIZE },
      uSunDirection: { value: new THREE.Vector3(...SUN_DIRECTION).normalize() },
      uDeepColor: { value: new THREE.Color('#0b3350') },
      uShallowColor: { value: new THREE.Color('#3a9ab0') },
      uFoamColor: { value: new THREE.Color('#dff3f6') },
      uSkyColor: { value: new THREE.Color(FOG_COLOR) },
      uFogNear: { value: FOG_NEAR },
      uFogFar: { value: FOG_FAR },
    }),
    // Recreate only when the shared textures change; sea level is updated below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rippleTexture],
  );

  useEffect(() => {
    uniforms.uHeightMap.value = heightTexture;
    uniforms.uSeaLevel.value = island.seaLevel;
  }, [uniforms, heightTexture, island.seaLevel]);

  useEffect(
    () => () => {
      heightTexture.dispose();
    },
    [heightTexture],
  );

  useEffect(
    () => () => {
      rippleTexture.dispose();
      geometry.dispose();
    },
    [rippleTexture, geometry],
  );

  useFrame((_, delta) => {
    time.current += Math.min(delta, 0.1);
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = time.current;
    }
  });

  return (
    <>
      {/* Extends the seabed past the terrain tile so deep water never shows
          the edge of the map through its transparency. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[WATER_PLANE_SIZE, WATER_PLANE_SIZE]} />
        <meshStandardMaterial color="#0b2436" roughness={1} />
      </mesh>

      <mesh geometry={geometry} position={[0, island.seaLevel * HEIGHT_SCALE, 0]} renderOrder={2}>
        <shaderMaterial
          ref={materialRef}
          uniforms={uniforms}
          vertexShader={vertexShader}
          fragmentShader={fragmentShader}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </>
  );
}
