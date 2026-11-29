import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { classifyBiome, sampleSlope } from '../../renderers/three/biomes';
import {
  CAMERA_FOV,
  HEIGHT_SCALE,
  WALK_FOV,
  WORLD_SIZE,
} from '../../renderers/three/constants';
import type { ScatterResult } from '../../renderers/three/scatter';
import { sampleHeight } from '../../renderers/three/terrain';
import { walkabilityAtWorld } from '../../terrain/walkability';
import type { CameraMode, Island } from '../../types';

interface OrbitLike {
  target: THREE.Vector3;
  update: () => void;
}

interface CameraRigProps {
  island: Island;
  mode: CameraMode;
  scatter: ScatterResult;
}

/** Units/second at the reference orbit distance. */
const PAN_SPEED = 30;
const PAN_REFERENCE_DISTANCE = WORLD_SIZE * 0.88;
const MIN_PAN_SPEED = 12;
const MAX_PAN_SPEED = 70;
const SPRINT_MULTIPLIER = 2.2;
const PAN_BOUNDS = WORLD_SIZE * 0.5;

/** Ground-level walking settings. */
const WALK_SPEED = 4.2;
const EYE_HEIGHT = 0.6;
const EYE_DAMP_RATE = 10;
const MOVE_DAMP_RATE = 6;
const MAX_PITCH = Math.PI * 0.48;
const LOOK_SENSITIVITY = 0.0022;
const SHORE_MARGIN = 0.015;
const WALK_SLOPE_LIMIT = 0.075;
const SPAWN_MARGIN = WORLD_SIZE * 0.4;

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

/** Ground must be above the waterline and gentle enough to stand on. */
function canStand(island: Island, x: number, z: number): boolean {
  if (Math.abs(x) > PAN_BOUNDS || Math.abs(z) > PAN_BOUNDS) return false;
  if (sampleHeight(island, x, z, WORLD_SIZE) <= island.seaLevel + SHORE_MARGIN) return false;
  return sampleSlope(island, x, z, WORLD_SIZE) <= WALK_SLOPE_LIMIT;
}

/**
 * Choose a deterministic starting point: the best walkable spot near the
 * centre, or the highest ground if no gentle spot exists for this sea level.
 */
function findSpawn(
  island: Island,
  scatter: ScatterResult,
): { x: number; z: number; facing: number } {
  const props = [...scatter.trees, ...scatter.rocks];
  const steps = 25;
  let bestX = 0;
  let bestZ = 0;
  let bestFacing = 0;
  let bestScore = -Infinity;
  let greenX = 0;
  let greenZ = 0;
  let greenFacing = 0;
  let greenScore = -Infinity;

  for (let iz = 0; iz < steps; iz++) {
    for (let ix = 0; ix < steps; ix++) {
      const x = -SPAWN_MARGIN + (ix / (steps - 1)) * SPAWN_MARGIN * 2;
      const z = -SPAWN_MARGIN + (iz / (steps - 1)) * SPAWN_MARGIN * 2;
      const height = sampleHeight(island, x, z, WORLD_SIZE);
      if (height <= island.seaLevel + SHORE_MARGIN) continue;
      if (sampleSlope(island, x, z, WORLD_SIZE) > WALK_SLOPE_LIMIT) continue;

      // Prefer a spot with open ground around it and a view inland.
      const radius = 12;
      let highestNeighbour = -Infinity;
      let lowestHeight = Infinity;
      for (let direction = 0; direction < 12; direction++) {
        const angle = (direction / 12) * Math.PI * 2;
        const neighbour = sampleHeight(
          island,
          x + Math.cos(angle) * radius,
          z + Math.sin(angle) * radius,
          WORLD_SIZE,
        );
        if (neighbour > highestNeighbour) highestNeighbour = neighbour;
        if (neighbour < lowestHeight) lowestHeight = neighbour;
      }
      if (highestNeighbour - height > 0.12 || height - lowestHeight < 0.05) continue;

      // Spawn in a clearing, not underneath a tree canopy or inside a rock.
      const crowded = props.some((prop) => {
        const dx = prop.x - x;
        const dz = prop.z - z;
        return dx * dx + dz * dz < 9;
      });
      if (crowded) continue;

      const walkability = walkabilityAtWorld(x, z, WORLD_SIZE, island.numericSeed);
      const biome = classifyBiome(island, x, z, WORLD_SIZE);
      const green = biome === 'grass' || biome === 'forest' ? 1 : 0;
      const centreBias = 1 - Math.hypot(x, z) / (WORLD_SIZE * 0.6);
      const score =
        walkability * 3 +
        height * 0.4 +
        centreBias * 0.5 +
        green * 1.2 -
        (highestNeighbour - height) * 3;
      if (score > bestScore) {
        bestScore = score;
        bestX = x;
        bestZ = z;
        bestFacing = Math.atan2(x, z);
      }
      if (green && score > greenScore) {
        greenScore = score;
        greenX = x;
        greenZ = z;
        greenFacing = Math.atan2(x, z);
      }
    }
  }

  if (greenScore > -Infinity) return { x: greenX, z: greenZ, facing: greenFacing };
  if (bestScore > -Infinity) return { x: bestX, z: bestZ, facing: bestFacing };

  let highest = -Infinity;
  for (let iz = 0; iz < steps; iz++) {
    for (let ix = 0; ix < steps; ix++) {
      const x = -PAN_BOUNDS + (ix / (steps - 1)) * PAN_BOUNDS * 2;
      const z = -PAN_BOUNDS + (iz / (steps - 1)) * PAN_BOUNDS * 2;
      const height = sampleHeight(island, x, z, WORLD_SIZE);
      if (height > highest) {
        highest = height;
        bestX = x;
        bestZ = z;
      }
    }
  }
  return { x: bestX, z: bestZ, facing: Math.atan2(bestX, bestZ) };
}

