import {
  Bloom,
  EffectComposer,
  SMAA,
  SSAO,
  Vignette,
} from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';

/**
 * Quality-gated post effects. Tone mapping stays on the Canvas renderer so
 * there is no double tone-mapping pass.
 */
export function PostFX({ ssao }: { ssao: boolean }) {
  return (
    <EffectComposer multisampling={0} enableNormalPass={ssao}>
      {ssao && (
        <SSAO
          blendFunction={BlendFunction.MULTIPLY}
          samples={16}
          radius={0.08}
          intensity={18}
          luminanceInfluence={0.5}
          color="black"
        />
      )}
      <Bloom intensity={0.25} luminanceThreshold={0.85} luminanceSmoothing={0.3} mipmapBlur />
      <SMAA />
      <Vignette offset={0.25} darkness={0.35} />
    </EffectComposer>
  );
}
