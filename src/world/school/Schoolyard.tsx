import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Merged } from '../../engine/Merged'
import { G, box, custom, cyl, sph, type Prim } from '../../engine/geo'
import { Place } from '../../engine/place'
import { Sign } from '../../engine/Sign'
import { canvasTex, txt, vtxt, weather } from '../../engine/textures'
import { texMat } from '../../engine/materials'
import { IronFence, NetPanel, type FenceSeg } from '../env/Fence'
import { FlowerBed, Trees, Bushes, type TreeDef } from '../env/Vegetation'
import { bookIcon, paintTaegukgi } from '../env/paint'
import { FIELD, GATE, SCHOOL, YARD } from '../../game/layout'
import { CharacterModel, type Motion } from '../../player/CharacterModel'
import type { Appearance } from '../../player/characters'
import { useInteractable } from '../../game/interactions'
import { useGame } from '../../game/store'
import { sfx } from '../../game/sfx'

export function Schoolyard() {
  const fence = useMemo<FenceSeg[]>(
    () => [
      { a: [YARD.minX, YARD.maxZ], b: [GATE.x - GATE.halfW - 0.5, YARD.maxZ] },
      { a: [GATE.x + GATE.halfW + 0.5, YARD.maxZ], b: [YARD.maxX, YARD.maxZ] },
      { a: [YARD.minX, YARD.minZ], b: [YARD.minX, YARD.maxZ] },
      { a: [YARD.maxX, YARD.minZ], b: [YARD.maxX, YARD.maxZ] },
      { a: [YARD.minX, YARD.minZ], b: [YARD.maxX, YARD.minZ] },
    ],
    [],
  )
  const trees = useMemo<TreeDef[]>(() => {
    const t: TreeDef[] = []
    for (let x = YARD.minX + 4; x <= YARD.maxX - 4; x += 8.5) {
      if (Math.abs(x) < 9) continue
      t.push({ p: [x, YARD.maxZ - 3.2], kind: 'round', s: 1.05 })
    }
    for (let z = -60; z <= -12; z += 9) {
      if (z < -52 || z > -16) t.push({ p: [YARD.minX + 2.6, z], kind: 'ginkgo', s: 1.0 })
      if (z < -56 || z > -14) t.push({ p: [YARD.maxX - 2.6, z], kind: 'ginkgo', s: 1.0 })
    }
    for (let x = -54; x <= 54; x += 7) t.push({ p: [x, -82], kind: x % 2 ? 'pine' : 'round', s: 1.1 })
    for (const x of [-46, -40, 40, 46, 52]) t.push({ p: [x, -72], kind: 'pine', s: 1.15 })
    t.push({ p: [-9.2, -61.2], kind: 'juniper', s: 1.1 }, { p: [9.2, -61.2], kind: 'juniper', s: 1.1 })
    t.push({ p: [-26, -61.4], kind: 'juniper', s: 0.9 }, { p: [26, -61.4], kind: 'juniper', s: 0.9 })
    t.push({ p: [57, -9], kind: 'round', s: 1.35 }, { p: [37, -9.2], kind: 'cherry', s: 1.0 })
    return t
  }, [])

  return (
    <group>
      <IronFence segs={fence} />
      <Trees trees={trees} seed={3} />
      <Gate />
      <FlowerBed p={[-17.5, 0, -61.6]} size={[11, 1.6]} seed={4} />
      <FlowerBed p={[17.5, 0, -61.6]} size={[11, 1.6]} seed={5} />
      <FlowerBed p={[-6.4, 0, -61.0]} size={[2.2, 1.4]} seed={6} hedge={false} />
      <FlowerBed p={[6.4, 0, -61.0]} size={[2.2, 1.4]} seed={7} hedge={false} />
      <Bushes spots={[[-36, -62, 1.4], [-40, -62, 1.2], [36, -62, 1.4], [40, -62, 1.2], [-58, -40, 1.3], [58, -45, 1.2]]} />
      <FieldLines />
      <SoccerGoal x={FIELD.minX} dir={1} />
      <SoccerGoal x={FIELD.maxX} dir={-1} />
      <Podium />
      <Flagpoles />
      <ReadingStatue />
      <WeatherBox />
      <WaterTrough />
      <Stands />
    </group>
  )
}

