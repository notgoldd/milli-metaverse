import { useMemo } from 'react'
import { Merged } from '../../engine/Merged'
import { box, cyl, rod, sagWire, type Prim } from '../../engine/geo'
import { Col, useColliders, type LocalBox, type V3 } from '../../engine/place'
import { Sign } from '../../engine/Sign'
import { roundRect, txt } from '../../engine/textures'
import { useInteractable } from '../../game/interactions'
import { useGame } from '../../game/store'
import { sfx } from '../../game/sfx'
import { CROSSWALK, ROAD, SIDEWALK_N, SIDEWALK_S, WORLD_BOUNDS, YARD } from '../../game/layout'

const POLE_XS = [-56, -36, -16, 8, 28, 48]
const POLE_Z = ROAD.maxZ + 0.7

export function StreetProps() {
  const { prims, metal, cols } = useMemo(() => {
    const p: Prim[] = []
    const m: Prim[] = []
    const cols: LocalBox[] = []
    // 전봇대 + 전선
    for (const x of POLE_XS) {
      p.push(cyl([x, 4.5, POLE_Z], 0.36, 9, '#b9b4aa', { seg: 10, taper: 0.7 }))
      p.push(box([x, 8.2, POLE_Z], [2.6, 0.14, 0.14], '#8a857c'))
      p.push(box([x, 7.4, POLE_Z], [1.8, 0.12, 0.12], '#8a857c'))
      for (const dx of [-1.1, -0.4, 0.4, 1.1]) p.push(cyl([x + dx, 8.33, POLE_Z], 0.1, 0.14, '#f1f1ea', { seg: 6 }))
      if (x % 3 === 0) {
        p.push(cyl([x + 0.55, 6.4, POLE_Z + 0.3], 0.6, 0.9, '#7c8b8e', { seg: 10 }))
        p.push(cyl([x + 0.55, 6.9, POLE_Z + 0.3], 0.62, 0.08, '#6a7779', { seg: 10 }))
      }
      // 전단지 흔적
      p.push(box([x, 1.7, POLE_Z - 0.18], [0.3, 0.4, 0.02], '#fff7d6', { r: [0, 0, 0.05] }))
      p.push(box([x, 2.2, POLE_Z - 0.17], [0.25, 0.3, 0.02], '#ffd8e4', { r: [0, 0, -0.08] }))
      cols.push({ min: [x - 0.2, 0, POLE_Z - 0.2], max: [x + 0.2, 4, POLE_Z + 0.2], camera: false })
    }
    for (let i = 0; i < POLE_XS.length - 1; i++) {
      const a = POLE_XS[i],
        b = POLE_XS[i + 1]
      for (const [dx, y] of [
        [-1.1, 8.38],
        [1.1, 8.38],
        [0.4, 8.38],
        [-0.6, 7.45],
      ] as [number, number][])
        p.push(...sagWire([a + dx, y, POLE_Z], [b + dx, y, POLE_Z], 0.7, 0.03, '#2a2a2a', 8))
    }
    // 학교 쪽으로 넘어가는 전선
    p.push(...sagWire([8, 8.38, POLE_Z], [26, 9, YARD.maxZ - 3], 1.2, 0.03, '#2a2a2a', 10))

    // 보행자 신호등
    const light = (x: number, z: number, face: number): void => {
      m.push(cyl([x, 1.6, z], 0.14, 3.2, '#e5e3dc', { seg: 8 }))
      p.push(box([x, 2.75, z], [0.42, 0.95, 0.3], '#2f3135'))
      p.push(box([x, 2.98, z + face * 0.16], [0.32, 0.36, 0.02], '#3a1414'))
      p.push(box([x, 2.52, z + face * 0.16], [0.32, 0.36, 0.02], '#1fdc7a'))
      cols.push({ min: [x - 0.15, 0, z - 0.15], max: [x + 0.15, 3, z + 0.15], camera: false })
    }
    light(CROSSWALK.maxX + 0.8, SIDEWALK_N.maxZ - 0.6, 1)
    light(CROSSWALK.minX - 0.8, SIDEWALK_S.minZ + 0.6, -1)
    // 어린이 보호구역 표지판
    m.push(cyl([CROSSWALK.minX - 2.2, 1.5, SIDEWALK_N.maxZ - 0.5], 0.09, 3.0, '#d9dcdc', { seg: 6 }))
    m.push(cyl([CROSSWALK.maxX + 3.2, 1.5, SIDEWALK_S.minZ + 0.5], 0.09, 3.0, '#d9dcdc', { seg: 6 }))
    cols.push({ min: [CROSSWALK.minX - 2.35, 0, SIDEWALK_N.maxZ - 0.65], max: [CROSSWALK.minX - 2.05, 2.5, SIDEWALK_N.maxZ - 0.35], camera: false })
    // 노란 보행자 안전 펜스 (학교 쪽 인도)
    for (const [x0, x1] of [
      [-40, CROSSWALK.minX - 0.6],
      [CROSSWALK.maxX + 0.6, 40],
    ]) {
      const n = Math.round((x1 - x0) / 2)
      for (let i = 0; i <= n; i++) m.push(box([x0 + ((x1 - x0) * i) / n, 0.6, SIDEWALK_N.maxZ - 0.3], [0.08, 1.0, 0.08], '#f2c230'))
      for (const y of [0.35, 0.95]) m.push(box([(x0 + x1) / 2, y + 0.12, SIDEWALK_N.maxZ - 0.3], [x1 - x0, 0.06, 0.06], '#f2c230'))
      for (let i = 0; i < n; i++) {
        const xa = x0 + ((x1 - x0) * i) / n
        const xb = x0 + ((x1 - x0) * (i + 1)) / n
        m.push(rod([xa, 0.47, SIDEWALK_N.maxZ - 0.3], [xb, 1.07, SIDEWALK_N.maxZ - 0.3], 0.04, '#3aa55a'))
        m.push(rod([xa, 1.07, SIDEWALK_N.maxZ - 0.3], [xb, 0.47, SIDEWALK_N.maxZ - 0.3], 0.04, '#3aa55a'))
      }
      cols.push({ min: [x0, 0, SIDEWALK_N.maxZ - 0.4], max: [x1, 2.2, SIDEWALK_N.maxZ - 0.2], camera: false })
    }
    // 우체통
    p.push(box([8.5, 0.12 + 0.55, -3.8], [0.6, 1.1, 0.5], '#d6281b'))
    p.push({ ...cyl([8.5, 1.22, -3.8], 0.62, 0.5, '#d6281b', { seg: 16 }), r: [0, 0, Math.PI / 2], s: [0.62, 0.62, 0.52] })
    p.push(box([8.5, 0.98, -3.54], [0.36, 0.05, 0.02], '#1a1a1a'))
    cols.push({ min: [8.15, 0, -4.1], max: [8.85, 1.6, -3.5], camera: false })
    // 쓰레기통 + 자전거 거치
    for (const x of [-20, 20]) {
      m.push(cyl([x, 0.55, SIDEWALK_S.minZ + 0.8], 0.5, 0.85, '#2f7d4f', { seg: 10 }))
      cols.push({ min: [x - 0.25, 0, SIDEWALK_S.minZ + 0.55], max: [x + 0.25, 1, SIDEWALK_S.minZ + 1.05], camera: false })
    }
    return { prims: p, metal: m, cols }
  }, [])
  useColliders(cols)
  useInteractable({
    id: 'postbox',
    p: [8.5, 1, -2.9],
    radius: 1.5,
    height: 1.9,
    label: '[E] 동창회 초대장 보내기 (준비중)',
    action: () => {
      sfx.click()
      useGame.getState().openModal({ type: 'invitation' })
    },
  })
  return (
    <group>
      <Merged prims={prims} />
      <Merged prims={metal} mat="metal" />
      <Sign id="sign-schoolzone" p={[CROSSWALK.minX - 2.2, 2.6, SIDEWALK_N.maxZ - 0.42]} w={0.9} h={1.05} ppm={260} paint={paintSchoolZone} />
      <Sign id="sign-schoolzone-s" p={[CROSSWALK.maxX + 3.2, 2.6, SIDEWALK_S.minZ + 0.42]} r={[0, Math.PI, 0]} w={0.9} h={1.05} ppm={260} paint={paintSchoolZone} />
      <Sign id="postbox-label" p={[8.5, 0.6, -3.54]} w={0.42} h={0.5} ppm={300} paint={paintPost} />
      {/* 월드 경계 (보이지 않는 벽) */}
      <Col p={[WORLD_BOUNDS.minX, 2, (SIDEWALK_N.minZ + 46) / 2]} s={[0.4, 6, 46 - SIDEWALK_N.minZ]} camera={false} />
      <Col p={[WORLD_BOUNDS.maxX, 2, (SIDEWALK_N.minZ + 46) / 2]} s={[0.4, 6, 46 - SIDEWALK_N.minZ]} camera={false} />
      <Col p={[0, 2, 44]} s={[140, 6, 0.4]} camera={false} />
      <Col p={[0, 2, YARD.minZ - 1]} s={[140, 6, 0.4]} camera={false} />
    </group>
  )
}

