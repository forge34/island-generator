import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { WORLD_SIZE } from '../../renderers/three/constants';

interface OrbitLike {
  target: THREE.Vector3;
  update: () => void;
}

/** Pan speed in units/second at the reference camera distance. Keeping it
 * proportional to view distance makes ground tracking feel the same whether
 * the camera is close or pulled back for a wide view. */
const PAN_SPEED = 30;
const PAN_REFERENCE_DISTANCE = WORLD_SIZE * 0.88;
const MIN_PAN_SPEED = 12;
const MAX_PAN_SPEED = 70;
const SPRINT_MULTIPLIER = 2.2;
const PAN_BOUNDS = WORLD_SIZE * 0.5;

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

/**
 * WASD panning on top of OrbitControls.
 *
 * Both the camera and the orbit target move together along the ground plane,
 * so orbiting still feels anchored to the island. Movement is clamped to the
 * map bounds and ignored while typing in a form field.
 */
export function CameraRig() {
  const camera = useThree((state) => state.camera);
  const controls = useThree((state) => state.controls) as unknown as OrbitLike | null;

  const pressed = useRef<Set<string>>(new Set());
  const forward = useRef(new THREE.Vector3());
  const right = useRef(new THREE.Vector3());
  const movement = useRef(new THREE.Vector3());
  const previousTarget = useRef(new THREE.Vector3());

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

  useFrame((_, delta) => {
    if (!controls) return;

    const keys = pressed.current;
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

    // Move the camera by the delta actually applied after clamping.
    movement.current.subVectors(controls.target, previousTarget.current);
    camera.position.add(movement.current);
    controls.update();
  });

  return null;
}
