import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Merged } from '../../engine/Merged'
import { G, box, custom, cyl, rod, sph, type Prim } from '../../engine/geo'
import { Place, toWorld, useColliders, useXF, type LocalBox, type V3 } from '../../engine/place'
import { Sign } from '../../engine/Sign'
import { txt, weather } from '../../engine/textures'
import { useInteractable } from '../../game/interactions'
import { anchors, attachTo, player, runScript } from '../../game/playerState'
import { useGame } from '../../game/store'
import { sfx } from '../../game/sfx'
import { PLAYGROUND } from '../../game/layout'

/** 정글짐 한 칸 크기 (m) */
export const JG = 1.2
const PAINT = ['#e8453c', '#f2b632', '#2f7de1', '#3aa55a', '#ffffff', '#7a5ac8']

export function Playground() {
  return (
    <Place p={[PLAYGROUND.cx, 0, PLAYGROUND.cz]}>
      <TireBorder />
      <JungleGym p={[0, 0, -12]} />
      <Slide p={[-6, 0, 6]} />
      <Swings p={[5, 0, 10]} />
      <Seesaw p={[-6.5, 0, -4.2]} id="seesaw-1" npc />
      <Seesaw p={[-6.5, 0, -0.8]} id="seesaw-2" />
      <PullUpBars p={[8, 0, -3]} />
      <Bench p={[10.4, 0, 14]} id="pg-bench-1" />
      <Bench p={[10.4, 0, 18.5]} id="pg-bench-2" />
      <Sign id="playground-sign" p={[-10.6, 1.6, 19.5]} r={[0, -Math.PI / 2, 0]} w={1.6} h={0.9} ppm={200} paint={paintPlaySign} />
      <Merged prims={[cyl([-10.6, 0.8, 19.0], 0.08, 1.6, '#666', { seg: 6 }), cyl([-10.6, 0.8, 20.0], 0.08, 1.6, '#666', { seg: 6 })]} mat="metal" />
    </Place>
  )
}

function paintPlaySign(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#2f8f5a'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#fffdf0'
  ctx.fillRect(10, 10, w - 20, h - 20)
  txt(ctx, '어린이 놀이터', w / 2, h * 0.36, { size: h * 0.24, font: 'jua', color: '#2f8f5a' })
  txt(ctx, '차례차례 · 안전하게 놀아요', w / 2, h * 0.68, { size: h * 0.13, font: 'dohyeon', color: '#444', maxW: w * 0.85 })
  weather(ctx, w, h, 8, 1)
}

function TireBorder() {
  const { prims, cols } = useMemo(() => {
    const p: Prim[] = []
    const hw = (PLAYGROUND.maxX - PLAYGROUND.minX) / 2
    const hd = (PLAYGROUND.maxZ - PLAYGROUND.minZ) / 2
    let k = 0
    const tire = (x: number, z: number, alongZ: boolean) => {
      const c = k % 3 === 0 ? '#2a2a2a' : PAINT[k % PAINT.length]
      p.push(custom(G.torus(0.2, 6, 14), [x, 0.04, z], [0.7, 0.7, 0.7], c, { r: [0, alongZ ? Math.PI / 2 : 0, 0], j: 0.05 }))
      k++
    }
    for (let x = -hw + 0.5; x <= hw - 0.4; x += 0.95) {
      if (Math.abs(x + 10.8) < 1.6) continue
      tire(x, -hd, false)
      if (x < -8.5 || x > -6) tire(x, hd, false)
    }
    for (let z = -hd + 0.9; z <= hd - 0.9; z += 0.95) {
      if (Math.abs(z - 4) > 2.2 && Math.abs(z + 16) > 2.2) tire(-hw, z, true)
      tire(hw, z, true)
    }
    const cols: LocalBox[] = []
    return { prims: p, cols }
  }, [])
  useColliders(cols)
  return <Merged prims={prims} />
}