function paintSchoolZone(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#ffd400'
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = '#111'
  ctx.lineWidth = 8
  ctx.strokeRect(6, 6, w - 12, h - 12)
  // 아이 둘 아이콘
  ctx.fillStyle = '#111'
  for (const [x, s] of [
    [w * 0.38, 1],
    [w * 0.62, 0.85],
  ] as [number, number][]) {
    ctx.beginPath()
    ctx.arc(x, h * 0.2, 14 * s, 0, Math.PI * 2)
    ctx.fill()
    roundRect(ctx, x - 13 * s, h * 0.26, 26 * s, 48 * s, 8)
    ctx.fill()
    ctx.fillRect(x - 10 * s, h * 0.26 + 44 * s, 8 * s, 30 * s)
    ctx.fillRect(x + 2 * s, h * 0.26 + 44 * s, 8 * s, 30 * s)
  }
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, h * 0.64, w, h * 0.36)
  ctx.strokeRect(6, h * 0.64, w - 12, h * 0.36 - 6)
  txt(ctx, '어린이', w / 2, h * 0.73, { size: h * 0.12, font: 'blackhan', color: '#111' })
  txt(ctx, '보호구역', w / 2, h * 0.88, { size: h * 0.12, font: 'blackhan', color: '#111' })
}
function paintPost(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#d6281b'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.arc(w / 2, h * 0.32, w * 0.22, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#d6281b'
  ctx.lineWidth = 8
  ctx.beginPath()
  ctx.moveTo(w * 0.36, h * 0.3)
  ctx.quadraticCurveTo(w / 2, h * 0.18, w * 0.64, h * 0.3)
  ctx.stroke()
  txt(ctx, '우 편', w / 2, h * 0.72, { size: h * 0.16, font: 'blackhan', color: '#fff' })
  txt(ctx, '초대장 접수', w / 2, h * 0.9, { size: h * 0.1, font: 'jua', color: '#ffe066' })
}

