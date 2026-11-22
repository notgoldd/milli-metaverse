import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Merged } from '../../engine/Merged'
import { box, cyl, rng, sagWire, type Prim } from '../../engine/geo'
import { Place, toWorld, useColliders, useXF, type LocalBox } from '../../engine/place'
import { Sign } from '../../engine/Sign'
import { roundRect, txt } from '../../engine/textures'
import { groundTex } from '../env/paint'
import { NetPanel } from '../env/Fence'
import { texMat } from '../../engine/materials'
import { useInteractable } from '../../game/interactions'
import { player, runScript } from '../../game/playerState'
import { useGame } from '../../game/store'
import { sfx } from '../../game/sfx'
import { SHOP_FRONT_Z, TRAMPOLINE } from '../../game/layout'

export const MAT_Y = 0.36
export const PAD_Y = 0.4
const FLOOR = 0.14
const LW = TRAMPOLINE.w
const LD = TRAMPOLINE.d

/** NPC 방방 높이 (매트 출렁임과 동기화) */
export function npcBounceY(t: number, phase: number) {
  const T = 0.95
  const k = ((t + phase) % T) / T
  return MAT_Y + Math.sin(k * Math.PI) * 1.35
}

interface TrampDef {
  id: string
  c: [number, number]
  w: number
  d: number
  npcPhase?: number
}
const TRAMPS: TrampDef[] = [
  { id: 'tramp-big', c: [0, -15.5], w: 8, d: 6, npcPhase: 0.2 },
  { id: 'tramp-left', c: [-7.5, -6.6], w: 4.4, d: 4.4, npcPhase: 0.55 },
  { id: 'tramp-right', c: [6.5, -6.6], w: 4.4, d: 4.4 },
]

/** NPC 배치용: 트램펄린 월드 좌표 */
export function trampolineWorld(i: number): [number, number] {
  const t = TRAMPS[i]
  return [TRAMPOLINE.cx - t.c[0], SHOP_FRONT_Z - t.c[1]]
}

export function TrampolinePark() {
  return (
    <Place p={[TRAMPOLINE.cx, 0, SHOP_FRONT_Z]} r={Math.PI}>
      <Lot />
      {TRAMPS.map((t) => (
        <Trampoline key={t.id} def={t} />
      ))}
      <EntranceArch />
      <Booth />
    </Place>
  )
}

