import { useEffect, useMemo } from 'react';
import { createTreeGeometry } from '../../renderers/three/propGeometry';
import type { ScatterResult } from '../../renderers/three/scatter';
import { InstancedProps } from './InstancedProps';

/** Instanced conifer and broadleaf forests. */
export function Vegetation({ scatter }: { scatter: ScatterResult }) {
  const conifers = useMemo(
    () => scatter.trees.filter((item) => item.kind === 'conifer'),
    [scatter],
  );
  const broadleaf = useMemo(
    () => scatter.trees.filter((item) => item.kind === 'broadleaf'),
    [scatter],
  );

  const coniferGeometry = useMemo(() => createTreeGeometry('conifer'), []);
  const broadleafGeometry = useMemo(() => createTreeGeometry('broadleaf'), []);

  useEffect(
    () => () => {
      coniferGeometry.dispose();
      broadleafGeometry.dispose();
    },
    [coniferGeometry, broadleafGeometry],
  );

  return (
    <>
      <InstancedProps items={conifers} geometry={coniferGeometry} />
      <InstancedProps items={broadleaf} geometry={broadleafGeometry} />
    </>
  );
}
