import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { MAP, OUTLINE, toXY } from '../data/sriLanka'

// A realistic-looking 3D Sri Lanka for the drone section.
// Everything is generated in the browser from the island outline — no map images needed:
//   • terrain: coastal plains → central highlands (real mountain positions), green / dry-zone colours
//   • ocean: animated water with turquoise shallows, a foam line on the coast, and sun glints
//   • clouds drifting over, a 3D drone flying the route, pins on every flight location
// The camera flies to whichever flight is active, like a drone heading there.

// ─────────────────────────────── map → world
const S = 100 // 100 map units = 1 world unit
const W = MAP.width / S // 4
const D = MAP.height / S // 6
const toWorld = (x, y) => [(x - MAP.width / 2) / S, (y - MAP.height / 2) / S]

// ─────────────────────────────── terrain data (computed once)
const GX = 300 // grid cells across
const GY = 450

// small deterministic value-noise + fbm
function makeNoise(seed = 7) {
  const p = new Uint8Array(512)
  let s = seed
  for (let i = 0; i < 256; i++) p[i] = i
  for (let i = 255; i > 0; i--) {
    s = (s * 16807) % 2147483647
    const j = s % (i + 1)
    ;[p[i], p[j]] = [p[j], p[i]]
  }
  for (let i = 0; i < 256; i++) p[i + 256] = p[i]
  const h = (x, y) => p[p[x & 255] + (y & 255)] / 255
  const sm = (t) => t * t * (3 - 2 * t)
  const n = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y)
    const xf = x - xi, yf = y - yi
    const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1)
    const u = sm(xf), v = sm(yf)
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
  }
  return (x, y, oct = 5) => {
    let f = 0, amp = 0.5, fr = 1
    for (let i = 0; i < oct; i++) {
      f += amp * n(x * fr, y * fr)
      amp *= 0.5
      fr *= 2.03
    }
    return f
  }
}

function boxBlur(src, w, h, r, passes = 3) {
  let a = Float32Array.from(src)
  let b = new Float32Array(a.length)
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < h; y++) {
      let acc = 0
      for (let x = -r; x <= r; x++) acc += a[y * w + Math.min(w - 1, Math.max(0, x))]
      for (let x = 0; x < w; x++) {
        b[y * w + x] = acc / (2 * r + 1)
        acc += a[y * w + Math.min(w - 1, x + r + 1)] - a[y * w + Math.max(0, x - r)]
      }
    }
    for (let x = 0; x < w; x++) {
      let acc = 0
      for (let y = -r; y <= r; y++) acc += b[Math.min(h - 1, Math.max(0, y)) * w + x]
      for (let y = 0; y < h; y++) {
        a[y * w + x] = acc / (2 * r + 1)
        acc += b[Math.min(h - 1, y + r + 1) * w + x] - b[Math.max(0, y - r) * w + x]
      }
    }
  }
  return a
}

// real high points of the island (lat, lng, height 0–1, spread in map units)
const PEAKS = [
  [7.0, 80.72, 0.55, 58], // the whole central massif
  [7.0, 80.77, 0.45, 20], // Pidurutalagala
  [6.8, 80.8, 0.4, 18], // Horton Plains
  [6.81, 80.5, 0.42, 12], // Adam's Peak
  [7.45, 80.78, 0.42, 16], // Knuckles
  [6.93, 81.11, 0.28, 14], // Namunukula
  [6.42, 80.55, 0.22, 26], // Sinharaja / Rakwana hills
  [7.95, 80.76, 0.1, 4], // Sigiriya rock (small but sharp)
]

