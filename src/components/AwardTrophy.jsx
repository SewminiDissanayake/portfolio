import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

// A gold 3D trophy under a spotlight. It turns slowly; drag (or swipe) to spin it yourself.

// soft studio reflections so the gold actually looks like metal
function Studio() {
  const { gl, scene } = useThree()
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl)
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = env
    return () => {
      scene.environment = null
      env.dispose()
      pm.dispose()
    }
  }, [gl, scene])
  return null
}

function Trophy({ spin }) {
  const g = useRef()
  // the cup: a profile line turned around the vertical axis (outer wall up, inner wall back down)
  const cupGeo = useMemo(() => {
    const p = [
      [0.0, 0.0], [0.07, 0.0], [0.07, 0.06], [0.045, 0.1], [0.04, 0.3], [0.06, 0.34],
      [0.2, 0.44], [0.3, 0.6], [0.33, 0.8], [0.34, 0.9], [0.355, 0.92], [0.34, 0.93],
      [0.32, 0.9], [0.31, 0.8], [0.28, 0.62], [0.18, 0.48], [0.0, 0.44],
    ].map(([x, y]) => new THREE.Vector2(x, y))
    return new THREE.LatheGeometry(p, 72)
  }, [])

  const gold = <meshStandardMaterial color="#d9a743" metalness={1} roughness={0.22} envMapIntensity={1.4} />
  useFrame((_, dt) => {
    if (!g.current) return
    g.current.rotation.y += dt * (0.5 + spin.current)
    spin.current *= 0.95 // drag speed fades out
  })

  return (
    <group ref={g} position={[0, -0.62, 0]}>
      {/* plinth */}
      <mesh position={[0, 0.07, 0]}>
        <boxGeometry args={[0.52, 0.14, 0.52]} />
        <meshStandardMaterial color="#1b1411" roughness={0.45} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0.17, 0]}>
        <boxGeometry args={[0.4, 0.06, 0.4]} />
        <meshStandardMaterial color="#241a16" roughness={0.4} />
      </mesh>
      {/* gold name plate */}
      <mesh position={[0, 0.07, 0.262]}>
        <boxGeometry args={[0.32, 0.07, 0.006]} />
        {gold}
      </mesh>
      {/* cup on its stem */}
      <mesh geometry={cupGeo} position={[0, 0.2, 0]}>
        {gold}
      </mesh>
      {/* handles */}
      {[1, -1].map((s) => (
        <mesh key={s} position={[s * 0.31, 0.92, 0]} rotation={[0, 0, s * -Math.PI / 2]}>
          <torusGeometry args={[0.13, 0.022, 16, 40, Math.PI]} />
          {gold}
        </mesh>
      ))}
      {/* a star on top */}
      <mesh position={[0, 1.3, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.07, 0.07, 0.02, 5]} />
        {gold}
      </mesh>
    </group>
  )
}

export default function AwardTrophy({ className = '' }) {
  const wrap = useRef(null)
  const [visible, setVisible] = useState(false)
  const spin = useRef(0)
  const last = useRef(null)

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: '200px' })
    if (wrap.current) io.observe(wrap.current)
    return () => io.disconnect()
  }, [])

  return (
    <div
      ref={wrap}
      className={`relative cursor-grab touch-pan-y active:cursor-grabbing ${className}`}
      onPointerDown={(e) => (last.current = e.clientX)}
      onPointerMove={(e) => {
        if (last.current === null) return
        spin.current += (e.clientX - last.current) * 0.06
        last.current = e.clientX
      }}
      onPointerUp={() => (last.current = null)}
      onPointerLeave={() => (last.current = null)}
      title="Drag to spin"
    >
      {/* spotlight cone + glow on the floor */}
      <div className="trophy-beam pointer-events-none absolute inset-x-[15%] -top-6 bottom-[18%]" />
      <div className="pointer-events-none absolute inset-x-[20%] bottom-[8%] h-6 rounded-[50%] bg-[radial-gradient(closest-side,rgba(255,200,120,.45),transparent)]" />
      {visible && (
        <Canvas dpr={[1, 1.6]} camera={{ position: [0, 0.15, 3.1], fov: 30 }} gl={{ alpha: true, antialias: true }}>
          <Studio />
          <ambientLight intensity={0.25} />
          <spotLight position={[0, 4, 2]} angle={0.35} penumbra={0.8} intensity={60} color="#fff1d6" />
          <pointLight position={[-2, 0.5, 1.5]} intensity={4} color="#ffb070" />
          <Trophy spin={spin} />
        </Canvas>
      )}
    </div>
  )
}