/* ─────────────────────── 일반 상가 건물 ─────────────────────── */
export interface ShopBuildingDef {
  cx: number
  w: number
  d?: number
  floors: number
  color: string
  trim?: string
  ground: { text: string; sub?: string; bg: string; fg: string; font?: 'blackhan' | 'dohyeon' | 'jua'; window?: string }
  upper?: { text: string; bg: string; fg: string }[]
  barber?: boolean
  frontZ?: number
  facing?: 1 | -1
}

export function ShopBuilding({ def }: { def: ShopBuildingDef }) {
  const { w, floors, color } = def
  const d = def.d ?? 10
  const fz = def.frontZ ?? 20
  const face = def.facing ?? -1
  const fh = 3.2
  const H = floors * fh
  // 로컬: 정면이 face 방향
  const z0 = fz
  const zc = fz - face * (d / 2)
  const prims = useMemo(() => {
    const p: Prim[] = []
    p.push(box([def.cx, H / 2, zc], [w, H, d], color, { col: true }))
    p.push(box([def.cx, H + 0.35, zc], [w + 0.2, 0.7, d + 0.2], def.trim ?? '#d9cbb4'))
    // 1층 유리 + 문
    p.push(box([def.cx, 1.35, z0 + face * 0.03], [w - 1.4, 2.4, 0.05], def.ground.window ?? '#9cc7d2'))
    p.push(box([def.cx + w * 0.3, 1.2, z0 + face * 0.06], [1.1, 2.2, 0.05], '#6d8b96'))
    for (let i = 0; i < 6; i++) p.push(box([def.cx - (w - 1.4) / 2 + (i * (w - 1.4)) / 5, 1.35, z0 + face * 0.07], [0.06, 2.4, 0.05], '#d0d4d4'))
    // 위층 창문
    for (let f = 1; f < floors; f++) {
      const y = f * fh + 1.5
      const n = Math.max(2, Math.floor(w / 3.5))
      for (let i = 0; i < n; i++) {
        const x = def.cx - w / 2 + ((i + 0.5) * w) / n
        p.push(box([x, y, z0 + face * 0.03], [w / n - 1.0, 1.4, 0.06], '#dfe3e3'))
        p.push(box([x, y, z0 + face * 0.05], [w / n - 1.2, 1.25, 0.05], '#6f93a6', { j: 0.1 }))
      }
      p.push(box([def.cx, f * fh, z0 + face * 0.06], [w + 0.1, 0.18, 0.12], def.trim ?? '#d9cbb4'))
    }
    // 옥상 물탱크
    p.push(cyl([def.cx + w * 0.25, H + 1.1, zc - face * 1.5], 1.4, 1.4, '#3d8f5a', { seg: 12 }))
    if (def.barber) {
      p.push(cyl([def.cx - w / 2 + 0.6, 1.5, z0 + face * 0.4], 0.32, 1.6, '#ffffff', { seg: 12 }))
      for (let i = 0; i < 4; i++) p.push(cyl([def.cx - w / 2 + 0.6, 0.9 + i * 0.4, z0 + face * 0.4], 0.33, 0.12, i % 2 ? '#2f5fd8' : '#e03131', { seg: 12, r: [0.3, 0, 0] }))
      p.push(sph3([def.cx - w / 2 + 0.6, 2.4, z0 + face * 0.4]))
    }
    return p
  }, [def, H, d, zc, z0, face, w, color])
  const r: V3 = face === -1 ? [0, Math.PI, 0] : [0, 0, 0]
  return (
    <group>
      <Merged prims={prims} />
      <Sign id={`bld-${def.ground.text}`} p={[def.cx, 3.0, z0 + face * 0.1]} r={r} w={w - 0.6} h={0.95} ppm={110} emissive={0.08} paint={paintGround(def)} />
      {def.upper?.map((u, i) => (
        <Sign key={i} id={`bld-up-${u.text}`} p={[def.cx, (i + 1) * 3.2 + 1.5, z0 + face * 0.09]} r={r} w={Math.min(w - 1.2, 7)} h={0.8} ppm={110} transparent paint={paintWindowLetters(u)} />
      ))}
    </group>
  )
}

