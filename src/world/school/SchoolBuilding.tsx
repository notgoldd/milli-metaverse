import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Merged } from '../../engine/Merged'
import { box, cyl, type Prim } from '../../engine/geo'
import { Col, useColliders, type LocalBox } from '../../engine/place'
import { Sign } from '../../engine/Sign'
import { texMat } from '../../engine/materials'
import { roundRect, txt, weather } from '../../engine/textures'
import { HideWhenInside } from '../HideWhenInside'
import { groundTex, paintClockFace, bookIcon } from '../env/paint'
import { ROOMS, SCHOOL } from '../../game/layout'
import { wallColliders, wallWithHoles, windowPrims, type Hole } from './walls'

const X0 = SCHOOL.minX
const X1 = SCHOOL.maxX
const ZF = SCHOOL.frontZ
const ZB = SCHOOL.backZ
const T = 0.4
const H1 = SCHOOL.floorH
const FY = SCHOOL.floorY
const CW = SCHOOL.corridorWallZ
const ZFc = ZF - T / 2
const ZBc = ZB + T / 2
const WALL = '#f0dfbd'
const INWALL = '#f7f0e0'
const BAND = '#d6b588'
const BASE = '#b3a692'

export const DOOR_W = 1.3
export const DOOR_H = 2.3

/** 교실 문 중심 x */
export function classDoorXs(minX: number, maxX: number) {
  return { front: minX + 1.35, back: maxX - 1.35 }
}

function roomWindows(minX: number, maxX: number, y0: number, y1: number, n = 3): Hole[] {
  const a0 = minX + 0.7
  const a1 = maxX - 0.7
  const gap = 0.35
  const w = (a1 - a0 - gap * (n - 1)) / n
  const out: Hole[] = []
  for (let i = 0; i < n; i++) {
    const a = a0 + i * (w + gap)
    out.push({ a, b: a + w, y0, y1, kind: 'window' })
  }
  return out
}

export function SchoolBuilding() {
  return (
    <group>
      <GroundFloorShell />
      <Entrance />
      <HideWhenInside id="school">
        <UpperFloors />
      </HideWhenInside>
      {/* 바깥에 있을 때 카메라가 윗층 안으로 파고들지 않도록 */}
      <Col p={[0, (H1 + 15.2) / 2, (ZF + ZB) / 2]} s={[X1 - X0, 15.2 - H1, ZF - ZB]} solid={false} camera hideWith="school" />
      <Col p={[0, (H1 + 17.4) / 2, ZF + 0.6]} s={[12, 17.4 - H1, 1.2]} solid={false} camera hideWith="school" />
    </group>
  )
}