function Lot() {
  const turf = groundTex.turf()
  const mat = useMemo(() => texMat(turf, { rough: 0.95 }), [turf])
  const { prims, cols } = useMemo(() => {
    const p: Prim[] = []
    const cols: LocalBox[] = [{ min: [-LW / 2, -0.5, -LD], max: [LW / 2, FLOOR, 0], camera: false }]
    const colors = ['#ff6b6b', '#ffd43b', '#4dabf7', '#51cf66', '#f783ac']
    const fence = (ax: number, az: number, bx: number, bz: number) => {
      const len = Math.hypot(bx - ax, bz - az)
      const n = Math.round(len / 0.5)
      for (let i = 0; i <= n; i++) {
        const t = i / n
        p.push(box([ax + (bx - ax) * t, 0.65, az + (bz - az) * t], [0.1, 1.1, 0.1], colors[i % colors.length]))
        p.push(box([ax + (bx - ax) * t, 1.22, az + (bz - az) * t], [0.12, 0.06, 0.12], '#ffffff'))
      }
      const rot = -Math.atan2(bz - az, bx - ax)
      for (const y of [0.45, 0.95]) p.push(box([(ax + bx) / 2, y, (az + bz) / 2], [len, 0.08, 0.06], '#ffffff', { r: [0, rot, 0] }))
      cols.push({ min: [Math.min(ax, bx) - 0.1, 0, Math.min(az, bz) - 0.1], max: [Math.max(ax, bx) + 0.1, 2.6, Math.max(az, bz) + 0.1], camera: false })
    }
    fence(-LW / 2, -0.3, -2.4, -0.3)
    fence(2.4, -0.3, LW / 2, -0.3)
    fence(-LW / 2, -0.3, -LW / 2, -LD)
    fence(LW / 2, -0.3, LW / 2, -LD)
    fence(-LW / 2, -LD, LW / 2, -LD)
    // 신발장
    p.push(box([-3.8, 0.35, -0.9], [2.4, 0.7, 0.45], '#a0784e'))
    p.push(box([-3.8, 0.36, -0.9], [2.3, 0.03, 0.42], '#c49a6c'))
    const r = rng(5)
    for (let i = 0; i < 9; i++) {
      const x = -4.8 + i * 0.25
      const c = ['#ff6b6b', '#ffffff', '#4dabf7', '#222222', '#ffd43b'][Math.floor(r() * 5)]
      p.push(box([x, 0.45, -0.9], [0.1, 0.08, 0.24], c))
      p.push(box([x, 0.12, -0.9], [0.1, 0.08, 0.24], c))
    }
    cols.push({ min: [-5.05, 0, -1.15], max: [-2.55, 0.75, -0.65], camera: false })
    // 학부모 대기 벤치 + 차양
    for (const z of [-5.5, -9.5]) {
      p.push(box([-12.6, 0.45, z], [0.5, 0.06, 2.2], '#8a5a34'))
      p.push(box([-12.95, 0.75, z], [0.06, 0.5, 2.2], '#8a5a34'))
      for (const dz of [-0.9, 0.9]) p.push(box([-12.6, 0.22, z + dz], [0.45, 0.44, 0.06], '#555'))
      cols.push({ min: [-13, 0, z - 1.1], max: [-12.35, 0.5, z + 1.1], camera: false })
    }
    for (const [x, z] of [
      [-13.5, -3.5],
      [-11.2, -3.5],
      [-13.5, -11.5],
      [-11.2, -11.5],
    ])
      p.push(cyl([x, 1.4, z], 0.08, 2.8, '#9aa1a5', { seg: 6 }))
    // 자판기
    p.push(box([12.8, 1.0, -12], [0.9, 2.0, 0.85], '#d6336c', { col: { camera: false } }))
    p.push(box([12.34, 1.25, -12], [0.03, 1.0, 0.7], '#e7f5ff'))
    for (let i = 0; i < 8; i++) p.push(cyl([12.31, 1.0 + Math.floor(i / 4) * 0.3, -12.27 + (i % 4) * 0.18], 0.1, 0.18, ['#ff6b6b', '#4dabf7', '#ffd43b', '#51cf66'][i % 4], { seg: 6 }))
    // 만국기 줄
    const flags: Prim[] = []
    const lines: [[number, number, number], [number, number, number]][] = [
      [
        [-13.5, 3.6, -1],
        [13.5, 3.6, -21],
      ],
      [
        [13.5, 3.6, -1],
        [-13.5, 3.6, -21],
      ],
      [
        [-13.5, 3.4, -11],
        [13.5, 3.4, -11],
      ],
    ]
    for (const [a, b] of lines) {
      flags.push(...sagWire(a, b, 0.8, 0.02, '#eeeeee', 10))
      const n = 22
      for (let i = 1; i < n; i++) {
        const t = i / n
        const x = a[0] + (b[0] - a[0]) * t
        const y = a[1] + (b[1] - a[1]) * t - 0.8 * 4 * t * (1 - t)
        const z = a[2] + (b[2] - a[2]) * t
        flags.push({ ...cyl([x, y - 0.15, z], 0.34, 0.01, colors[i % colors.length], { seg: 3 }), r: [Math.PI / 2, -Math.atan2(b[2] - a[2], b[0] - a[0]), Math.PI / 2] })
      }
    }
    for (const [x, z] of [
      [-13.5, -1],
      [13.5, -1],
      [-13.5, -21],
      [13.5, -21],
      [-13.5, -11],
      [13.5, -11],
    ])
      p.push(cyl([x, 1.9, z], 0.1, 3.8, '#9aa1a5', { seg: 6 }))
    return { prims: [...p, ...flags], cols }
  }, [])
  useColliders(cols)
  const slope = 0.12
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, FLOOR + 0.002, -LD / 2]} material={mat} receiveShadow>
        <planeGeometry args={[LW, LD]} />
      </mesh>
      <Merged prims={prims} />
      <Sign id="tramp-canopy" p={[-12.35, 2.85, -7.5]} r={[-Math.PI / 2, 0, slope]} w={2.6} h={8.6} ppm={40} doubleSide cast paint={(ctx, w, h) => {
        for (let i = 0; i < 8; i++) {
          ctx.fillStyle = i % 2 ? '#ffffff' : '#1c7ed6'
          ctx.fillRect(0, (i * h) / 8, w, h / 8 + 1)
        }
      }} />
    </group>
  )
}