/* ─────────────────────── 교문 ─────────────────────── */
function Gate() {
  const prims = useMemo(() => {
    const p: Prim[] = []
    for (const sx of [-1, 1]) {
      const x = sx * (GATE.halfW + 0.5)
      p.push(box([x, 1.3, YARD.maxZ], [1.0, 2.6, 1.0], '#c9b9a0', { col: true }))
      p.push(box([x, 2.68, YARD.maxZ], [1.15, 0.16, 1.15], '#a8977c'))
      p.push(box([x, 0.2, YARD.maxZ], [1.1, 0.4, 1.1], '#a8977c'))
    }
    // 밀어서 열어둔 철문 (레일)
    p.push(box([-GATE.halfW - 4.2, 0.03, YARD.maxZ - 0.4], [7, 0.06, 0.12], '#666'))
    for (let i = 0; i < 2; i++) {
      const x0 = -GATE.halfW - 1.3 - i * 3.3
      p.push(box([x0 - 1.55, 0.25, YARD.maxZ - 0.4 - i * 0.18], [3.2, 0.08, 0.08], '#3b6e57'))
      p.push(box([x0 - 1.55, 1.45, YARD.maxZ - 0.4 - i * 0.18], [3.2, 0.08, 0.08], '#3b6e57'))
      for (let k = 0; k <= 12; k++) p.push(box([x0 - 3.1 + k * 0.26, 0.85, YARD.maxZ - 0.4 - i * 0.18], [0.04, 1.3, 0.04], '#3b6e57'))
      p.push(cyl([x0 - 0.2, 0.08, YARD.maxZ - 0.4 - i * 0.18], 0.16, 0.06, '#222', { seg: 8, r: [0, 0, Math.PI / 2] }))
    }
    return p
  }, [])
  return (
    <group>
      <Merged prims={prims} />
      {/* 교명판 */}
      <Sign id="gate-plate" p={[-(GATE.halfW + 0.5), 1.45, YARD.maxZ + 0.51]} w={0.62} h={2.0} ppm={260} paint={paintGatePlate} />
      <Sign id="gate-plate-2" p={[GATE.halfW + 0.5, 1.55, YARD.maxZ + 0.51]} w={0.8} h={0.55} ppm={260} paint={paintGateSmall} />
    </group>
  )
}

function paintGatePlate(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const g = ctx.createLinearGradient(0, 0, w, h)
  g.addColorStop(0, '#2c2b29')
  g.addColorStop(1, '#3d3a36')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = '#c9a85a'
  ctx.lineWidth = 6
  ctx.strokeRect(8, 8, w - 16, h - 16)
  vtxt(ctx, '밀리초등학교', w / 2, h * 0.5, { size: w * 0.52, font: 'blackhan', color: '#e8c66a', gap: h * 0.135 })
}
function paintGateSmall(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#f7f1e3'
  ctx.fillRect(0, 0, w, h)
  bookIcon(ctx, w * 0.2, h / 2, h * 0.7)
  txt(ctx, '개교 1985', w * 0.62, h * 0.38, { size: h * 0.2, font: 'dohyeon', color: '#5a4a35' })
  txt(ctx, '학습만화 동창회', w * 0.62, h * 0.68, { size: h * 0.17, font: 'dohyeon', color: '#5a4a35', maxW: w * 0.6 })
}

/* ─────────────────────── 운동장 라인/골대 ─────────────────────── */
function FieldLines() {
  const prims = useMemo(() => {
    const p: Prim[] = []
    const c = '#f6f1e4'
    const y = 0.035
    const { minX, maxX, minZ, maxZ } = FIELD
    p.push(box([(minX + maxX) / 2, y, minZ], [maxX - minX, 0.01, 0.12], c, { j: 0.04 }))
    p.push(box([(minX + maxX) / 2, y, maxZ], [maxX - minX, 0.01, 0.12], c, { j: 0.04 }))
    p.push(box([minX, y, (minZ + maxZ) / 2], [0.12, 0.01, maxZ - minZ], c))
    p.push(box([maxX, y, (minZ + maxZ) / 2], [0.12, 0.01, maxZ - minZ], c))
    p.push(box([(minX + maxX) / 2, y, (minZ + maxZ) / 2], [0.12, 0.01, maxZ - minZ], c))
    p.push(custom(G.torus(0.012, 3, 48), [(minX + maxX) / 2, y, (minZ + maxZ) / 2], [9, 9, 9], c, { r: [Math.PI / 2, 0, 0] }))
    for (const [x, d] of [
      [minX, 1],
      [maxX, -1],
    ] as const) {
      p.push(box([x + d * 4, y, (minZ + maxZ) / 2], [0.12, 0.01, 14], c))
      p.push(box([x + d * 2, y, (minZ + maxZ) / 2 - 7], [4, 0.01, 0.12], c))
      p.push(box([x + d * 2, y, (minZ + maxZ) / 2 + 7], [4, 0.01, 0.12], c))
    }
    // 육상 트랙 흔적 (곡선 레인)
    return p
  }, [])
  return <Merged prims={prims} cast={false} />
}

