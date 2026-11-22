import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { Merged } from '../../engine/Merged'
import { ico, rng, type Prim } from '../../engine/geo'
import { player } from '../../game/playerState'
import { useGame } from '../../game/store'

/** 오후 3~4시, 남서쪽에서 비치는 햇살 */
export const SUN_DIR = new THREE.Vector3(-0.55, 0.62, 0.56).normalize()
export const FOG_COLOR = '#f3e5c8'

export function Atmosphere() {
  const { gl, scene } = useThree()
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = env
    scene.environmentIntensity = 0.32
    return () => {
      env.dispose()
      pmrem.dispose()
      scene.environment = null
    }
  }, [gl, scene])
  return (
    <>
      <fog attach="fog" args={[FOG_COLOR, 95, 290]} />
      <SkyDome />
      <Clouds />
      <Sun />
    </>
  )
}

function SkyDome() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          top: { value: new THREE.Color('#79b9ea') },
          mid: { value: new THREE.Color('#b9dcf3') },
          horizon: { value: new THREE.Color(FOG_COLOR) },
          sunDir: { value: SUN_DIR },
        },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            vec4 p = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * p;
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 top; uniform vec3 mid; uniform vec3 horizon; uniform vec3 sunDir;
          varying vec3 vDir;
          void main() {
            vec3 d = normalize(vDir);
            float h = d.y;
            vec3 col = mix(horizon, mid, smoothstep(-0.02, 0.18, h));
            col = mix(col, top, smoothstep(0.18, 0.75, h));
            float s = max(dot(d, normalize(sunDir)), 0.0);
            col += vec3(1.0, 0.86, 0.6) * (pow(s, 14.0) * 0.28 + pow(s, 400.0) * 0.9);
            col = mix(col, horizon, smoothstep(0.0, -0.25, h));
            gl_FragColor = vec4(col, 1.0);
          }`,
      }),
    [],
  )
  const ref = useRef<THREE.Mesh>(null)
  useFrame(({ camera }) => {
    ref.current?.position.copy(camera.position)
  })
  return (
    <mesh ref={ref} material={mat} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[480, 32, 16]} />
    </mesh>
  )
}

function Clouds() {
  const clouds = useMemo(() => {
    const r = rng(12)
    const list: { prims: Prim[]; pos: THREE.Vector3; speed: number }[] = []
    for (let i = 0; i < 11; i++) {
      const prims: Prim[] = []
      const n = 4 + Math.floor(r() * 4)
      for (let k = 0; k < n; k++) {
        const s = 7 + r() * 9
        prims.push(ico([(k - n / 2) * 6 + r() * 3, r() * 3, (r() - 0.5) * 8], [s * 1.3, s * 0.75, s], '#ffffff', { detail: 1 }))
      }
      const ang = r() * Math.PI * 2
      const dist = 150 + r() * 160
      list.push({ prims, pos: new THREE.Vector3(Math.cos(ang) * dist, 70 + r() * 45, Math.sin(ang) * dist), speed: 0.6 + r() * 0.8 })
    }
    return list
  }, [])
  const refs = useRef<(THREE.Group | null)[]>([])
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true, emissive: '#ffffff', emissiveIntensity: 0.32, fog: false }), [])
  useFrame((_, dt) => {
    clouds.forEach((c, i) => {
      const g = refs.current[i]
      if (!g) return
      g.position.x += c.speed * dt
      if (g.position.x > 320) g.position.x = -320
    })
  })
  return (
    <>
      {clouds.map((c, i) => (
        <group key={i} ref={(el) => (refs.current[i] = el)} position={c.pos}>
          <Merged prims={c.prims} mat={mat} cast={false} receive={false} />
        </group>
      ))}
    </>
  )
}

/** 플레이어를 따라다니는 그림자 프러스텀 */
function Sun() {
  const light = useRef<THREE.DirectionalLight>(null)
  const target = useMemo(() => new THREE.Object3D(), [])
  const phase = useGame((s) => s.phase)
  const focus = useMemo(() => new THREE.Vector3(), [])
  useEffect(() => {
    const l = light.current
    if (!l) return
    const big = phase !== 'playing'
    const ext = big ? 95 : 46
    const cam = l.shadow.camera
    cam.left = -ext
    cam.right = ext
    cam.top = ext
    cam.bottom = -ext
    cam.near = 1
    cam.far = 320
    cam.updateProjectionMatrix()
    l.shadow.mapSize.set(big ? 4096 : 2048, big ? 4096 : 2048)
    l.shadow.map?.dispose()
    l.shadow.map = null as unknown as THREE.WebGLRenderTarget
  }, [phase])
  useFrame(() => {
    const l = light.current
    if (!l) return
    if (useGame.getState().phase === 'playing') focus.copy(player.pos)
    else focus.set(0, 0, -30)
    // 텍셀 단위로 스냅 → 그림자 떨림 방지
    const snap = 0.25
    focus.x = Math.round(focus.x / snap) * snap
    focus.z = Math.round(focus.z / snap) * snap
    focus.y = 0
    l.position.copy(focus).addScaledVector(SUN_DIR, 140)
    target.position.copy(focus)
    target.updateMatrixWorld()
  })
  return (
    <>
      <hemisphereLight args={['#d6ecff', '#c9b48a', 1.12]} />
      <directionalLight
        ref={light}
        castShadow
        intensity={2.75}
        color="#ffe3b8"
        target={target}
        shadow-bias={-0.0004}
        shadow-normalBias={0.045}
        shadow-radius={3}
      />
      <primitive object={target} />
    </>
  )
}