let TERRAIN = null
function terrain() {
  if (TERRAIN) return TERRAIN
  // 1. island mask from the outline
  const cv = document.createElement('canvas')
  cv.width = GX
  cv.height = GY
  const ctx = cv.getContext('2d')
  ctx.scale(GX / MAP.width, GY / MAP.height)
  ctx.fillStyle = '#fff'
  ctx.fill(new Path2D(OUTLINE))
  const px = ctx.getImageData(0, 0, GX, GY).data
  const mask = new Float32Array(GX * GY)
  for (let i = 0; i < mask.length; i++) mask[i] = px[i * 4 + 3] / 255

  const inland = boxBlur(mask, GX, GY, 5) // 0 at sea … 1 deep inland
  const coast = boxBlur(mask, GX, GY, 22) // wide falloff → water depth
  const noise = makeNoise(11)
  const peaks = PEAKS.map(([lat, lng, a, s]) => {
    const [x, y] = toXY(lat, lng)
    return [x, y, a, s]
  })

  const hgt = new Float32Array(GX * GY)
  const col = new Float32Array(GX * GY * 3)
  const c = new THREE.Color()
  const mix = (a, b, t) => a.clone().lerp(b, Math.min(1, Math.max(0, t)))
  const SAND = new THREE.Color('#d8c79c')
  const WETSAND = new THREE.Color('#b9a679')
  const LUSH = new THREE.Color('#3f7a34') // wet zone (south-west)
  const LUSH2 = new THREE.Color('#2f6129')
  const DRY = new THREE.Color('#7f8f45') // dry zone (north / east)
  const PADDY = new THREE.Color('#9bb55a')
  const FOREST = new THREE.Color('#244f25')
  const TEA = new THREE.Color('#4f8a3a')
  const ROCK = new THREE.Color('#5b6150')
  const REEF = new THREE.Color('#c9b98e')

  for (let j = 0; j < GY; j++) {
    for (let i = 0; i < GX; i++) {
      const k = j * GX + i
      const x = (i + 0.5) * (MAP.width / GX)
      const y = (j + 0.5) * (MAP.height / GY)
      const m = inland[k]
      const n1 = noise(x * 0.03, y * 0.03)
      const n2 = noise(x * 0.11 + 40, y * 0.11 + 9, 4)

      // mountains
      let e = 0
      for (const [px2, py, a, s] of peaks) {
        const d2 = ((x - px2) ** 2 + (y - py) ** 2) / (s * s)
        e += a * Math.exp(-d2)
      }
      e *= 0.6 + 0.8 * n1
      // ridges and valleys across the hill country
      const ridge = 1 - Math.abs(noise(x * 0.06 + 5, y * 0.06 + 3, 4) * 2 - 1)
      e += (ridge * ridge - 0.35) * 0.3 * Math.min(1, e * 2.2)
      e = Math.max(0, e)
      const land = THREE.MathUtils.smoothstep(m, 0.35, 0.75)
      let h = (0.012 + 0.03 * n1 + e) * land
      if (m < 0.5) h -= (1 - coast[k]) * 0.28 + (0.5 - m) * 0.05 // sea floor drops away
      hgt[k] = h

      // colour
      if (m < 0.42) {
        c.copy(mix(REEF, WETSAND, m * 2)).lerp(new THREE.Color('#0d3550'), 1 - coast[k])
      } else if (m < 0.56 && e < 0.05) {
        c.copy(SAND)
      } else {
        // south-west is the lush wet zone, north + east the drier zone
        const wet = THREE.MathUtils.smoothstep(x - y * 0.55, 140, 20) * 0.6 + THREE.MathUtils.smoothstep(y, 260, 420) * 0.6
        const low = mix(mix(DRY, PADDY, n2 * 1.4 - 0.3), mix(LUSH, LUSH2, n2), wet)
        const hill = mix(TEA, FOREST, n1 * 1.6 - 0.3)
        c.copy(mix(low, hill, e * 2.2))
        if (e > 0.75) c.lerp(ROCK, Math.min(0.6, (e - 0.75) * 1.5))
        // patchwork of fields / forest at a finer scale
        const n3 = noise(x * 0.45 + 13, y * 0.45 + 71, 3)
        c.lerp(n3 > 0.55 ? PADDY : LUSH2, Math.abs(n3 - 0.5) * 0.5 * (1 - e))
        c.multiplyScalar(0.86 + n2 * 0.28)
      }
      col.set([c.r, c.g, c.b], k * 3)
    }
  }

  // water-depth texture for the ocean shader (R = how close to the coast)
  const tex = new Uint8Array(GX * GY * 4)
  for (let k = 0; k < GX * GY; k++) {
    tex[k * 4] = Math.round(Math.min(1, coast[k] * 1.15) * 255)
    tex[k * 4 + 1] = Math.round(inland[k] * 255)
    tex[k * 4 + 3] = 255
  }
  const coastTex = new THREE.DataTexture(tex, GX, GY, THREE.RGBAFormat)
  coastTex.flipY = false
  coastTex.magFilter = THREE.LinearFilter
  coastTex.minFilter = THREE.LinearFilter
  coastTex.needsUpdate = true

  const heightAt = (x, y) => {
    const i = Math.min(GX - 1, Math.max(0, Math.round(x / (MAP.width / GX) - 0.5)))
    const j = Math.min(GY - 1, Math.max(0, Math.round(y / (MAP.height / GY) - 0.5)))
    return hgt[j * GX + i]
  }

  TERRAIN = { hgt, col, coastTex, heightAt }
  return TERRAIN
}