/* ─────────────────────── 1층 외벽/내벽/바닥 ─────────────────────── */
function GroundFloorShell() {
  const { prims, glass, cols } = useMemo(() => {
    const prims: Prim[] = []
    const glass: Prim[] = []
    const cols: LocalBox[] = []

    // 정면 벽 구멍들
    const front: Hole[] = []
    for (const r of ROOMS) {
      if (r.id === 'lobby') continue
      front.push(...roomWindows(r.minX, r.maxX, 1.0, 2.75))
    }
    front.push({ a: -5.4, b: -2.8, y0: 1.0, y1: 2.75, kind: 'window' })
    front.push({ a: 2.8, b: 5.4, y0: 1.0, y1: 2.75, kind: 'window' })
    front.push({ a: -2.2, b: 2.2, y0: 0, y1: 2.9, door: true, kind: 'none' })
    front.push({ a: -31.2, b: -28.8, y0: 1.0, y1: 2.75, kind: 'window' })
    front.push({ a: 28.8, b: 31.2, y0: 1.0, y1: 2.75, kind: 'window' })
    prims.push(...wallWithHoles({ axis: 'x', at: ZFc, from: X0, to: X1, thick: T, y0: 0, y1: H1, holes: front, color: WALL }))
    cols.push(...wallColliders({ axis: 'x', at: ZFc, from: X0, to: X1, thick: T, y0: 0, y1: H1, holes: front }))
    for (const h of front) {
      if (h.kind !== 'window') continue
      const w = windowPrims({ axis: 'x', at: ZFc, a: h.a, b: h.b, y0: h.y0, y1: h.y1, panes: h.b - h.a > 2 ? 2 : 2 })
      prims.push(...w.frame)
      glass.push(...w.glass)
      // 창턱
      prims.push(box([(h.a + h.b) / 2, h.y0 - 0.04, ZF + 0.08], [h.b - h.a + 0.2, 0.08, 0.22], '#e7e2d6'))
    }
    // 하단 석재 띠 (현관 제외)
    prims.push(box([(X0 - 2.2) / 2, 0.3, ZF + 0.03], [-2.2 - X0, 0.6, 0.08], BASE))
    prims.push(box([(X1 + 2.2) / 2, 0.3, ZF + 0.03], [X1 - 2.2, 0.6, 0.08], BASE))
    // 홈통
    for (const x of [-31.7, 31.7, -6.3, 6.3]) prims.push(cyl([x, 7.5, ZF + 0.12], 0.14, 15, '#c9c3b6', { seg: 8 }))

    // 뒷벽 (복도 창문)
    const back: Hole[] = []
    for (let x = -26; x <= 26; x += 4.33) back.push({ a: x - 1.2, b: x + 1.2, y0: 1.25, y1: 2.7, kind: 'window' })
    prims.push(...wallWithHoles({ axis: 'x', at: ZBc, from: X0, to: X1, thick: T, y0: 0, y1: H1, holes: back, color: WALL }))
    cols.push(...wallColliders({ axis: 'x', at: ZBc, from: X0, to: X1, thick: T, y0: 0, y1: H1, holes: back }))
    for (const h of back) {
      const w = windowPrims({ axis: 'x', at: ZBc, a: h.a, b: h.b, y0: h.y0, y1: h.y1 })
      prims.push(...w.frame)
      glass.push(...w.glass)
    }
    prims.push(box([0, 0.3, ZB - 0.03], [X1 - X0, 0.6, 0.08], BASE))

    // 옆벽
    for (const sx of [-1, 1]) {
      const at = sx * (X1 - T / 2)
      const holes: Hole[] = [
        { a: -76.2, b: -74.1, y0: 1.2, y1: 2.7, kind: 'window' },
        { a: -70.5, b: -66.5, y0: 1.0, y1: 2.75, kind: 'window' },
      ]
      prims.push(...wallWithHoles({ axis: 'z', at, from: ZB, to: ZF, thick: T, y0: 0, y1: H1, holes, color: WALL }))
      cols.push(...wallColliders({ axis: 'z', at, from: ZB, to: ZF, thick: T, y0: 0, y1: H1, holes }))
      for (const h of holes) {
        const w = windowPrims({ axis: 'z', at, a: h.a, b: h.b, y0: h.y0, y1: h.y1 })
        prims.push(...w.frame)
        glass.push(...w.glass)
      }
    }

    // 교실 칸막이 벽
    const inZ0 = CW + 0.125
    const inZ1 = ZF - T
    for (const x of [-28, -17, -6, 6, 17, 28]) {
      prims.push(box([x, H1 / 2, (inZ0 + inZ1) / 2], [0.25, H1, inZ1 - inZ0], INWALL))
      cols.push({ min: [x - 0.125, 0, inZ0], max: [x + 0.125, H1, inZ1] })
    }

    // 복도 벽 (문 구멍 포함)
    const doorHoles: Hole[] = []
    for (const r of ROOMS) {
      if (r.theme) {
        const d = classDoorXs(r.minX, r.maxX)
        doorHoles.push({ a: d.front - DOOR_W / 2, b: d.front + DOOR_W / 2, y0: 0, y1: DOOR_H, door: true, kind: 'door' })
        doorHoles.push({ a: d.back - DOOR_W / 2, b: d.back + DOOR_W / 2, y0: 0, y1: DOOR_H, door: true, kind: 'door' })
      }
    }
    // 잠긴 문 (교무실/타임캡슐/보건실) — 구멍은 시각용, 충돌은 막음
    const locked: Hole[] = [
      { a: -30.6, b: -29.3, y0: 0, y1: DOOR_H, kind: 'door' },
      { a: 17.7, b: 19.0, y0: 0, y1: DOOR_H, kind: 'door' },
      { a: 29.3, b: 30.6, y0: 0, y1: DOOR_H, kind: 'door' },
    ]
    for (const seg of [
      [X0 + T, -6],
      [6, X1 - T],
    ] as const) {
      const holes = [...doorHoles, ...locked].filter((h) => h.a >= seg[0] && h.b <= seg[1])
      prims.push(...wallWithHoles({ axis: 'x', at: CW, from: seg[0], to: seg[1], thick: 0.25, y0: 0, y1: H1, holes, color: INWALL }))
      cols.push(...wallColliders({ axis: 'x', at: CW, from: seg[0], to: seg[1], thick: 0.25, y0: 0, y1: H1, holes: holes.filter((h) => h.door) }))
    }
    // 문틀
    for (const h of [...doorHoles, ...locked]) {
      const cx = (h.a + h.b) / 2
      for (const side of [-1, 1]) prims.push(box([cx + side * (DOOR_W / 2 + 0.04), DOOR_H / 2, CW], [0.08, DOOR_H, 0.33], '#a07a4c'))
      prims.push(box([cx, DOOR_H + 0.04, CW], [DOOR_W + 0.16, 0.08, 0.33], '#a07a4c'))
    }
    // 잠긴 문짝
    for (const h of locked) {
      const cx = (h.a + h.b) / 2
      prims.push(box([cx, DOOR_H / 2 + 0.02, CW - 0.06], [DOOR_W, DOOR_H - 0.04, 0.05], '#b98b57'))
      prims.push(box([cx, DOOR_H * 0.72, CW - 0.09], [DOOR_W * 0.6, 0.7, 0.01], '#cfe3e8'))
      prims.push(box([cx + DOOR_W * 0.38, 1.0, CW - 0.1], [0.04, 0.2, 0.03], '#777'))
    }

    // 바닥 슬래브
    prims.push(box([0, FY / 2 - 0.01, (ZF + ZB) / 2], [X1 - X0, FY, ZF - ZB], '#a8a196'))
    cols.push({ min: [X0 + T, -0.6, ZB + T], max: [X1 - T, FY, ZF - 0.05], camera: false })

    return { prims, glass, cols }
  }, [])
  useColliders(cols)

  const wood = groundTex.wood()
  const terrazzo = groundTex.terrazzo()
  const woodMat = useMemo(() => texMat(wood, { rough: 0.6 }), [wood])
  const terMat = useMemo(() => texMat(terrazzo, { rough: 0.45 }), [terrazzo])

  return (
    <group>
      <Merged prims={prims} />
      <Merged prims={glass} mat="glass" cast={false} receive={false} />
      {/* 교실 나무 바닥 */}
      {ROOMS.filter((r) => r.id !== 'lobby').map((r) => (
        <mesh key={r.id} rotation-x={-Math.PI / 2} position={[(r.minX + r.maxX) / 2, FY + 0.005, (CW + 0.125 + ZF - T) / 2]} material={woodMat} receiveShadow>
          <planeGeometry args={[r.maxX - r.minX - 0.25, ZF - T - CW - 0.125]} />
        </mesh>
      ))}
      {[
        [-30, 3.8],
        [30, 3.8],
      ].map(([x, w], i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[x, FY + 0.005, (CW + 0.125 + ZF - T) / 2]} material={woodMat} receiveShadow>
          <planeGeometry args={[w, ZF - T - CW - 0.125]} />
        </mesh>
      ))}
      {/* 복도/현관 테라조 바닥 */}
      <mesh rotation-x={-Math.PI / 2} position={[0, FY + 0.006, (CW + ZB + T) / 2]} material={terMat} receiveShadow>
        <planeGeometry args={[X1 - X0 - 0.8, CW - (ZB + T)]} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, FY + 0.006, (CW + ZF - T) / 2]} material={terMat} receiveShadow>
        <planeGeometry args={[11.75, ZF - T - CW]} />
      </mesh>
    </group>
  )
}