/**
 * Owns all camera input. In orbit mode WASD pans the orbit target; in walk
 * mode the camera is pinned to the terrain with game-style mouse look.
 */
export function CameraRig({ island, mode, scatter }: CameraRigProps) {
  const camera = useThree((state) => state.camera);
  const gl = useThree((state) => state.gl);
  const controls = useThree((state) => state.controls) as unknown as OrbitLike | null;

  const pressed = useRef<Set<string>>(new Set());
  const forward = useRef(new THREE.Vector3());
  const right = useRef(new THREE.Vector3());
  const movement = useRef(new THREE.Vector3());
  const previousTarget = useRef(new THREE.Vector3());

  const spawn = useMemo(() => findSpawn(island, scatter), [island, scatter]);
  const walkPosition = useRef(new THREE.Vector3());
  const walkVelocity = useRef(new THREE.Vector2());
  const yaw = useRef(0);
  const pitch = useRef(0);
  const pointerLocked = useRef(false);
  const orbitPose = useRef<{ position: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  const previousMode = useRef<CameraMode | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target)) return;
      pressed.current.add(event.code);
      if (event.code.startsWith('Arrow')) event.preventDefault();
    };
    const onKeyUp = (event: KeyboardEvent) => {
      pressed.current.delete(event.code);
    };
    const clear = () => pressed.current.clear();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clear);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clear);
    };
  }, []);

  // Pointer lock gives game-style mouse look; dragging is the fallback when
  // pointer lock is unavailable or declined.
  useEffect(() => {
    if (mode !== 'walk') return;
    const canvas = gl.domElement;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const requestLock = () => {
      if (document.pointerLockElement === canvas) return;
      try {
        const request = canvas.requestPointerLock as () => void | Promise<void>;
        const result = request.call(canvas);
        if (result && typeof result.catch === 'function') result.catch(() => undefined);
      } catch {
        // Drag-to-look still works.
      }
    };
    const onLockChange = () => {
      pointerLocked.current = document.pointerLockElement === canvas;
    };
    const onMouseMove = (event: MouseEvent) => {
      if (!pointerLocked.current) return;
      yaw.current -= event.movementX * LOOK_SENSITIVITY;
      pitch.current = THREE.MathUtils.clamp(
        pitch.current - event.movementY * LOOK_SENSITIVITY,
        -MAX_PITCH,
        MAX_PITCH,
      );
    };
    const onPointerDown = (event: PointerEvent) => {
      if (pointerLocked.current) return;
      dragging = true;
      lastX = event.clientX;
      lastY = event.clientY;
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!dragging || pointerLocked.current) return;
      yaw.current -= (event.clientX - lastX) * LOOK_SENSITIVITY;
      pitch.current = THREE.MathUtils.clamp(
        pitch.current - (event.clientY - lastY) * LOOK_SENSITIVITY,
        -MAX_PITCH,
        MAX_PITCH,
      );
      lastX = event.clientX;
      lastY = event.clientY;
    };
    const onPointerUp = () => {
      dragging = false;
    };

    canvas.addEventListener('click', requestLock);
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    document.addEventListener('pointerlockchange', onLockChange);
    document.addEventListener('mousemove', onMouseMove);

    return () => {
      canvas.removeEventListener('click', requestLock);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('pointerlockchange', onLockChange);
      document.removeEventListener('mousemove', onMouseMove);
      if (document.pointerLockElement === canvas) document.exitPointerLock();
      pointerLocked.current = false;
    };
  }, [mode, gl]);

  // Mode switches snap the pose instead of animating it: no easing wobble.
  useEffect(() => {
    if (previousMode.current === mode) return;

    if (mode === 'walk') {
      if (controls && !orbitPose.current) {
        orbitPose.current = {
          position: camera.position.clone(),
          target: controls.target.clone(),
        };
      }
      walkVelocity.current.set(0, 0);
      yaw.current = spawn.facing;
      pitch.current = 0.03;
      walkPosition.current.set(
        spawn.x,
        sampleHeight(island, spawn.x, spawn.z, WORLD_SIZE) * HEIGHT_SCALE + EYE_HEIGHT,
        spawn.z,
      );
      camera.position.copy(walkPosition.current);
      camera.rotation.set(pitch.current, yaw.current, 0, 'YXZ');
    } else {
      const pose = orbitPose.current;
      if (pose && controls) {
        camera.position.copy(pose.position);
        controls.target.copy(pose.target);
        controls.update();
      }
      orbitPose.current = null;
      if (document.pointerLockElement === gl.domElement) document.exitPointerLock();
    }

    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = mode === 'walk' ? WALK_FOV : CAMERA_FOV;
      camera.updateProjectionMatrix();
    }

    previousMode.current = mode;
  }, [mode, island, spawn, camera, controls, gl]);

  useFrame((_, delta) => {
    const keys = pressed.current;

    if (mode !== 'walk') {
      if (!controls) return;
      let advance = 0;
      let strafe = 0;
      if (keys.has('KeyW') || keys.has('ArrowUp')) advance += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) advance -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) strafe += 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) strafe -= 1;
      if (advance === 0 && strafe === 0) return;

      const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
      const viewDistance = camera.position.distanceTo(controls.target);
      const panSpeed = THREE.MathUtils.clamp(
        PAN_SPEED * (viewDistance / PAN_REFERENCE_DISTANCE),
        MIN_PAN_SPEED,
        MAX_PAN_SPEED,
      );
      const distance = panSpeed * (sprint ? SPRINT_MULTIPLIER : 1) * Math.min(delta, 0.1);

      camera.getWorldDirection(forward.current);
      forward.current.y = 0;
      if (forward.current.lengthSq() < 1e-6) return;
      forward.current.normalize();
      right.current.crossVectors(forward.current, camera.up).normalize();

      movement.current
        .set(0, 0, 0)
        .addScaledVector(forward.current, advance * distance)
        .addScaledVector(right.current, strafe * distance);

      previousTarget.current.copy(controls.target);
      controls.target.add(movement.current);
      controls.target.x = THREE.MathUtils.clamp(controls.target.x, -PAN_BOUNDS, PAN_BOUNDS);
      controls.target.z = THREE.MathUtils.clamp(controls.target.z, -PAN_BOUNDS, PAN_BOUNDS);

      movement.current.subVectors(controls.target, previousTarget.current);
      camera.position.add(movement.current);
      controls.update();
      return;
    }

    const dt = Math.min(delta, 0.05);
    let advance = 0;
    let strafe = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp')) advance += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) advance -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) strafe += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) strafe -= 1;

    const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
    const speed = WALK_SPEED * (sprint ? SPRINT_MULTIPLIER : 1);
    const sinYaw = Math.sin(yaw.current);
    const cosYaw = Math.cos(yaw.current);
    // First-order velocity filter gives weight to starting and stopping
    // without spring overshoot or camera bob.
    walkVelocity.current.x = THREE.MathUtils.damp(
      walkVelocity.current.x,
      (-sinYaw * advance + cosYaw * strafe) * speed,
      MOVE_DAMP_RATE,
      dt,
    );
    walkVelocity.current.y = THREE.MathUtils.damp(
      walkVelocity.current.y,
      (-cosYaw * advance - sinYaw * strafe) * speed,
      MOVE_DAMP_RATE,
      dt,
    );
    if (Math.abs(walkVelocity.current.x) < 1e-4) walkVelocity.current.x = 0;
    if (Math.abs(walkVelocity.current.y) < 1e-4) walkVelocity.current.y = 0;

    const dx = walkVelocity.current.x * dt;
    const dz = walkVelocity.current.y * dt;
    const nextX = THREE.MathUtils.clamp(walkPosition.current.x + dx, -PAN_BOUNDS, PAN_BOUNDS);
    const nextZ = THREE.MathUtils.clamp(walkPosition.current.z + dz, -PAN_BOUNDS, PAN_BOUNDS);

    if (canStand(island, nextX, nextZ)) {
      walkPosition.current.x = nextX;
      walkPosition.current.z = nextZ;
    } else {
      if (canStand(island, nextX, walkPosition.current.z)) {
        walkPosition.current.x = nextX;
      } else {
        walkVelocity.current.x = 0;
      }
      if (canStand(island, walkPosition.current.x, nextZ)) {
        walkPosition.current.z = nextZ;
      } else {
        walkVelocity.current.y = 0;
      }
    }

    // First-order filter only: it cannot overshoot, so ground following stays
    // smooth without head bob or slope-driven camera tilt.
    const groundY =
      sampleHeight(island, walkPosition.current.x, walkPosition.current.z, WORLD_SIZE) *
      HEIGHT_SCALE;
    walkPosition.current.y = THREE.MathUtils.damp(
      walkPosition.current.y,
      groundY + EYE_HEIGHT,
      EYE_DAMP_RATE,
      dt,
    );
    camera.position.copy(walkPosition.current);
    camera.rotation.set(pitch.current, yaw.current, 0, 'YXZ');
  });

  return null;
}