function SoccerGoal({ x, dir }: { x: number; dir: 1 | -1 }) {
  const z = (FIELD.minZ + FIELD.maxZ) / 2
  const prims = useMemo(() => {
    const p: Prim[] = []
    const c = '#eef0ee'
    const W = 6,
      H = 2.2,
      D = 1.6
    for (const sz of [-1, 1]) {
      p.push(cyl([x, H / 2, z + (sz * W) / 2], 0.12, H, c, { seg: 8, col: { camera: false } }))
      p.push(cyl([x - dir * D, H * 0.42, z + (sz * W) / 2], 0.08, H * 0.84, '#c9ccc9', { seg: 6 }))
      p.push(cyl([x - (dir * D) / 2, H * 0.9, z + (sz * W) / 2], 0.07, D + 0.3, '#c9ccc9', { seg: 6, r: [0, 0, Math.PI / 2 - dir * 0.35] }))
      p.push(cyl([x - (dir * D) / 2, 0.05, z + (sz * W) / 2], 0.07, D, '#c9ccc9', { seg: 6, r: [0, 0, Math.PI / 2] }))
    }
    p.push(cyl([x, H, z], 0.12, W + 0.1, c, { seg: 8, r: [Math.PI / 2, 0, 0] }))
    p.push(cyl([x - dir * D, H * 0.84, z], 0.07, W, '#c9ccc9', { seg: 6, r: [Math.PI / 2, 0, 0] }))
    return p
  }, [x, dir, z])
  return (
    <group>
      <Merged prims={prims} mat="metal" />
      <NetPanel p={[x - dir * 1.6, 0.92, z]} rotY={Math.PI / 2} w={6} h={1.84} color="rgba(240,240,240,0.9)" cell={0.1} keyName="goalnet" />
      <NetPanel p={[x - dir * 0.8, 0.5, z - 3]} w={1.6} h={1.84} color="rgba(240,240,240,0.9)" cell={0.1} keyName="goalnet" />
      <NetPanel p={[x - dir * 0.8, 0.5, z + 3]} w={1.6} h={1.84} color="rgba(240,240,240,0.9)" cell={0.1} keyName="goalnet" />
      {/* 앞으로 공 하나 */}
      <mesh position={[x + dir * 6, 0.13, z + 2]} castShadow>
        <icosahedronGeometry args={[0.13, 1]} />
        <meshStandardMaterial color="#ffffff" roughness={0.6} flatShading />
      </mesh>
    </group>
  )
}

/* ─────────────────────── 조회대 ─────────────────────── */
function Podium() {
  const X = -12,
    Z = -58.2
  const prims = useMemo(() => {
    const p: Prim[] = []
    p.push(box([X, 0.6, Z], [7.5, 1.2, 3.4], '#cfc8b8', { col: true }))
    p.push(box([X, 1.22, Z], [7.7, 0.06, 3.6], '#e6e0d2'))
    // 옆 계단
    p.push(box([X - 3.95, 0.4, Z], [0.4, 0.8, 1.8], '#c2bba9', { col: true }))
    p.push(box([X - 4.35, 0.2, Z], [0.4, 0.4, 1.8], '#c2bba9', { col: true }))
    // 마이크 스탠드
    p.push(cyl([X, 1.25 + 0.55, Z - 0.4], 0.04, 1.1, '#444', { seg: 6 }))
    p.push(cyl([X, 1.27, Z - 0.4], 0.35, 0.05, '#444', { seg: 10 }))
    p.push(sph([X, 1.25 + 1.15, Z - 0.32], 0.1, '#222'))
    // 단상 위 스피커
    for (const sx of [-1, 1]) {
      p.push(box([X + sx * 3.2, 1.25 + 0.4, Z - 1.2], [0.5, 0.8, 0.45], '#3b3b3b'))
      p.push(cyl([X + sx * 3.2, 1.25 + 0.5, Z - 0.97], 0.3, 0.02, '#1a1a1a', { seg: 12, r: [Math.PI / 2, 0, 0] }))
    }
    return p
  }, [])
  return (
    <group>
      <Merged prims={prims} />
      <Sign id="podium-slogan" p={[X, 0.62, Z + 1.71]} w={7.2} h={0.75} ppm={140} paint={paintPodium} />
    </group>
  )
}
function paintPodium(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#cfc8b8'
  ctx.fillRect(0, 0, w, h)
  txt(ctx, '바르게 · 슬기롭게 · 튼튼하게', w / 2, h / 2 + 2, { size: h * 0.48, font: 'dohyeon', color: '#2d5b8a', maxW: w * 0.9 })
  weather(ctx, w, h, 2, 1.2)
}