/* ─────────────────────── 정글짐 ─────────────────────── */
function JungleGym({ p }: { p: V3 }) {
  const xf = useXF()
  const prims = useMemo(() => {
    const cells: [number, number, number][] = []
    for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) cells.push([i, 0, k])
    for (let i = 1; i < 4; i++) for (let k = 1; k < 4; k++) cells.push([i, 1, k])
    cells.push([2, 2, 2])
    const edges = new Map<string, [V3, V3, number]>()
    const verts = new Map<string, V3>()
    const S = JG
    const o: V3 = [p[0] - 2.5 * S, 0, p[2] - 2.5 * S]
    for (const [ci, cy, ck] of cells) {
      const corners: V3[] = []
      for (const dx of [0, 1]) for (const dy of [0, 1]) for (const dz of [0, 1]) corners.push([ci + dx, cy + dy, ck + dz])
      for (let a = 0; a < 8; a++)
        for (let b = a + 1; b < 8; b++) {
          const A = corners[a],
            B = corners[b]
          const diff = Math.abs(A[0] - B[0]) + Math.abs(A[1] - B[1]) + Math.abs(A[2] - B[2])
          if (diff !== 1) continue
          const key = [A, B].map((v) => v.join(',')).sort().join('|')
          edges.set(key, [A, B, Math.min(A[1], B[1])])
        }
      for (const c of corners) verts.set(c.join(','), c)
    }
    const W = (v: V3): V3 => [o[0] + v[0] * S, v[1] * S + 0.05, o[2] + v[2] * S]
    const out: Prim[] = []
    const layerColor = ['#e8453c', '#2f7de1', '#f2b632', '#3aa55a']
    edges.forEach(([A, B, ly]) => {
      const vertical = A[1] !== B[1]
      const c = vertical ? '#d9dcdc' : layerColor[(ly + (A[0] + A[2]) % 2) % layerColor.length]
      out.push({ ...rod(W(A), W(B), 0.055, c, 6), j: 0.05 })
    })
    verts.forEach((v) => out.push(sph(W(v), 0.1, '#c7cbcb', { w: 6, h: 4 })))
    return out
  }, [p[0], p[2]])
  const cols = useMemo<LocalBox[]>(
    () => [
      { min: [p[0] - 2.5 * JG, 0, p[2] - 2.5 * JG], max: [p[0] + 2.5 * JG, JG + 0.05, p[2] + 2.5 * JG], camera: false },
      { min: [p[0] - 1.5 * JG, 0, p[2] - 1.5 * JG], max: [p[0] + 1.5 * JG, 2 * JG + 0.05, p[2] + 1.5 * JG], camera: false },
      { min: [p[0] - 0.5 * JG, 0, p[2] - 0.5 * JG], max: [p[0] + 0.5 * JG, 3 * JG + 0.05, p[2] + 0.5 * JG], camera: false },
    ],
    [p[0], p[2]],
  )
  useColliders(cols)
  const W = (v: V3) => {
    const w = toWorld(xf, v)
    return new THREE.Vector3(w[0], w[1], w[2])
  }
  useInteractable({
    id: 'junglegym',
    p: [p[0], 1, p[2] + 2.5 * JG + 0.6],
    radius: 2.0,
    height: 2.2,
    label: () => (player.pos.y < 0.6 ? '[E] 정글짐 꼭대기까지 올라가기' : null),
    action: () => {
      sfx.jump()
      runScript(
        [
          { to: W([p[0], 0, p[2] + 2.5 * JG + 0.3]), dur: 0.35, yaw: Math.PI },
          { to: W([p[0], JG + 0.05, p[2] + 2.5 * JG - 0.4]), dur: 0.7, pose: 'climb', yaw: Math.PI },
          { to: W([p[0], JG + 0.05, p[2] + 1.5 * JG + 0.3]), dur: 0.3, yaw: Math.PI },
          { to: W([p[0], 2 * JG + 0.05, p[2] + 1.5 * JG - 0.4]), dur: 0.7, pose: 'climb', yaw: Math.PI },
          { to: W([p[0], 2 * JG + 0.05, p[2] + 0.5 * JG + 0.3]), dur: 0.3, yaw: Math.PI },
          { to: W([p[0], 3 * JG + 0.05, p[2] + 0.5 * JG - 0.3]), dur: 0.7, pose: 'climb', yaw: Math.PI },
          { to: W([p[0], 3 * JG + 0.05, p[2]]), dur: 0.2, yaw: 0 },
        ],
        () => {
          sfx.fanfare()
          useGame.getState().toast('정글짐 꼭대기 정복! 운동장이 한눈에 보여요.', 'good', '🏆')
        },
      )
    },
  })
  return <Merged prims={prims} mat="metal" />
}