/* ─────────────────────── 중앙현관 ─────────────────────── */
function Entrance() {
  const prims = useMemo(() => {
    const p: Prim[] = []
    p.push(box([0, FY / 2, ZF + 1.3], [9.2, FY, 2.6], '#bdb6a9', { col: { camera: false } }))
    p.push(box([0, 3.17, ZF + 1.5], [9.6, 0.42, 3.0], '#e9dcc0', { col: { solid: false, camera: false } }))
    p.push(box([0, 2.94, ZF + 1.5], [9.4, 0.05, 2.9], '#f5f0e4'))
    for (const sx of [-1, 1]) {
      p.push(cyl([sx * 4.0, 1.56, ZF + 2.55], 0.45, 2.9, '#ece4d4', { seg: 16, col: { camera: false } }))
      p.push(box([sx * 4.0, 0.2, ZF + 2.55], [0.6, 0.15, 0.6], '#c9c0ae'))
    }
    // 현관문 틀(열린 상태의 미닫이 유리문)
    p.push(box([0, 2.85, ZF - 0.2], [4.4, 0.1, 0.18], '#c9cdcb'))
    for (const sx of [-1, 1]) p.push(box([sx * 2.2, 1.45, ZF - 0.2], [0.1, 2.9, 0.18], '#c9cdcb'))
    // 발판 매트
    p.push(box([0, FY + 0.01, ZF + 0.8], [3.2, 0.02, 1.2], '#6b6f62'))
    return p
  }, [])
  return (
    <group>
      <Merged prims={prims} />
      <Sign
        id="sign-entrance"
        p={[0, 3.17, ZF + 3.01]}
        w={5.6}
        h={0.36}
        paint={(ctx, w, h) => {
          ctx.fillStyle = '#e9dcc0'
          ctx.fillRect(0, 0, w, h)
          txt(ctx, '밀 리 초 등 학 교   중 앙 현 관', w / 2, h / 2 + 2, { size: h * 0.62, font: 'dohyeon', color: '#5a4a35', maxW: w * 0.95 })
        }}
      />
    </group>
  )
}