const H = 0.3 // vertical exaggeration (world units for height 1)

// ─────────────────────────────── pieces
function Terrain() {
  const geo = useMemo(() => {
    const { hgt, col } = terrain()
    const g = new THREE.PlaneGeometry(W, D, GX - 1, GY - 1)
    g.rotateX(-Math.PI / 2) // lie flat; plane rows run from -z (north) to +z (south)
    const pos = g.attributes.position
    for (let k = 0; k < pos.count; k++) pos.setY(k, hgt[k] * H)
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    g.computeVertexNormals()
    return g
  }, [])
  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.92} metalness={0} />
    </mesh>
  )
}

const oceanVert = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`
const oceanFrag = /* glsl */ `
  uniform float uTime;
  uniform sampler2D uCoast;
  uniform vec3 uSun;
  varying vec3 vWorld;

  float wave(vec2 p, vec2 dir, float freq, float speed) { return sin(dot(p, dir) * freq + uTime * speed); }

  void main() {
    vec2 uv = vec2(vWorld.x / ${W.toFixed(1)} + 0.5, vWorld.z / ${D.toFixed(1)} + 0.5);
    float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
    vec4 cs = texture2D(uCoast, clamp(uv, 0.001, 0.999)) * inside;
    float edge = smoothstep(0.0, 0.1, uv.x) * smoothstep(1.0, 0.9, uv.x) * smoothstep(0.0, 0.07, uv.y) * smoothstep(1.0, 0.93, uv.y);
    float near = cs.r * edge;     // 1 at the coast → 0 far out
    float landM = cs.g;    // island mask (blurred)

    // little waves → a bumpy normal for sparkle
    vec2 p = vWorld.xz;
    float nx = wave(p, vec2(0.8, 0.6), 38.0, 1.6) * 0.5 + wave(p, vec2(-0.3, 0.95), 61.0, 2.3) * 0.3 + wave(p, vec2(0.95, -0.2), 97.0, 3.1) * 0.2;
    float nz = wave(p, vec2(0.6, -0.8), 44.0, 1.9) * 0.5 + wave(p, vec2(-0.9, -0.4), 73.0, 2.6) * 0.3;
    vec3 n = normalize(vec3(nx * 0.08, 1.0, nz * 0.08));

    vec3 deep = vec3(0.03, 0.18, 0.30);
    vec3 mid = vec3(0.05, 0.36, 0.52);
    vec3 shallow = vec3(0.18, 0.66, 0.68);
    vec3 col = mix(deep, mid, smoothstep(0.0, 0.45, near));
    col = mix(col, shallow, smoothstep(0.42, 0.62, near));

    // sky reflection + sun glints
    vec3 V = normalize(cameraPosition - vWorld);
    float fres = pow(1.0 - max(dot(n, V), 0.0), 3.0);
    col = mix(col, vec3(0.72, 0.86, 0.92), fres * 0.55);
    vec3 R = reflect(-normalize(uSun), n);
    float spec = pow(max(dot(R, V), 0.0), 220.0);
    col += vec3(1.0, 0.95, 0.85) * spec * 1.6;

    // white foam where the waves hit the beach
    float band = smoothstep(0.36, 0.43, landM) * (1.0 - smoothstep(0.45, 0.52, landM));
    float foam = band * (0.55 + 0.45 * sin(uTime * 1.4 + (vWorld.x + vWorld.z) * 60.0));
    col = mix(col, vec3(0.96, 0.98, 0.97), foam * 0.75);

    // shallows are see-through so the sand / reef shows
    float alpha = mix(1.0, 0.5, smoothstep(0.55, 0.8, near));
    gl_FragColor = vec4(col, alpha);
  }