/* ─────────────────────── 미끄럼틀 ─────────────────────── */
function Slide({ p }: { p: V3 }) {
  const xf = useXF()
  const H = 2.0
  const prims = useMemo(() => {
    const out: Prim[] = []
    const [x, , z] = p
    // 기둥 + 발판
    for (const dx of [-1.2, 0.2]) for (const dz of [-0.7, 0.7]) out.push(cyl([x + dx, H / 2 + 0.3, z + dz], 0.1, H + 0.6, '#2f7de1', { seg: 8 }))
    out.push(box([x - 0.5, H, z], [1.5, 0.08, 1.5], '#9aa3a8'))
    for (const dz of [-0.7, 0.7]) out.push(box([x - 0.5, H + 0.5, z + dz], [1.4, 0.06, 0.06], '#f2b632'))
    out.push(box([x - 1.2, H + 0.5, z], [0.06, 0.06, 1.4], '#f2b632'))
    // 지붕 (세모)
    out.push({ ...custom(G.tri(), [x - 0.5, H + 1.25, z], [1.0, 1.8, 1.0], '#e8453c'), r: [0, 0, Math.PI / 2] })
    out[out.length - 1].s = [1.0, 1.8, 1.2]
    // 사다리
    for (const dz of [-0.35, 0.35]) out.push(rod([x - 2.0, 0, z + dz], [x - 1.25, H, z + dz], 0.07, '#2f7de1'))
    for (let i = 1; i <= 6; i++) {
      const t = i / 7
      out.push(rod([x - 2.0 + 0.75 * t, H * t, z - 0.35], [x - 2.0 + 0.75 * t, H * t, z + 0.35], 0.05, '#c9cdcd'))
    }
    // 미끄럼판 (스테인리스)
    const len = Math.hypot(4.2, H - 0.35)
    const ang = Math.atan2(H - 0.35, 4.2)
    out.push(box([x + 0.2 + 2.1, (H + 0.35) / 2, z], [len, 0.05, 0.7], '#d7dcde', { r: [0, 0, -ang] }))
    for (const dz of [-0.38, 0.38]) out.push(box([x + 0.2 + 2.1, (H + 0.35) / 2 + 0.12, z + dz], [len, 0.25, 0.05], '#f2b632', { r: [0, 0, -ang] }))
    out.push(box([x + 4.6, 0.33, z], [0.6, 0.05, 0.7], '#d7dcde'))
    out.push(box([x + 4.6, 0.16, z], [0.1, 0.32, 0.6], '#2f7de1'))
    return out
  }, [p[0], p[2]])
  const cols = useMemo<LocalBox[]>(() => {
    const [x, , z] = p
    return [
      { min: [x - 1.35, 0, z - 0.8], max: [x + 0.25, H + 0.05, z + 0.8], camera: false },
      { min: [x + 0.25, 0, z - 0.45], max: [x + 1.6, 1.45, z + 0.45], camera: false },
      { min: [x + 1.6, 0, z - 0.45], max: [x + 3.0, 0.9, z + 0.45], camera: false },
      { min: [x + 3.0, 0, z - 0.45], max: [x + 4.6, 0.4, z + 0.45], camera: false },
    ]
  }, [p[0], p[2]])
  useColliders(cols)
  const W = (v: V3) => {
    const w = toWorld(xf, v)
    return new THREE.Vector3(w[0], w[1], w[2])
  }
  useInteractable({
    id: 'slide',
    p: [p[0] - 2.4, 1, p[2]],
    radius: 1.7,
    height: 1.8,
    label: () => (player.pos.y < 0.6 ? '[E] 미끄럼틀 타기' : null),
    action: () => {
      const [x, , z] = p
      runScript(
        [
          { to: W([x - 2.25, 0, z]), dur: 0.3, yaw: Math.PI / 2 },
          { to: W([x - 1.3, H + 0.05, z]), dur: 1.1, pose: 'climb', yaw: Math.PI / 2 },
          { to: W([x - 0.1, H + 0.05, z]), dur: 0.45, yaw: Math.PI / 2 },
          { to: W([x + 0.4, H - 0.05, z]), dur: 0.25, pose: 'slide', yaw: Math.PI / 2 },
          { to: W([x + 4.2, 0.42, z]), dur: 0.95, pose: 'slide', yaw: Math.PI / 2 },
          { to: W([x + 5.3, 0.0, z]), dur: 0.35, yaw: Math.PI / 2 },
        ],
        () => sfx.pop(),
      )
      setTimeout(() => sfx.boing(0.5), 1900)
    },
  })
  return <Merged prims={prims} mat="metal" />
}