/* ─────────────────────── 2~4층, 지붕, 시계탑 ─────────────────────── */
function UpperFloors() {
  const { prims, panes } = useMemo(() => {
    const p: Prim[] = []
    const panes: Prim[] = []
    const top = SCHOOL.floorH * SCHOOL.floors
    p.push(box([0, (H1 + top) / 2, (ZF + ZB) / 2], [X1 - X0, top - H1, ZF - ZB], WALL))
    // 층 띠
    for (let f = 1; f <= SCHOOL.floors; f++) {
      const y = f * SCHOOL.floorH
      p.push(box([0, y - 0.02, ZF + 0.05], [X1 - X0 + 0.16, 0.3, 0.12], BAND))
      p.push(box([0, y - 0.02, ZB - 0.05], [X1 - X0 + 0.16, 0.3, 0.12], BAND))
      p.push(box([X0 - 0.05, y - 0.02, (ZF + ZB) / 2], [0.12, 0.3, ZF - ZB + 0.16], BAND))
      p.push(box([X1 + 0.05, y - 0.02, (ZF + ZB) / 2], [0.12, 0.3, ZF - ZB + 0.16], BAND))
    }
    // 옥상 난간 + 지붕(초록 방수 페인트)
    const pt = 0.35
    p.push(box([0, top + 0.4, ZF - pt / 2], [X1 - X0, 0.8, pt], WALL))
    p.push(box([0, top + 0.4, ZB + pt / 2], [X1 - X0, 0.8, pt], WALL))
    p.push(box([X0 + pt / 2, top + 0.4, (ZF + ZB) / 2], [pt, 0.8, ZF - ZB], WALL))
    p.push(box([X1 - pt / 2, top + 0.4, (ZF + ZB) / 2], [pt, 0.8, ZF - ZB], WALL))
    p.push(box([0, top + 0.84, ZF - pt / 2], [X1 - X0 + 0.1, 0.08, pt + 0.1], '#f4efe6'))
    p.push(box([0, top + 0.84, ZB + pt / 2], [X1 - X0 + 0.1, 0.08, pt + 0.1], '#f4efe6'))
    p.push(box([0, top + 0.03, (ZF + ZB) / 2], [X1 - X0 - 0.7, 0.06, ZF - ZB - 0.7], '#74a477'))
    // 옥상 계단실, 물탱크
    p.push(box([20, top + 1.4, -71.5], [6, 2.8, 4], WALL))
    p.push(box([20, top + 2.85, -71.5], [6.3, 0.12, 4.3], BAND))
    p.push(box([20, top + 1.1, -69.45], [1.1, 2.1, 0.06], '#8aa0a8'))
    p.push(cyl([-18, top + 1.3, -72], 2.6, 2.4, '#6fa6c9', { seg: 16 }))
    p.push(cyl([-18, top + 2.55, -72], 2.7, 0.15, '#5d93b5', { seg: 16 }))
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) p.push(box([-18 + dx * 0.9, top + 0.1, -72 + dz * 0.9], [0.2, 0.2, 0.2], '#888'))

    // 정면 창문 (2~4층)
    const winHoles: Hole[] = []
    for (const r of ROOMS) {
      if (r.id === 'lobby') continue
      winHoles.push(...roomWindows(r.minX, r.maxX, 0, 0))
    }
    winHoles.push({ a: -31.2, b: -28.8, y0: 0, y1: 0 }, { a: 28.8, b: 31.2, y0: 0, y1: 0 })
    for (let f = 1; f < SCHOOL.floors; f++) {
      const base = f * SCHOOL.floorH
      for (const h of winHoles) {
        const w = windowPrims({ axis: 'x', at: ZF + 0.05, a: h.a, b: h.b, y0: base + 1.0, y1: base + 2.75, depth: 0.08, frame: '#eceeea' })
        p.push(...w.frame)
        panes.push(...w.glass.map((g) => ({ ...g, c: '#6f93a6', j: 0.12 })))
        p.push(box([(h.a + h.b) / 2, base + 0.94, ZF + 0.12], [h.b - h.a + 0.2, 0.07, 0.2], '#e7e2d6'))
      }
      // 뒤쪽 복도 창
      for (let x = -26; x <= 26; x += 4.33) {
        const w = windowPrims({ axis: 'x', at: ZB - 0.05, a: x - 1.2, b: x + 1.2, y0: base + 1.25, y1: base + 2.7, depth: 0.08, frame: '#eceeea' })
        p.push(...w.frame)
        panes.push(...w.glass.map((g) => ({ ...g, c: '#6f93a6', j: 0.12 })))
      }
      for (const sx of [-1, 1]) {
        const w = windowPrims({ axis: 'z', at: sx * (X1 + 0.05), a: -70.5, b: -66.5, y0: base + 1.0, y1: base + 2.75, depth: 0.08, frame: '#eceeea' })
        p.push(...w.frame)
        panes.push(...w.glass.map((g) => ({ ...g, c: '#6f93a6', j: 0.12 })))
      }
    }

    // 중앙 시계탑 (정면으로 1.2m 돌출)
    const TZ = ZF + 0.6
    p.push(box([0, (H1 + 17.2) / 2, TZ], [12, 17.2 - H1, 1.2], '#f4e7cb'))
    p.push(box([0, 17.35, TZ - 0.2], [12.4, 0.3, 1.8], BAND))
    p.push(box([0, 17.6, TZ - 0.2], [6, 0.2, 1.2], '#f4efe6'))
    for (const sx of [-1, 1]) p.push(box([sx * 5.85, (H1 + 17.2) / 2, TZ + 0.62], [0.3, 17.2 - H1, 0.12], BAND))
    // 계단실 세로 창
    const sw = windowPrims({ axis: 'x', at: TZ + 0.62, a: -1.5, b: 1.5, y0: 4.4, y1: 11.3, depth: 0.08, frame: '#eceeea', panes: 2 })
    p.push(...sw.frame)
    panes.push(...sw.glass.map((g) => ({ ...g, c: '#6f93a6', j: 0.1 })))
    for (const y of [6.6, 9.0]) p.push(box([0, y, TZ + 0.66], [3, 0.06, 0.06], '#eceeea'))
    // 시계 테두리
    p.push(cyl([0, 15.6, TZ + 0.62], 2.25, 0.12, '#3d3a36', { seg: 32, r: [Math.PI / 2, 0, 0] }))
    return { prims: p, panes }
  }, [])

  return (
    <group>
      <Merged prims={prims} />
      <Merged prims={panes} mat="glossy" cast={false} />
      <Sign id="school-name" p={[0, 12.95, ZF + 1.23]} w={10.4} h={1.6} ppm={120} transparent paint={paintSchoolName} cast />
      <Sign id="school-banner" p={[18, 9.15, ZF + 0.14]} w={17} h={1.45} ppm={90} paint={paintBanner} />
      <TowerClock />
    </group>
  )
}