function Trampoline({ def }: { def: TrampDef }) {
  const xf = useXF()
  const { c, w, d } = def
  const matRef = useRef<THREE.Mesh>(null)
  const { prims, poles, cols } = useMemo(() => {
    const p: Prim[] = []
    const poles: Prim[] = []
    const colors = ['#e8453c', '#f2b632', '#2f7de1', '#3aa55a']
    // 스커트
    p.push(box([c[0], 0.15, c[1]], [w + 0.7, 0.3, d + 0.7], '#1c5fb8'))
    // 테두리 쿠션
    let k = 0
    const pad = (x: number, z: number, sx: number, sz: number) => p.push(box([x, PAD_Y - 0.06, z], [sx, 0.13, sz], colors[k++ % 4]))
    const seg = (len: number) => Math.max(2, Math.round(len / 1.0))
    const nW = seg(w + 0.7),
      nD = seg(d)
    for (let i = 0; i < nW; i++) {
      const x = c[0] - (w + 0.7) / 2 + ((i + 0.5) * (w + 0.7)) / nW
      pad(x, c[1] - d / 2 - 0.175, (w + 0.7) / nW - 0.03, 0.35)
      pad(x, c[1] + d / 2 + 0.175, (w + 0.7) / nW - 0.03, 0.35)
    }
    for (let i = 0; i < nD; i++) {
      const z = c[1] - d / 2 + ((i + 0.5) * d) / nD
      pad(c[0] - w / 2 - 0.175, z, 0.35, d / nD - 0.03)
      pad(c[0] + w / 2 + 0.175, z, 0.35, d / nD - 0.03)
    }
    // 그물 기둥
    const hx = w / 2 + 0.4,
      hz = d / 2 + 0.4
    const pts: [number, number][] = [
      [-hx, -hz],
      [0, -hz],
      [hx, -hz],
      [hx, 0],
      [hx, hz],
      [0.75, hz],
      [-0.75, hz],
      [-hx, hz],
      [-hx, 0],
    ]
    for (const [px, pz] of pts) {
      poles.push(cyl([c[0] + px, 1.45, c[1] + pz], 0.08, 2.9, '#c9cfd2', { seg: 6 }))
      p.push(cyl([c[0] + px, 1.65, c[1] + pz], 0.17, 2.2, '#2f7de1', { seg: 8 }))
    }
    // 위 테두리 로프
    poles.push(box([c[0], 2.88, c[1] - hz], [w + 0.8, 0.05, 0.05], '#2f7de1'))
    poles.push(box([c[0] + hx, 2.88, c[1]], [0.05, 0.05, d + 0.8], '#2f7de1'))
    poles.push(box([c[0] - hx, 2.88, c[1]], [0.05, 0.05, d + 0.8], '#2f7de1'))
    poles.push(box([c[0] - (hx + 0.75) / 2, 2.88, c[1] + hz], [hx - 0.75, 0.05, 0.05], '#2f7de1'))
    poles.push(box([c[0] + (hx + 0.75) / 2, 2.88, c[1] + hz], [hx - 0.75, 0.05, 0.05], '#2f7de1'))
    const cols: LocalBox[] = [
      { min: [c[0] - w / 2, 0, c[1] - d / 2], max: [c[0] + w / 2, MAT_Y, c[1] + d / 2], bouncy: 9, camera: false },
      { min: [c[0] - w / 2 - 0.35, 0, c[1] - d / 2 - 0.35], max: [c[0] + w / 2 + 0.35, PAD_Y, c[1] - d / 2], camera: false },
      { min: [c[0] - w / 2 - 0.35, 0, c[1] + d / 2], max: [c[0] + w / 2 + 0.35, PAD_Y, c[1] + d / 2 + 0.35], camera: false },
      { min: [c[0] - w / 2 - 0.35, 0, c[1] - d / 2], max: [c[0] - w / 2, PAD_Y, c[1] + d / 2], camera: false },
      { min: [c[0] + w / 2, 0, c[1] - d / 2], max: [c[0] + w / 2 + 0.35, PAD_Y, c[1] + d / 2], camera: false },
      // 그물 벽 (높게: 튀어나가지 않도록)
      { min: [c[0] - hx - 0.1, 0, c[1] - hz - 0.1], max: [c[0] + hx + 0.1, 9, c[1] - hz + 0.1], camera: false },
      { min: [c[0] - hx - 0.1, 0, c[1] - hz], max: [c[0] - hx + 0.1, 9, c[1] + hz], camera: false },
      { min: [c[0] + hx - 0.1, 0, c[1] - hz], max: [c[0] + hx + 0.1, 9, c[1] + hz], camera: false },
      { min: [c[0] - hx - 0.1, 0, c[1] + hz - 0.1], max: [c[0] - 0.7, 9, c[1] + hz + 0.1], camera: false },
      { min: [c[0] + 0.7, 0, c[1] + hz - 0.1], max: [c[0] + hx + 0.1, 9, c[1] + hz + 0.1], camera: false },
    ]
    return { prims: p, poles, cols }
  }, [c[0], c[1], w, d])
  useColliders(cols)

  const geo = useMemo(() => new THREE.PlaneGeometry(w, d, 16, 12), [w, d])
  const base = useMemo(() => (geo.attributes.position.array as Float32Array).slice(), [geo])
  const matMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#1f2226', roughness: 0.55, metalness: 0.1 }), [])
  const dip = useRef({ v: 0, x: 0, z: 0 })
  const tmp = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ clock }) => {
    // 접촉점 계산 (플레이어 or NPC)
    const wc = toWorld(xf, [c[0], 0, c[1]])
    let target = 0
    const dx = player.pos.x - wc[0]
    const dz = player.pos.z - wc[2]
    const inside = Math.abs(dx) < w / 2 && Math.abs(dz) < d / 2
    if (inside) {
      const h = player.pos.y - MAT_Y
      if (h < 0.55) target = (0.55 - Math.max(0, h)) * 0.6 + Math.max(0, -player.vel.y) * 0.01
      // 로컬 좌표 (Place 회전 π 보정)
      const c0 = Math.cos(xf.r),
        s0 = Math.sin(xf.r)
      dip.current.x = c0 * dx - s0 * dz
      dip.current.z = s0 * dx + c0 * dz
    } else if (def.npcPhase !== undefined) {
      const y = npcBounceY(clock.elapsedTime, def.npcPhase)
      const h = y - MAT_Y
      if (h < 0.45) target = (0.45 - h) * 0.5
      dip.current.x = 0.6
      dip.current.z = -0.3
    }
    dip.current.v += (target - dip.current.v) * 0.35
    const pos = geo.attributes.position as THREE.BufferAttribute
    const amt = dip.current.v
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3]
      const y = base[i * 3 + 1]
      // 평면 회전(-π/2): 평면 y = -로컬 z
      const ddx = x - dip.current.x
      const ddz = -y - dip.current.z
      const dist2 = ddx * ddx + ddz * ddz
      const edge = Math.min(1, (w / 2 - Math.abs(x)) * 1.5) * Math.min(1, (d / 2 - Math.abs(y)) * 1.5)
      pos.setZ(i, -amt * Math.exp(-dist2 * 0.35) * Math.max(0, edge))
    }
    pos.needsUpdate = true
    tmp.set(0, 0, 0)
  })

  useInteractable({
    id: def.id,
    p: [c[0], 1, c[1] + d / 2 + 1.3],
    radius: 1.5,
    height: 1.6,
    label: () => (player.pos.y < 0.5 && player.mode === 'free' ? '[E] 방방 타기' : null),
    action: () => {
      const W = (l: [number, number, number]) => {
        const v = toWorld(xf, l)
        return new THREE.Vector3(v[0], v[1], v[2])
      }
      sfx.click()
      runScript(
        [
          { to: W([c[0], FLOOR, c[1] + d / 2 + 0.7]), dur: 0.3, yaw: 0 },
          { to: W([c[0], PAD_Y, c[1] + d / 2 + 0.15]), dur: 0.25, yaw: 0 },
          { to: W([c[0], MAT_Y + 0.02, c[1] + 0.3]), dur: 0.45, yaw: 0 },
        ],
        () => {
          player.vel.y = 7
          if (!useGame.getState().visited['bangbang']) {
            useGame.getState().markVisited('bangbang')
            useGame.getState().toast('방방! 착지할 때 Space를 누르면 더 높이 튀어 올라요!', 'good', '🤸')
          }
        },
      )
    },
  })

  const hx = w / 2 + 0.4,
    hz = d / 2 + 0.4
  return (
    <group>
      <Merged prims={prims} />
      <Merged prims={poles} mat="metal" />
      <mesh ref={matRef} geometry={geo} material={matMat} rotation-x={-Math.PI / 2} position={[c[0], MAT_Y, c[1]]} receiveShadow />
      <NetPanel p={[c[0], 1.6, c[1] - hz]} w={w + 0.8} h={2.6} keyName="trampnet" color="rgba(25,25,30,0.75)" />
      <NetPanel p={[c[0] - hx, 1.6, c[1]]} rotY={Math.PI / 2} w={d + 0.8} h={2.6} keyName="trampnet" color="rgba(25,25,30,0.75)" />
      <NetPanel p={[c[0] + hx, 1.6, c[1]]} rotY={Math.PI / 2} w={d + 0.8} h={2.6} keyName="trampnet" color="rgba(25,25,30,0.75)" />
      <NetPanel p={[c[0] - (hx + 0.75) / 2, 1.6, c[1] + hz]} w={hx - 0.75} h={2.6} keyName="trampnet" color="rgba(25,25,30,0.75)" />
      <NetPanel p={[c[0] + (hx + 0.75) / 2, 1.6, c[1] + hz]} w={hx - 0.75} h={2.6} keyName="trampnet" color="rgba(25,25,30,0.75)" />
    </group>
  )
}

