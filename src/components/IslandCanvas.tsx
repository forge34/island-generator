import { useEffect, type RefObject } from 'react';
import { renderHeightmap } from '../renderers/canvas2d';
import type { Island } from '../types';

interface IslandCanvasProps {
  island: Island;
  canvasRef: RefObject<HTMLCanvasElement | null>;
}

/**
 * Canvas rendering stays imperative: React owns the element, but the
 * heightmap is painted directly into it whenever the island changes.
 */
export function IslandCanvas({ island, canvasRef }: IslandCanvasProps) {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderHeightmap(canvas, island);
  }, [island, canvasRef]);

  return <canvas ref={canvasRef} className="island" />;
}