function paintSchoolName(ctx: CanvasRenderingContext2D, w: number, h: number) {
  bookIcon(ctx, h * 0.55, h / 2, h * 0.78, '#2b2118', '#ffd43b')
  txt(ctx, '밀리초등학교', w / 2 + h * 0.4, h / 2 + 4, { size: h * 0.7, font: 'blackhan', color: '#2d3f73', maxW: w - h * 1.3, stroke: '#f6eedc', strokeW: h * 0.05, letterSpacing: h * 0.06 })
}

function paintBanner(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#fffdf6'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#d93030'
  ctx.beginPath()
  ctx.arc(h * 0.62, h / 2, h * 0.36, 0, Math.PI * 2)
  ctx.fill()
  txt(ctx, '축', h * 0.62, h / 2 + 2, { size: h * 0.46, font: 'blackhan', color: '#fff' })
  txt(ctx, '15년 만의 학습만화 동창회', h * 1.2 + (w - h * 1.3) * 0.36, h * 0.5, { size: h * 0.5, font: 'blackhan', color: '#1d3f9a', maxW: (w - h * 1.3) * 0.68 })
  txt(ctx, '다시 등교를 환영합니다!', h * 1.2 + (w - h * 1.3) * 0.84, h * 0.52, { size: h * 0.34, font: 'dohyeon', color: '#d93030', maxW: (w - h * 1.3) * 0.3 })
  ctx.strokeStyle = '#cfc6b0'
  ctx.lineWidth = 6
  ctx.strokeRect(3, 3, w - 6, h - 6)
  // 끈
  ctx.fillStyle = '#888'
  for (const x of [8, w - 16]) {
    ctx.fillRect(x, 4, 8, 8)
    ctx.fillRect(x, h - 12, 8, 8)
  }
  weather(ctx, w, h, 9, 0.5)
}

