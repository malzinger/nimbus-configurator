import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import {
  Color,
  CustomBlending,
  DoubleSide,
  HalfFloatType,
  LinearFilter,
  MaxEquation,
  Mesh,
  OneFactor,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  type Scene as SceneType,
  type WebGLRenderer,
} from 'three'
import { FLOOR_Y } from './dimensions'
import { takeMoved } from './productMotion'

/** Part of the floor that can receive shadow: centre and half size in metres. */
const CENTER = new Vector2(0.05, -0.055)
const HALF_SIZE = 0.33
const RESOLUTION = 512

/**
 * Flattens the product onto the floor along the light. Red is plain coverage;
 * green and blue fade with the height of the occluder, so only parts close to
 * the floor write them.
 */
const PROJECT_VERTEX = /* glsl */ `
uniform vec2 uSlope;
uniform vec2 uCenter;
varying float vHeight;
void main() {
  vec4 world = modelMatrix * vec4( position, 1.0 );
  vHeight = world.y - ${FLOOR_Y.toFixed(5)};
  vec2 floorPoint = world.xz - uSlope * vHeight - uCenter;
  gl_Position = vec4( floorPoint / ${HALF_SIZE.toFixed(3)}, 0.0, 1.0 );
}`
const PROJECT_FRAGMENT = /* glsl */ `
uniform vec3 uMask;
varying float vHeight;
void main() {
  float height = max( vHeight, 0.0 );
  gl_FragColor = vec4( uMask * vec3( 1.0, exp( -height / 0.016 ), exp( -height / 0.05 ) ), 1.0 );
}`