/* ─────────────────────── 그네 ─────────────────────── */
function Swings({ p }: { p: V3 }) {
  const xf = useXF()
  const seatXs = [-2, 0, 2]
  const pivots = useRef<(THREE.Group | null)[]>([])
  const seats = useRef<(THREE.Group | null)[]>([])
  const amp = useRef([0, 0, 0.5])
  const npcSeat = 2
  const prims = useMemo(() => {
    const out: Prim[] = []
    const [x, , z] = p
    for (const sx of [-3.4, 3.4]) {
      out.push(rod([x + sx, 0, z - 1.2], [x + sx, 3.0, z], 0.12, '#e8453c'))
      out.push(rod([x + sx, 0, z + 1.2], [x + sx, 3.0, z], 0.12, '#e8453c'))
    }
    out.push(rod([x - 3.5, 3.0, z], [x + 3.5, 3.0, z], 0.14, '#2f7de1'))
    return out
  }, [p[0], p[2]])
  const cols = useMemo<LocalBox[]>(() => {
    const [x, , z] = p
    const c: LocalBox[] = []
    for (const sx of [-3.4, 3.4]) for (const dz of [-1.1, 1.1]) c.push({ min: [x + sx - 0.15, 0, z + dz - 0.15], max: [x + sx + 0.15, 1.6, z + dz + 0.15], camera: false })
    return c
  }, [p[0], p[2]])
  useColliders(cols)
  const seatPrims = useMemo(() => {
    const out: Prim[] = []
    for (const dx of [-0.25, 0.25]) out.push(cyl([dx, -1.2, 0], 0.03, 2.4, '#b7bcbf', { seg: 4 }))
    out.push(box([0, -2.42, 0], [0.62, 0.06, 0.26], '#3a3a3a'))
    return out
  }, [])
  useEffect(() => {
    seats.current.forEach((s, i) => s && anchors.set(`swing-${i}`, s))
    return () => {
      for (let i = 0; i < 3; i++) anchors.delete(`swing-${i}`)
    }
  }, [])
  const t = useRef(0)
  useFrame((_, dt) => {
    t.current += dt
    pivots.current.forEach((pv, i) => {
      if (!pv) return
      const occupied = i === npcSeat || (player.mode === 'attached' && player.anchor === seats.current[i])
      amp.current[i] += ((occupied ? 0.62 : 0) - amp.current[i]) * Math.min(1, dt * (occupied ? 0.5 : 0.8))
      pv.rotation.x = Math.sin(t.current * 2.0 + i) * amp.current[i]
      const s = seats.current[i]
      if (s) s.userData.swing = Math.cos(t.current * 2.0 + i)
    })
  })
  seatXs.forEach((sx, i) => {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    useInteractable({
      id: `swing-${i}`,
      p: [p[0] + sx, 1.0, p[2]],
      radius: 1.1,
      height: 1.6,
      label: () => (i === npcSeat || player.mode !== 'free' ? null : '[E] 그네 타기'),
      action: () => {
        const s = seats.current[i]
        if (!s) return
        sfx.click()
        const ex = toWorld(xf, [p[0] + sx, 0, p[2] + 1.6])
        attachTo(s, 'swing', { exit: new THREE.Vector3(ex[0], ex[1], ex[2]) })
        useGame.getState().toast('그네 타는 중! E 키나 방향키로 내려요.', 'info', '🎠')
      },
    })
  })
  return (
    <group>
      <Merged prims={prims} mat="metal" />
      {seatXs.map((sx, i) => (
        <group key={i} ref={(el) => (pivots.current[i] = el)} position={[p[0] + sx, 3.0, p[2]]}>
          <Merged prims={seatPrims} mat="metal" />
          <group ref={(el) => (seats.current[i] = el)} position={[0, -2.45, 0]} />
        </group>
      ))}
    </group>
  )
}