function TowerClock() {
  const hourRef = useRef<THREE.Mesh>(null)
  const minRef = useRef<THREE.Mesh>(null)
  const z = ZF + 1.3
  useFrame(() => {
    const d = new Date()
    const m = d.getMinutes() + d.getSeconds() / 60
    const hh = (d.getHours() % 12) + m / 60
    if (minRef.current) minRef.current.rotation.z = -(m / 60) * Math.PI * 2
    if (hourRef.current) hourRef.current.rotation.z = -(hh / 12) * Math.PI * 2
  })
  const handMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2b2b2b', roughness: 0.5 }), [])
  return (
    <group position={[0, 15.6, z]}>
      <Sign id="clock-face-tower" p={[0, 0, 0]} w={2.0} h={2.0} ppm={200} paint={paintClockFace} />
      <ClockHands hourRef={hourRef} minRef={minRef} mat={handMat} scale={1} />
    </group>
  )
}

/** 시계 바늘 (그룹 원점이 회전축) */
export function ClockHands({ hourRef, minRef, mat, scale }: { hourRef: React.RefObject<THREE.Mesh | null>; minRef: React.RefObject<THREE.Mesh | null>; mat: THREE.Material; scale: number }) {
  return (
    <>
      <mesh ref={hourRef as React.RefObject<THREE.Mesh>} position={[0, 0, 0.03 * scale]}>
        <mesh material={mat} position={[0, 0.22 * scale, 0]}>
          <boxGeometry args={[0.09 * scale, 0.5 * scale, 0.02 * scale]} />
        </mesh>
      </mesh>
      <mesh ref={minRef as React.RefObject<THREE.Mesh>} position={[0, 0, 0.05 * scale]}>
        <mesh material={mat} position={[0, 0.33 * scale, 0]}>
          <boxGeometry args={[0.06 * scale, 0.72 * scale, 0.02 * scale]} />
        </mesh>
      </mesh>
    </>
  )
}

export { roundRect }
