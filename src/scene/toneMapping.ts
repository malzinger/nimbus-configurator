import { ShaderChunk } from 'three'

/**
 * Catalogue colours have to look like their swatch, so everything below the
 * shoulder passes through untouched and only highlights are compressed. Same
 * shoulder as Khronos PBR Neutral, but without its toe, which crushes dark
 * lacquers to black.
 */
const PRODUCT_TONE_MAPPING = /* glsl */ `
vec3 CustomToneMapping( vec3 color ) {
  const float SHOULDER = 0.72;
  const float DESATURATION = 0.12;
  color *= toneMappingExposure;
  float peak = max( color.r, max( color.g, color.b ) );
  if ( peak < SHOULDER ) return color;
  float d = 1.0 - SHOULDER;
  float newPeak = 1.0 - d * d / ( peak + d - SHOULDER );
  color *= newPeak / peak;
  float g = 1.0 - 1.0 / ( DESATURATION * ( peak - newPeak ) + 1.0 );
  return mix( color, vec3( newPeak ), g );
}`

const PLACEHOLDER = 'vec3 CustomToneMapping( vec3 color ) { return color; }'

/** Has to run before the first material compiles. */
export function installToneMapping(): void {
  ShaderChunk.tonemapping_pars_fragment = ShaderChunk.tonemapping_pars_fragment.replace(
    PLACEHOLDER,
    PRODUCT_TONE_MAPPING,
  )
}