const QUAD_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4( position.xy * 2.0, 0.0, 1.0 );
}`

/** One gaussian per channel: wide for the cast shadow, narrow for the contact. */
const BLUR_FRAGMENT = /* glsl */ `
uniform sampler2D uMap;
uniform vec2 uStep;
varying vec2 vUv;
const vec3 SIGMA = vec3( 7.5, 2.6, 11.0 );
void main() {
  vec3 sum = vec3( 0.0 );
  vec3 total = vec3( 0.0 );
  for ( int i = -16; i <= 16; i ++ ) {
    float offset = float( i ) * 1.5;
    vec3 weight = exp( -0.5 * offset * offset / ( SIGMA * SIGMA ) );
    sum += texture2D( uMap, vUv + uStep * offset ).rgb * weight;
    total += weight;
  }
  gl_FragColor = vec4( sum / total, 1.0 );
}`

const FLOOR_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`
const FLOOR_FRAGMENT = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uColor;
varying vec2 vUv;
void main() {
  vec3 shade = texture2D( uMap, vUv ).rgb;
  float light = ( 1.0 - 0.34 * shade.r ) * ( 1.0 - 0.42 * shade.g ) * ( 1.0 - 0.5 * shade.b );
  float noise = fract( sin( dot( gl_FragCoord.xy, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) - 0.5;
  gl_FragColor = vec4( uColor, clamp( 1.0 - light + noise / 180.0, 0.0, 1.0 ) );
  #include <colorspace_fragment>
}`

class ShadowPainter {
  readonly floor: Mesh
  private readonly paper: ShaderMaterial
  private readonly raw = new WebGLRenderTarget(RESOLUTION, RESOLUTION, {
    depthBuffer: false,
    minFilter: LinearFilter,
  })
  private readonly soft: readonly [WebGLRenderTarget, WebGLRenderTarget]
  private readonly project: ShaderMaterial
  private readonly blur: ShaderMaterial
  private readonly quad: Mesh
  private readonly stage = new Scene()
  /** Only used for culling; the projection itself happens in the vertex shader. */
  private readonly camera = new OrthographicCamera(-2, 2, 2, -2, 0, 4)
  private readonly clear = new Color()

  constructor(light: Vector3) {
    const target = () =>
      new WebGLRenderTarget(RESOLUTION, RESOLUTION, { depthBuffer: false, type: HalfFloatType })
    this.soft = [target(), target()]
    this.project = new ShaderMaterial({
      vertexShader: PROJECT_VERTEX,
      fragmentShader: PROJECT_FRAGMENT,
      uniforms: {
        uSlope: { value: new Vector2() },
        uCenter: { value: CENTER },
        uMask: { value: new Vector3() },
      },
      blending: CustomBlending,
      blendEquation: MaxEquation,
      blendSrc: OneFactor,
      blendDst: OneFactor,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      side: DoubleSide,
      userData: { slope: new Vector2(light.x / light.y, light.z / light.y) },
    })
    this.blur = new ShaderMaterial({
      vertexShader: QUAD_VERTEX,
      fragmentShader: BLUR_FRAGMENT,
      uniforms: { uMap: { value: null }, uStep: { value: new Vector2() } },
      depthTest: false,
      depthWrite: false,
    })
    this.paper = new ShaderMaterial({
      vertexShader: FLOOR_VERTEX,
      fragmentShader: FLOOR_FRAGMENT,
      uniforms: { uMap: { value: this.soft[1].texture }, uColor: { value: new Color() } },
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
    })
    this.floor = new Mesh(new PlaneGeometry(HALF_SIZE * 2, HALF_SIZE * 2), this.paper)
    this.floor.rotation.x = -Math.PI / 2
    // The projected image has +z pointing up, the plane has it pointing down.
    this.floor.scale.y = -1
    this.floor.position.set(CENTER.x, FLOOR_Y, CENTER.y)
    this.quad = new Mesh(new PlaneGeometry(1, 1), this.blur)
    this.quad.frustumCulled = false
    this.stage.add(this.quad)
    this.camera.position.y = 2
    this.camera.rotation.x = -Math.PI / 2
    this.camera.updateMatrixWorld()
  }

  setColor(hex: string): void {
    this.paper.uniforms.uColor!.value.set(hex)
  }

  paint(gl: WebGLRenderer, scene: SceneType): void {
    const { uSlope, uMask } = this.project.uniforms
    const { uMap, uStep } = this.blur.uniforms
    const shadowsUpdate = gl.shadowMap.needsUpdate
    const autoClear = gl.autoClear
    const alpha = gl.getClearAlpha()
    gl.getClearColor(this.clear)

    this.floor.visible = false
    scene.overrideMaterial = this.project
    gl.shadowMap.needsUpdate = false
    gl.setClearColor(0x000000, 0)
    gl.autoClear = false
    gl.setRenderTarget(this.raw)
    gl.clear()
    // Cast shadow along the key light, then the shade straight below the product.
    uSlope!.value.copy(this.project.userData.slope as Vector2)
    uMask!.value.set(1, 1, 0)
    gl.render(scene, this.camera)
    uSlope!.value.set(0, 0)
    uMask!.value.set(0, 0, 1)
    gl.render(scene, this.camera)
    scene.overrideMaterial = null

    uMap!.value = this.raw.texture
    uStep!.value.set(1 / RESOLUTION, 0)
    gl.setRenderTarget(this.soft[0])
    gl.render(this.stage, this.camera)
    uMap!.value = this.soft[0].texture
    uStep!.value.set(0, 1 / RESOLUTION)
    gl.setRenderTarget(this.soft[1])
    gl.render(this.stage, this.camera)

    gl.setRenderTarget(null)
    gl.setClearColor(this.clear, alpha)
    gl.autoClear = autoClear
    gl.shadowMap.needsUpdate = shadowsUpdate
    this.floor.visible = true
  }

  dispose(): void {
    this.raw.dispose()
    this.soft.forEach((target) => target.dispose())
    this.project.dispose()
    this.blur.dispose()
    this.paper.dispose()
    this.floor.geometry.dispose()
    this.quad.geometry.dispose()
  }
}

/** Self-shadowing of the product is refreshed together with the floor shadow. */
function refreshShadows(gl: WebGLRenderer, scene: SceneType, painter: ShadowPainter): void {
  gl.shadowMap.autoUpdate = false
  painter.paint(gl, scene)
  gl.shadowMap.needsUpdate = true
}

function stopShadows(gl: WebGLRenderer, painter: ShadowPainter): void {
  gl.shadowMap.autoUpdate = true
  painter.dispose()
}

/**
 * Area-light shadow without ray tracing: crisp where the product touches the
 * paper, soft and lighter where it is far above it.
 */
export function FloorShadow({ light, color }: { light: Vector3; color: string }) {
  const painter = useMemo(() => new ShadowPainter(light), [light])
  const gl = useThree((state) => state.gl)

  useEffect(() => painter.setColor(color), [painter, color])
  useEffect(() => () => stopShadows(gl, painter), [gl, painter])
  useFrame(({ gl: renderer, scene }) => {
    if (takeMoved()) refreshShadows(renderer, scene, painter)
  })

  return <primitive object={painter.floor} />
}