/* ─────────────────────── 시소 ─────────────────────── */
function Seesaw({ p, id, npc }: { p: V3; id: string; npc?: boolean }) {
  const xf = useXF()
  const plank = useRef<THREE.Group>(null)
  const endA = useRef<THREE.Group>(null)
  const endB = useRef<THREE.Group>(null)
  const base = useMemo(() => {
    const out: Prim[] = []
    out.push(box([p[0], 0.3, p[2]], [0.3, 0.6, 0.6], '#3aa55a', { col: { camera: false } }))
    out.push(cyl([p[0], 0.62, p[2]], 0.14, 0.7, '#777', { seg: 8, r: [Math.PI / 2, 0, 0] }))
    return out
  }, [p[0], p[2]])
  const plankPrims = useMemo(() => {
    const out: Prim[] = []
    out.push(box([0, 0.05, 0], [3.8, 0.08, 0.32], '#f2b632'))
    for (const sx of [-1, 1]) {
      out.push(box([sx * 1.75, 0.1, 0], [0.4, 0.05, 0.34], '#e8453c'))
      out.push(rod([sx * 1.45, 0.08, -0.15], [sx * 1.45, 0.45, -0.15], 0.04, '#ddd'))
      out.push(rod([sx * 1.45, 0.08, 0.15], [sx * 1.45, 0.45, 0.15], 0.04, '#ddd'))
      out.push(rod([sx * 1.45, 0.45, -0.17], [sx * 1.45, 0.45, 0.17], 0.04, '#ddd'))
    }
    return out
  }, [])
  useEffect(() => {
    if (endA.current) anchors.set(`${id}-a`, endA.current)
    if (endB.current) anchors.set(`${id}-b`, endB.current)
    return () => {
      anchors.delete(`${id}-a`)
      anchors.delete(`${id}-b`)
    }
  }, [id])
  const t = useRef(0)
  const rest = -0.26
  useFrame((_, dt) => {
    if (!plank.current) return
    const riding = player.mode === 'attached' && player.anchor === endA.current
    t.current += dt
    const target = riding && npc ? Math.sin(t.current * 2.4) * 0.26 : rest
    plank.current.rotation.z += (target - plank.current.rotation.z) * Math.min(1, dt * (riding ? 10 : 3))
  })
  useInteractable({
    id,
    p: [p[0] - 1.75, 1, p[2]],
    radius: 1.2,
    height: 1.4,
    label: () => (player.mode === 'free' ? '[E] 시소 타기' : null),
    action: () => {
      if (!npc) {
        sfx.fail()
        useGame.getState().toast('혼자서는 시소가 안 움직여요! 옆 시소의 동창과 함께 타 보세요.', 'info', '⚖️')
        return
      }
      if (!endA.current) return
      sfx.click()
      const ex = toWorld(xf, [p[0] - 1.75, 0, p[2] + 0.9])
      attachTo(endA.current, 'sit', { exit: new THREE.Vector3(ex[0], ex[1], ex[2]), yaw: 0 })
    },
  })
  return (
    <group>
      <Merged prims={base} />
      <group ref={plank} position={[p[0], 0.62, p[2]]}>
        <Merged prims={plankPrims} />
        <group ref={endA} position={[-1.75, 0.08, 0]} rotation-y={Math.PI / 2} />
        <group ref={endB} position={[1.75, 0.08, 0]} rotation-y={-Math.PI / 2} />
      </group>
    </group>
  )
}