function EntranceArch() {
  const prims = useMemo(() => {
    const p: Prim[] = []
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 8; i++) p.push(cyl([sx * 2.4, 0.25 + i * 0.5, 0.2], 0.28, 0.5, i % 2 ? '#ffffff' : '#e8453c', { seg: 10 }))
      p.push(box([sx * 2.4, 0.06, 0.2], [0.5, 0.12, 0.5], '#999'))
    }
    p.push(box([0, 3.55, 0.2], [5.4, 1.2, 0.2], '#ffd43b'))
    return p
  }, [])
  useColliders(useMemo<LocalBox[]>(() => [
    { min: [-2.7, 0, 0], max: [-2.1, 4, 0.45], camera: false },
    { min: [2.1, 0, 0], max: [2.7, 4, 0.45], camera: false },
  ], []))
  const bulbs = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    bulbs.current?.children.forEach((c, i) => {
      ;((c as THREE.Mesh).material as THREE.MeshBasicMaterial).color.set((Math.floor(t * 4) + i) % 3 === 0 ? '#ffffff' : (Math.floor(t * 4) + i) % 3 === 1 ? '#ff6b6b' : '#ffe066')
    })
  })
  const g = useMemo(() => new THREE.SphereGeometry(0.07, 8, 6), [])
  return (
    <group>
      <Merged prims={prims} />
      <Sign id="bangbang-sign" p={[0, 3.55, 0.31]} w={5.2} h={1.1} ppm={160} emissive={0.25} paint={paintBangSign} />
      <group ref={bulbs}>
        {Array.from({ length: 22 }, (_, i) => {
          const top = i < 12
          const x = top ? -2.6 + (i * 5.2) / 11 : i < 17 ? -2.6 : 2.6
          const y = top ? 4.18 : 2.95 + ((i - (i < 17 ? 12 : 17)) * 1.2) / 5
          return (
            <mesh key={i} geometry={g} position={[top ? x : i < 17 ? -2.68 : 2.68, y, 0.34]}>
              <meshBasicMaterial color="#fff" toneMapped={false} />
            </mesh>
          )
        })}
      </group>
    </group>
  )
}
function paintBangSign(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const g = ctx.createLinearGradient(0, 0, w, 0)
  g.addColorStop(0, '#ff4d6d')
  g.addColorStop(0.5, '#7b2ff7')
  g.addColorStop(1, '#00b4d8')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = 'rgba(255,255,255,0.15)'
  for (let i = 0; i < 12; i++) {
    ctx.beginPath()
    ctx.arc((i / 12) * w + 20, h * (i % 2 ? 0.2 : 0.85), 10, 0, Math.PI * 2)
    ctx.fill()
  }
  txt(ctx, '신나는 방방', w / 2, h * 0.43, { size: h * 0.48, font: 'blackhan', color: '#fff24a', stroke: '#3a0ca3', strokeW: 10, letterSpacing: 8 })
  txt(ctx, '점프! 점프! 트램펄린', w / 2, h * 0.82, { size: h * 0.17, font: 'jua', color: '#ffffff' })
}