function sph3(p: V3): Prim {
  return { ...box(p, [0.36, 0.2, 0.36], '#dcdcdc') }
}

function paintGround(def: ShopBuildingDef) {
  return (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.fillStyle = def.ground.bg
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'
    ctx.lineWidth = 6
    ctx.strokeRect(5, 5, w - 10, h - 10)
    txt(ctx, def.ground.text, w / 2, def.ground.sub ? h * 0.42 : h * 0.54, { size: h * (def.ground.sub ? 0.55 : 0.66), font: def.ground.font ?? 'blackhan', color: def.ground.fg, maxW: w * 0.86 })
    if (def.ground.sub) txt(ctx, def.ground.sub, w / 2, h * 0.82, { size: h * 0.2, font: 'dohyeon', color: def.ground.fg, maxW: w * 0.9 })
  }
}
function paintWindowLetters(u: { text: string; bg: string; fg: string }) {
  return (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = u.bg
    roundRect(ctx, 0, 0, w, h, h * 0.12)
    ctx.fill()
    txt(ctx, u.text, w / 2, h / 2 + 2, { size: h * 0.6, font: 'blackhan', color: u.fg, maxW: w * 0.9 })
  }
}

export const STREET_BUILDINGS: ShopBuildingDef[] = [
  { cx: -53, w: 13, floors: 3, color: '#e8d2b0', ground: { text: '행복슈퍼', sub: '과자 · 음료 · 생필품', bg: '#2b8a3e', fg: '#ffffff' }, upper: [{ text: '미소 피아노', bg: '#fff0f6', fg: '#c2255c' }] },
  { cx: 32, w: 15, floors: 2, color: '#f0e4cc', ground: { text: '꿈나무서점', sub: '참고서 · 학습만화 · 동화책', bg: '#1c5fb8', fg: '#ffffff' }, upper: [{ text: '튼튼 태권도', bg: '#ffffff', fg: '#c92a2a' }] },
  { cx: 50, w: 14, floors: 3, color: '#d9c7b0', ground: { text: '동네미용실', bg: '#f8f0e3', fg: '#862e9c', font: 'jua' }, upper: [{ text: '명문 속셈학원', bg: '#fff9db', fg: '#1d3fbf' }, { text: '주산 · 암산 · 영어', bg: '#e7f5ff', fg: '#1d3fbf' }], barber: true },
]