/* ─────────────────────── 철봉 ─────────────────────── */
function PullUpBars({ p }: { p: V3 }) {
  const xf = useXF()
  const hang = useRef<THREE.Group>(null)
  const zs = [-2.4, -0.8, 0.8, 2.4]
  const hs = [1.25, 1.55, 1.85]
  const prims = useMemo(() => {
    const out: Prim[] = []
    zs.forEach((z) => out.push(cyl([p[0], 1.0, p[2] + z], 0.1, 2.0, '#2f7de1', { seg: 8, col: { camera: false } })))
    hs.forEach((h, i) => out.push(rod([p[0], h, p[2] + zs[i]], [p[0], h, p[2] + zs[i + 1]], 0.045, '#d9dcdc', 8)))
    return out
  }, [p[0], p[2]])
  useInteractable({
    id: 'pullup',
    p: [p[0] + 0.9, 1, p[2]],
    radius: 1.6,
    height: 2.2,
    label: () => (player.mode === 'free' ? '[E] 철봉 매달리기' : null),
    action: () => {
      if (!hang.current) return
      sfx.click()
      const ex = toWorld(xf, [p[0] + 0.9, 0, p[2]])
      attachTo(hang.current, 'hang', { exit: new THREE.Vector3(ex[0], ex[1], ex[2]) })
      useGame.getState().toast('대롱대롱~ 체력장 오래 매달리기 기록 도전!', 'info', '💪')
    },
  })
  return (
    <group>
      <Merged prims={prims} mat="metal" />
      <group ref={hang} position={[p[0], hs[1], p[2]]} rotation-y={-Math.PI / 2} />
    </group>
  )
}

/* ─────────────────────── 벤치 ─────────────────────── */
export function Bench({ p, id, rotY = 0 }: { p: V3; id: string; rotY?: number }) {
  return (
    <Place p={p} r={rotY}>
      <BenchInner id={id} />
    </Place>
  )
}

function BenchInner({ id }: { id: string }) {
  const xf = useXF()
  const seat = useRef<THREE.Group>(null)
  const prims = useMemo(() => {
    const out: Prim[] = []
    for (let i = 0; i < 3; i++) out.push(box([0.05 - i * 0.16, 0.45, 0], [0.13, 0.05, 1.8], '#8a5a34', { j: 0.08 }))
    for (let i = 0; i < 2; i++) out.push(box([0.3, 0.7 + i * 0.18, 0], [0.05, 0.12, 1.8], '#8a5a34', { j: 0.08 }))
    for (const dz of [-0.75, 0.75]) {
      out.push(box([-0.12, 0.22, dz], [0.06, 0.44, 0.06], '#3a3a3a'))
      out.push(box([0.25, 0.4, dz], [0.06, 0.8, 0.06], '#3a3a3a'))
    }
    return out
  }, [])
  const cols = useMemo<LocalBox[]>(() => [{ min: [-0.3, 0, -0.9], max: [0.33, 0.47, 0.9], camera: false }], [])
  useColliders(cols)
  useInteractable({
    id,
    p: [-0.6, 1, 0],
    radius: 1.4,
    height: 1.3,
    label: () => (player.mode === 'free' ? '[E] 벤치에 앉기' : null),
    action: () => {
      if (!seat.current) return
      const ex = toWorld(xf, [-0.9, 0, 0])
      attachTo(seat.current, 'sit', { exit: new THREE.Vector3(ex[0], ex[1], ex[2]) })
    },
  })
  return (
    <>
      <Merged prims={prims} />
      <group ref={seat} position={[0, 0.4, 0]} rotation-y={-Math.PI / 2} />
    </>
  )
}