function Booth() {
  const prims = useMemo(() => {
    const p: Prim[] = []
    const X = 10.6,
      Z = -2.2
    p.push(box([X, 1.2, Z], [2.6, 2.4, 2.2], '#fff3bf'))
    p.push(box([X, 2.5, Z], [2.9, 0.2, 2.5], '#e8453c'))
    p.push(box([X - 0.55, 1.45, Z + 1.11], [1.3, 0.8, 0.03], '#bfe0e8'))
    p.push(box([X - 0.55, 1.0, Z + 1.25], [1.4, 0.06, 0.3], '#c49a6c'))
    return p
  }, [])
  useColliders(useMemo<LocalBox[]>(() => [{ min: [9.3, 0, -3.3], max: [11.9, 2.6, -1.0] }], []))
  return (
    <group>
      <Merged prims={prims} />
      <Sign id="bang-price" p={[11.4, 1.5, -1.08]} w={0.9} h={1.0} ppm={260} paint={paintBangPrice} />
    </group>
  )
}
function paintBangPrice(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#7b2ff7'
  roundRect(ctx, 6, 6, w - 12, h * 0.22, 8)
  ctx.fill()
  txt(ctx, '이용요금', w / 2, h * 0.12, { size: h * 0.1, font: 'jua', color: '#fff' })
  txt(ctx, '30분 500원', w / 2, h * 0.38, { size: h * 0.13, font: 'pen', color: '#333' })
  ctx.strokeStyle = '#e03131'
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.moveTo(w * 0.15, h * 0.4)
  ctx.lineTo(w * 0.85, h * 0.36)
  ctx.stroke()
  txt(ctx, '오늘은', w / 2, h * 0.58, { size: h * 0.12, font: 'pen', color: '#e03131' })
  txt(ctx, '동창회 무료!', w / 2, h * 0.78, { size: h * 0.15, font: 'pen', color: '#e03131', maxW: w * 0.9 })
}