/* ─────────────────────── 국기 게양대 ─────────────────────── */
function Flagpoles() {
  const poles: { x: number; h: number; id: string; paint: (c: CanvasRenderingContext2D, w: number, h: number) => void }[] = [
    { x: -24.5, h: 8.5, id: 'flag-school', paint: paintSchoolFlag },
    { x: -22.5, h: 9.5, id: 'flag-kr', paint: paintTaegukgi },
    { x: -20.5, h: 8.5, id: 'flag-reunion', paint: paintReunionFlag },
  ]
  const Z = -58.5
  const prims = useMemo(() => {
    const p: Prim[] = []
    p.push(box([-22.5, 0.15, Z], [6.4, 0.3, 1.6], '#cfc8b8', { col: { camera: false } }))
    for (const pl of poles) {
      p.push(cyl([pl.x, pl.h / 2, Z], 0.12, pl.h, '#dfe3e3', { seg: 8, col: { camera: false } }))
      p.push(sph([pl.x, pl.h + 0.1, Z], 0.22, '#d9b54a'))
    }
    return p
  }, [])
  return (
    <group>
      <Merged prims={prims} mat="metal" />
      {poles.map((pl) => (
        <Flag key={pl.id} id={pl.id} paint={pl.paint} p={[pl.x + 0.06, pl.h - 0.7, Z]} />
      ))}
    </group>
  )
}

function Flag({ id, paint, p }: { id: string; paint: (c: CanvasRenderingContext2D, w: number, h: number) => void; p: [number, number, number] }) {
  const W = 1.5,
    H = 1.0
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(W, H, 14, 6)
    g.translate(W / 2, 0, 0)
    return g
  }, [])
  const base = useMemo(() => (geo.attributes.position.array as Float32Array).slice(), [geo])
  const mat = useMemo(() => texMat(canvasTex(id, 300, 200, paint), { side: THREE.DoubleSide, rough: 0.9 }), [id, paint])
  const phase = useRef(Math.random() * 6)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + phase.current
    const pos = geo.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3]
      const k = x / W
      pos.setZ(i, Math.sin(x * 3.2 - t * 4) * 0.12 * k + Math.sin(x * 1.3 - t * 2.1) * 0.06 * k)
      pos.setY(i, base[i * 3 + 1] - k * k * 0.08)
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
  })
  return <mesh geometry={geo} material={mat} position={p} rotation-y={-0.5} castShadow />
}

function paintSchoolFlag(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#ffd43b'
  ctx.fillRect(0, 0, w, h)
  bookIcon(ctx, w / 2, h * 0.42, h * 0.5, '#2b2118', '#fff6cc')
  txt(ctx, '밀리초등학교', w / 2, h * 0.82, { size: h * 0.15, font: 'jua', color: '#2b2118' })
}
function paintReunionFlag(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#2d3f73'
  ctx.fillRect(0, 0, w, h)
  txt(ctx, '학습만화', w / 2, h * 0.35, { size: h * 0.22, font: 'jua', color: '#ffd43b' })
  txt(ctx, '동창회', w / 2, h * 0.65, { size: h * 0.26, font: 'jua', color: '#ffffff' })
}