`

function Ocean({ sun }) {
  const mat = useRef()
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uCoast: { value: terrain().coastTex }, uSun: { value: new THREE.Vector3(...sun) } }), [sun])
  useFrame((_, dt) => {
    if (mat.current) mat.current.uniforms.uTime.value += dt
  })
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, 0.004, 0]}>
      <planeGeometry args={[26, 26]} />
      <shaderMaterial ref={mat} vertexShader={oceanVert} fragmentShader={oceanFrag} uniforms={uniforms} transparent depthWrite={false} />
    </mesh>
  )
}

function cloudTexture() {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 256
  const ctx = cv.getContext('2d')
  const noise = makeNoise(3)
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2
    const r = 40 + noise(i, 1) * 50
    const x = 128 + Math.cos(a) * r * 0.9
    const y = 128 + Math.sin(a) * r * 0.5
    const s = 40 + noise(i, 7) * 45
    const g = ctx.createRadialGradient(x, y, 0, x, y, s)
    g.addColorStop(0, 'rgba(255,255,255,0.55)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 256, 256)
  }
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function Clouds() {
  const tex = useMemo(cloudTexture, [])
  const group = useRef()
  const clouds = useMemo(
    () => [
      [-1.8, 1.5, -1.6, 1.5],
      [1.9, 1.6, 0.4, 1.8],
      [-2.4, 1.45, 2.2, 1.3],
    ],
    [],
  )
  useFrame((_, dt) => {
    group.current?.children.forEach((m, i) => {
      m.position.x += dt * (0.05 + i * 0.008)
      if (m.position.x > 4) m.position.x = -4
    })
  })
  return (
    <group ref={group}>
      {clouds.map(([x, y, z, s], i) => (
        <mesh key={i} position={[x, y, z]} rotation-x={-Math.PI / 2} scale={s}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={tex} transparent opacity={0.45} depthWrite={false} fog={false} />
        </mesh>
      ))}
    </group>
  )
}

// a little quadcopter flying the route between the flights
function Drone({ curve }) {
  const g = useRef()
  const rotors = useRef([])
  useFrame((state) => {
    if (!g.current || !curve) return
    const t = (state.clock.elapsedTime * 0.025) % 1
    const p = curve.getPointAt(t)
    const tan = curve.getTangentAt(t)
    g.current.position.copy(p)
    g.current.rotation.y = Math.atan2(tan.x, tan.z)
    rotors.current.forEach((r) => r && (r.rotation.y += 0.9))
  })
  const arm = '#1d1d1d'
  return (
    <group ref={g} scale={0.09}>
      <mesh>
        <boxGeometry args={[0.5, 0.18, 0.8]} />
        <meshStandardMaterial color="#e9e6df" roughness={0.5} />
      </mesh>
      {[[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]].map(([x, z], i) => (
        <group key={i} position={[x, 0.05, z]}>
          <mesh rotation-y={Math.atan2(x, z)} position={[-x / 2, 0, -z / 2]}>
            <boxGeometry args={[0.08, 0.06, 0.78]} />
            <meshStandardMaterial color={arm} />
          </mesh>
          <mesh ref={(r) => (rotors.current[i] = r)} position={[0, 0.08, 0]}>
            <boxGeometry args={[0.6, 0.01, 0.06]} />
            <meshStandardMaterial color="#222" transparent opacity={0.6} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, -0.05, 0.42]}>
        <sphereGeometry args={[0.07, 12, 12]} />
        <meshBasicMaterial color="#e5484d" />
      </mesh>
    </group>
  )
}

function Pin({ pos, active, onClick }) {
  const ring = useRef()
  useFrame((state) => {
    if (!ring.current) return
    const t = (state.clock.elapsedTime * 0.8) % 1
    ring.current.scale.setScalar(0.5 + t * 2.2)
    ring.current.material.opacity = (1 - t) * (active ? 0.9 : 0.35)
  })
  return (
    <group position={pos} onClick={onClick} onPointerOver={() => (document.body.style.cursor = 'pointer')} onPointerOut={() => (document.body.style.cursor = '')}>
      <mesh position={[0, 0.17, 0]}>
        <cylinderGeometry args={[0.003, 0.003, 0.34, 6]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.8} />
      </mesh>
      <mesh position={[0, 0.35, 0]}>
        <sphereGeometry args={[active ? 0.03 : 0.022, 20, 20]} />
        <meshBasicMaterial color={active ? '#ffcf6b' : '#ffffff'} />
      </mesh>
      <mesh ref={ring} rotation-x={-Math.PI / 2} position={[0, 0.01, 0]}>
        <ringGeometry args={[0.05, 0.062, 40]} />
        <meshBasicMaterial color={active ? '#ffcf6b' : '#ffffff'} transparent depthWrite={false} />
      </mesh>
    </group>
  )
}

// camera that flies toward the active flight (with a slow drone-like orbit)
function Rig({ target, overview }) {
  const { camera, pointer } = useThree()
  const look = useRef(new THREE.Vector3(0, 0, 0.3))
  const goal = useRef(new THREE.Vector3())
  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    const k = 1 - Math.pow(0.12, dt) // smooth follow
    // aim a little north of the pin so more land shows above it
    const tgt = overview ? new THREE.Vector3(0, 0.1, 0.2) : new THREE.Vector3(target.x, target.y, target.z - 0.45)
    // north stays at the top; just a gentle drone-like sway (+ follows the mouse a little)
    const ang = Math.sin(t * 0.12) * (overview ? 0.08 : 0.3) + pointer.x * 0.2
    const dist = overview ? 3.4 : 2.4
    goal.current.set(tgt.x + Math.sin(ang) * dist, (overview ? 9.6 : 3.4) + pointer.y * 0.25, tgt.z + Math.cos(ang) * dist)
    camera.position.lerp(goal.current, k)
    look.current.lerp(tgt, k)
    camera.lookAt(look.current)
  })
  return null
}

// writes each label's screen position straight into its DOM element (no re-renders)
function Labels({ points, refs }) {
  const { camera, size } = useThree()
  const v = useMemo(() => new THREE.Vector3(), [])
  useFrame(() => {
    points.forEach((p, i) => {
      const el = refs.current[i]
      if (!el) return
      v.set(p[0], p[1] + 0.36, p[2]).project(camera)
      const x = (v.x * 0.5 + 0.5) * size.width
      const y = (-v.y * 0.5 + 0.5) * size.height
      el.style.transform = `translate(${x}px, ${y}px)`
      el.style.opacity = v.z < 1 ? '' : '0'
    })
  })
  return null
}

function Scene({ flights, active, onPick, labelRefs, overview }) {
  const sun = useMemo(() => [-3, 5, 2.5], [])
  const { heightAt } = terrain()
  const points = useMemo(
    () =>
      flights.map((f) => {
        const [mx, my] = toXY(f.gps[0], f.gps[1])
        const [x, z] = toWorld(mx, my)
        return [x, Math.max(0, heightAt(mx, my) * H), z]
      }),
    [flights, heightAt],
  )
  const curve = useMemo(() => {
    if (points.length < 2) return null
    const pts = points.map(([x, , z]) => new THREE.Vector3(x, 0.62, z))
    return new THREE.CatmullRomCurve3(pts, true, 'centripetal')
  }, [points])
  const target = useMemo(() => new THREE.Vector3(...(points[active] || [0, 0, 0])), [points, active])

  return (
    <>
      <color attach="background" args={['#0b3048']} />
      <fog attach="fog" args={['#a9c8d2', 9, 20]} />
      <hemisphereLight args={['#dff1ff', '#2c3a20', 0.9]} />
      <directionalLight position={sun} intensity={2.6} color="#fff3df" />
      <Terrain />
      <Ocean sun={sun} />
      <Clouds />
      {curve && <Drone curve={curve} />}
      {points.map((p, i) => (
        <Pin key={flights[i].id} pos={p} active={i === active} onClick={(e) => { e.stopPropagation(); onPick(i) }} />
      ))}
      <Labels points={points} refs={labelRefs} />
      <Rig target={target} overview={overview} />
    </>
  )
}

export default function IslandMap3D({ flights, active, onPick, overview = false }) {
  const wrap = useRef(null)
  const labelRefs = useRef([])
  const [visible, setVisible] = useState(false)
  const [mounted, setMounted] = useState(false) // build the 3D only once it's first needed

  // only keep the 3D running while it's on screen
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      setVisible(e.isIntersecting)
      if (e.isIntersecting) setMounted(true)
    }, { rootMargin: '300px' })
    if (wrap.current) io.observe(wrap.current)
    return () => io.disconnect()
  }, [])

  return (
    <div ref={wrap} className="island-3d relative aspect-[4/5] w-full overflow-hidden rounded-[28px] md:aspect-[5/6]">
      <div className="absolute inset-0">
        {mounted && (
          <Canvas dpr={[1, 1.6]} camera={{ position: [0, 6, 6], fov: 38, near: 0.05, far: 40 }} gl={{ antialias: true }} frameloop={visible ? 'always' : 'never'}>
            <Scene flights={flights} active={active} onPick={onPick} labelRefs={labelRefs} overview={overview} />
          </Canvas>
        )}
      </div>

      {/* labels that follow the pins */}
      <div className="pointer-events-none absolute inset-0">
        {flights.map((f, i) => (
          <button
            key={f.id}
            ref={(el) => (labelRefs.current[i] = el)}
            onClick={() => onPick(i)}
            className={`pointer-events-auto absolute left-0 top-0 -translate-x-1/2 -translate-y-[130%] whitespace-nowrap rounded-full px-3 py-1.5 font-mono text-[9px] tracking-[0.25em] backdrop-blur transition-colors ${
              i === active ? 'bg-white/90 text-[#1f2d22] shadow-lg' : 'bg-black/35 text-white/90 hover:bg-black/55'
            }`}
            style={{ willChange: 'transform' }}
          >
            {i === active && <span className="mr-1.5 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-[#e5484d] align-middle" />}
            {f.location.toUpperCase()}
          </button>
        ))}
      </div>

      {/* drone-camera HUD over the map */}
      <div className="pointer-events-none absolute inset-4 font-mono text-[9px] tracking-[0.25em] text-white/85">
        <span className="absolute left-0 top-0 flex items-center gap-1.5"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#e5484d]" /> LIVE MAP · SRI LANKA</span>
        <span className="absolute right-0 top-0">N ↑</span>
        <span className="absolute left-0 top-3 h-6 w-6 border-l border-t border-white/60" />
        <span className="absolute right-0 top-3 h-6 w-6 border-r border-t border-white/60" />
        <span className="absolute bottom-0 left-0 h-6 w-6 border-b border-l border-white/60" />
        <span className="absolute bottom-0 right-0 h-6 w-6 border-b border-r border-white/60" />
      </div>
    </div>
  )
}
