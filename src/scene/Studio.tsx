import { ContactShadows, Environment, Lightformer } from '@react-three/drei'
import { FLOOR_Y } from './dimensions'

/**
 * Procedural studio lighting: a handful of emissive panels rendered once into
 * an environment map. No HDRI download, deterministic, and it lights metals,
 * lacquer and fabric convincingly.
 */
export function Studio({ shadows = true }: { shadows?: boolean }) {
  return (
    <>
      <Environment resolution={256} frames={1}>
        {/* neutral grey "walls" so reflections never go black */}
        <color attach="background" args={['#d8d6d2']} />
        {/* large softbox overhead */}
        <Lightformer form="rect" intensity={2.2} position={[0, 2.5, 0.5]} scale={[4, 4, 1]} />
        {/* warm key light, front left */}
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#fff1e0"
          position={[-2.5, 1.2, 2]}
          scale={[2.5, 2, 1]}
        />
        {/* cool rim light, back right */}
        <Lightformer
          form="rect"
          intensity={1.2}
          color="#dfe9ff"
          position={[2.5, 1, -2]}
          scale={[2, 3, 1]}
        />
        {/* thin ring highlight that reads well on the metal parts */}
        <Lightformer
          form="ring"
          intensity={1}
          color="#ffffff"
          position={[1.5, 0.3, 2.5]}
          scale={1.5}
        />
      </Environment>
      {shadows && (
        <ContactShadows
          position={[0, FLOOR_Y - 0.0005, 0]}
          opacity={0.55}
          scale={0.7}
          blur={2.2}
          far={0.25}
          resolution={1024}
          frames={90}
          color="#23180c"
        />
      )}
    </>
  )
}
