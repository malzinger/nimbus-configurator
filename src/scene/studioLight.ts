import {
  BackSide,
  Color,
  Mesh,
  MeshBasicMaterial,
  PMREMGenerator,
  PlaneGeometry,
  Scene,
  SphereGeometry,
  type Texture,
  type WebGLRenderer,
  type WebGLRenderTarget,
} from 'three'
import type { StudioSet } from '../config/sets'
import { createFloorFalloff, createSoftboxTexture } from './textures'

interface Panel {
  readonly position: readonly [number, number, number]
  readonly size: readonly [number, number]
  readonly intensity: number
  readonly color?: string
}

/**
 * Softboxes around the product, seen from the camera at +z. Long strips draw
 * the clean lines on metal and lacquer.
 */
const PANELS: readonly Panel[] = [
  // overhead bank, slightly in front
  { position: [0.1, 3, 0.8], size: [4.6, 2.8], intensity: 7.5 },
  // key strip, front left
  { position: [-2.5, 1.1, 1.9], size: [1.3, 3.6], intensity: 11, color: '#fffaf2' },
  // broad fill around the camera, opens up the surfaces that face it
  { position: [1.2, 0.95, 3], size: [3, 2.2], intensity: 2.7, color: '#f6f8ff' },
  // rim lights from behind
  { position: [-2.4, 0.9, -2.2], size: [0.9, 3.4], intensity: 9, color: '#eef3ff' },
  { position: [2.7, 1, -1.2], size: [0.9, 3.4], intensity: 10 },
]
const GREY = new Color('#b4b4b4')

/**
 * Bakes the light setup into one environment map per studio set. The maps are
 * kept, so changing the shell colour costs nothing at the moment of the click.
 */
export class StudioLight {
  private readonly scene = new Scene()
  private readonly softbox = createSoftboxTexture()
  private readonly falloff = createFloorFalloff()
  private readonly plane = new PlaneGeometry(1, 1)
  private readonly sphere = new SphereGeometry(8, 32, 16)
  private readonly wall = new MeshBasicMaterial({ side: BackSide, toneMapped: false })
  // Straight below the product lies its own shadow; the paper brightens around it.
  private readonly floor = new MeshBasicMaterial({ toneMapped: false, map: this.falloff })
  private readonly panels: MeshBasicMaterial[] = []
  private readonly baked = new Map<StudioSet, WebGLRenderTarget>()
  private readonly generator: PMREMGenerator

  constructor(gl: WebGLRenderer) {
    this.generator = new PMREMGenerator(gl)
    this.scene.add(new Mesh(this.sphere, this.wall))
    const ground = new Mesh(this.plane, this.floor)
    ground.rotation.x = -Math.PI / 2
    ground.position.y = -1.1
    ground.scale.set(9, 9, 1)
    this.scene.add(ground)

    for (const { position, size, intensity, color = '#ffffff' } of PANELS) {
      const material = new MeshBasicMaterial({
        // As alpha the soft edge fades into the wall instead of into black.
        alphaMap: this.softbox,
        color: new Color(color).multiplyScalar(intensity),
        toneMapped: false,
        transparent: true,
        depthWrite: false,
      })
      this.panels.push(material)
      const mesh = new Mesh(this.plane, material)
      mesh.position.set(...position)
      mesh.scale.set(size[0], size[1], 1)
      mesh.lookAt(0, 0, 0)
      this.scene.add(mesh)
    }
  }

  has(studioSet: StudioSet): boolean {
    return this.baked.has(studioSet)
  }

  environment(studioSet: StudioSet): Texture {
    const known = this.baked.get(studioSet)
    if (known) return known.texture
    // The paper bounces a hint of its own colour back onto the product.
    this.wall.color.set(studioSet.paper).lerp(GREY, 0.55).multiplyScalar(0.5)
    this.floor.color.set(studioSet.light).lerp(GREY, 0.35).multiplyScalar(1.05)
    const target = this.generator.fromScene(this.scene, 0, 0.1, 20)
    this.baked.set(studioSet, target)
    return target.texture
  }

  dispose(): void {
    this.baked.forEach((target) => target.dispose())
    this.generator.dispose()
    this.panels.forEach((material) => material.dispose())
    this.wall.dispose()
    this.floor.dispose()
    this.plane.dispose()
    this.sphere.dispose()
    this.softbox.dispose()
    this.falloff.dispose()
  }
}
