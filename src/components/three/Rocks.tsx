import { useEffect, useMemo } from 'react';
import { createRockGeometry } from '../../renderers/three/propGeometry';
import type { ScatterItem } from '../../renderers/three/scatter';
import { InstancedProps } from './InstancedProps';

/** Instanced rocks scattered on cliffs, beaches and high ground. */
export function Rocks({ items }: { items: ScatterItem[] }) {
  const geometry = useMemo(() => createRockGeometry(), []);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return <InstancedProps items={items} geometry={geometry} />;
}