/* ─────────────────────── 책 읽는 소녀상 ─────────────────────── */
const STATUE_LOOK: Appearance = { skin: '#fff', hair: '#fff', hairStyle: 'bob', shirt: '#fff', bottom: '#fff', bottomType: 'skirt', shoes: '#fff', statue: true }
function ReadingStatue() {
  const motion = useRef<Motion>({ speed: 0, grounded: true, vy: 0, pose: 'read' })
  const X = 13.5,
    Z = -58.6
  const prims = useMemo(() => {
    const p: Prim[] = []
    p.push(box([0, 0.55, 0], [1.6, 1.1, 1.6], '#9c968a', { col: true }))
    p.push(box([0, 1.13, 0], [1.75, 0.06, 1.75], '#b2ac9f'))
    p.push(sph([0, 1.32, -0.05], [0.95, 0.45, 0.8], '#a8a397', { w: 10, h: 6 }))
    p.push(box([0, 1.82, 0.32], [0.34, 0.03, 0.24], '#b9b4a8', { r: [0.9, 0, 0] }))
    return p
  }, [])
  useInteractable({
    id: 'statue',
    p: [X, 1, Z + 1.4],
    radius: 2.0,
    height: 2.6,
    label: '[E] 책 읽는 소녀상 살펴보기',
    action: () => {
      sfx.click()
      useGame.getState().toast('받침돌: "책 속에 길이 있다" — 15년 전에도 이 자리에서 책을 읽고 있었지.', 'info', '📖')
    },
  })
  return (
    <Place p={[X, 0, Z]}>
      <Merged prims={prims} mat="stone" />
      <group position={[0, 1.5, -0.05]}>
        <CharacterModel look={STATUE_LOOK} motion={motion} />
      </group>
      <Sign id="statue-plate" p={[0, 0.6, 0.81]} w={0.9} h={0.32} ppm={300} paint={paintStatuePlate} />
    </Place>
  )
}
function paintStatuePlate(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#3a3733'
  ctx.fillRect(0, 0, w, h)
  txt(ctx, '책 읽는 소녀', w / 2, h / 2 + 2, { size: h * 0.5, font: 'dohyeon', color: '#e8c66a' })
}

/* ─────────────────────── 백엽상 / 수돗가 / 스탠드 ─────────────────────── */
function WeatherBox() {
  const prims = useMemo(() => {
    const p: Prim[] = []
    const X = 24,
      Z = -57.5
    for (const dx of [-0.35, 0.35]) for (const dz of [-0.3, 0.3]) p.push(box([X + dx, 0.6, Z + dz], [0.08, 1.2, 0.08], '#f3f3ef'))
    p.push(box([X, 1.55, Z], [0.95, 0.75, 0.8], '#f7f7f3', { col: true }))
    p.push(box([X, 1.98, Z], [1.1, 0.08, 0.95], '#ececE6'))
    for (let i = 0; i < 6; i++) p.push(box([X, 1.25 + i * 0.1, Z + 0.41], [0.85, 0.03, 0.04], '#dcdcd5', { r: [0.5, 0, 0] }))
    return p
  }, [])
  return <Merged prims={prims} />
}

function WaterTrough() {
  const X = -42,
    Z = -61.2
  const prims = useMemo(() => {
    const p: Prim[] = []
    p.push(box([X, 0.45, Z], [5.5, 0.9, 1.1], '#bdb7ab', { col: true }))
    p.push(box([X, 0.86, Z], [5.2, 0.1, 0.8], '#8fa8b5'))
    p.push(box([X, 1.4, Z - 0.48], [5.5, 1.0, 0.15], '#bdb7ab'))
    for (let i = 0; i < 6; i++) {
      const x = X - 2.2 + i * 0.88
      p.push(cyl([x, 1.25, Z - 0.3], 0.06, 0.3, '#c0c4c6', { seg: 6, r: [Math.PI / 2, 0, 0] }))
      p.push(cyl([x, 1.38, Z - 0.3], 0.1, 0.05, '#d63c35', { seg: 6 }))
    }
    p.push(box([X + 2.3, 1.2, Z - 0.2], [0.12, 0.08, 0.12], '#ff9fc0'))
    return p
  }, [])
  return (
    <>
      <Merged prims={prims} />
      <Sign id="trough-sign" p={[X, 1.75, Z - 0.4]} w={2.4} h={0.36} ppm={200} paint={(ctx, w, h) => {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, w, h)
        txt(ctx, '물을 아껴 씁시다', w / 2, h / 2 + 2, { size: h * 0.6, font: 'dohyeon', color: '#1d6fa5', maxW: w * 0.9 })
      }} />
    </>
  )
}

/** 운동장 서쪽 계단식 스탠드 */
function Stands() {
  const prims = useMemo(() => {
    const p: Prim[] = []
    const x0 = YARD.minX + 0.6
    for (let i = 0; i < 3; i++) {
      const h = 0.4 * (i + 1)
      p.push(box([x0 + 2.4 - i * 0.8 - 0.4 + 0.4, h / 2, -34], [0.8, h, 34], i % 2 ? '#c9c2b2' : '#d4cdbd', { col: { camera: false } }))
    }
    return p
  }, [])
  return <Merged prims={prims} />
}

