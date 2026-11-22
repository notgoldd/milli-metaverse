import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Merged } from '../../engine/Merged'
import { G, box, cone, custom, cyl, rng, sph, type Prim } from '../../engine/geo'
import { Col, Place, useColliders, type LocalBox, type V3 } from '../../engine/place'
import { Sign } from '../../engine/Sign'
import { roundRect, txt, weather } from '../../engine/textures'
import { HideWhenInside } from '../HideWhenInside'
import { priceTag, signboard } from '../env/paint'
import { useInteractable } from '../../game/interactions'
import { useGame } from '../../game/store'
import { buy } from '../../game/actions'
import { PRICES } from '../../game/items'
import { sfx } from '../../game/sfx'
import { SHOP_FRONT_Z, STATIONERY } from '../../game/layout'

const W = STATIONERY.w
const D = STATIONERY.d
const H1 = 3.4
const FL = 0.16
export const GACHA_COLORS = ['#e8453c', '#2f7de1', '#f2b632', '#3aa55a', '#ff6fa8']
export const GACHA_NAMES = ['탱탱볼', '반지·보석', '미니카', '반짝 스티커', '말랑 슬라임']
const CAPSULE_COLORS = ['#ff5a5a', '#ffd23f', '#3fa7ff', '#5ad16b', '#ff8ad8', '#b07cff', '#ff9a3c', '#ffffff']

export function StationeryShop() {
  return (
    <Place p={[STATIONERY.cx, 0, SHOP_FRONT_Z]} r={Math.PI}>
      <Shell />
      <Interior />
      <GachaCorner />
      <FrontDisplay />
      <Freezer p={[3.5, 0.12, 0.85]} />
      <SnackStand />
      <Awning />
      <LotteryBoard />
    </Place>
  )
}

/* ─────────────────────── 건물 ─────────────────────── */
function Shell() {
  const { prims, upper, cols } = useMemo(() => {
    const p: Prim[] = []
    const u: Prim[] = []
    const wall = '#efe3cf'
    p.push(box([0, FL / 2, -D / 2], [W, FL, D], '#b9b2a6'))
    p.push(box([0, H1 / 2, -D + 0.15], [W, H1, 0.3], wall))
    for (const sx of [-1, 1]) {
      p.push(box([sx * (W / 2 - 0.15), H1 / 2, -D / 2], [0.3, H1, D], wall))
      p.push(box([sx * (W / 2 - 0.2), H1 / 2, -0.2], [0.4, H1, 0.4], '#d8cbb4'))
    }
    p.push(box([0, H1 - 0.25, -0.2], [W, 0.5, 0.4], '#d8cbb4'))
    // 바닥 타일 줄눈
    for (let x = -7; x <= 7; x += 1) p.push(box([x, FL + 0.003, -D / 2], [0.02, 0.005, D - 0.4], '#9c968b'))
    // 미닫이 알루미늄 문 (양옆으로 밀어둠)
    for (const sx of [-1, 1]) {
      p.push(box([sx * 6.6, 1.5, -0.35], [1.6, 2.6, 0.05], '#c7cbca'))
      p.push(box([sx * 6.6, 1.5, -0.32], [1.4, 2.4, 0.02], '#9fc6cf'))
    }
    // 2층 (살림집)
    u.push(box([0, H1 + 1.5, -D / 2], [W, 3.0, D], '#f2d6c0'))
    u.push(box([0, H1 + 3.05, -D / 2], [W + 0.2, 0.15, D + 0.2], '#cfa98a'))
    for (const sx of [-1, 1]) {
      u.push(box([sx * 4, H1 + 2.15, 0.02], [2.6, 1.1, 0.06], '#dfe3e3'))
      u.push(box([sx * 4, H1 + 2.15, 0.05], [2.4, 0.95, 0.03], '#7da3b5'))
      u.push(box([sx * 4, H1 + 2.15, 0.07], [0.04, 0.95, 0.03], '#dfe3e3'))
      // 방범창
      for (let k = -5; k <= 5; k++) u.push(box([sx * 4 + k * 0.22, H1 + 2.15, 0.12], [0.025, 1.1, 0.025], '#5a5a5a'))
    }
    // 옥상 물탱크 + 빨랫줄
    u.push(cyl([4.5, H1 + 3.9, -D + 2], 1.5, 1.6, '#3d8f5a', { seg: 14 }))
    u.push(cyl([4.5, H1 + 4.75, -D + 2], 1.55, 0.1, '#2f7a4a', { seg: 14 }))
    u.push(box([-3, H1 + 3.5, -5], [0.06, 0.8, 0.06], '#888'))
    u.push(box([-6, H1 + 3.5, -5], [0.06, 0.8, 0.06], '#888'))
    u.push(box([-4.5, H1 + 3.88, -5], [3, 0.015, 0.015], '#ddd'))
    for (let i = 0; i < 4; i++) u.push(box([-5.6 + i * 0.75, H1 + 3.65, -5], [0.5, 0.42, 0.02], ['#ffffff', '#8fc3e8', '#ffb3c7', '#ffe27a'][i]))
    // 돌출 간판
    u.push(box([W / 2 - 0.3, H1 + 0.9, 0.5], [0.3, 1.5, 0.9], '#ffffff'))
    const cols: LocalBox[] = [
      { min: [-W / 2, -0.5, -D], max: [W / 2, FL, 0], camera: false },
      { min: [-W / 2, 0, -D], max: [W / 2, H1, -D + 0.3] },
      { min: [-W / 2, 0, -D], max: [-W / 2 + 0.3, H1, 0] },
      { min: [W / 2 - 0.3, 0, -D], max: [W / 2, H1, 0] },
      { min: [-W / 2, 0, -0.4], max: [-W / 2 + 0.4, H1, 0] },
      { min: [W / 2 - 0.4, 0, -0.4], max: [W / 2, H1, 0] },
      { min: [-W / 2, H1, -D], max: [W / 2, H1 + 3.1, 0], solid: false, camera: true, hideWith: 'stationery' },
    ]
    return { prims: p, upper: u, cols }
  }, [])
  useColliders(cols)
  return (
    <group>
      <Merged prims={prims} />
      <HideWhenInside id="stationery">
        <Merged prims={upper} />
        <Sign
          id="sign-stationery"
          p={[0, H1 + 0.72, 0.08]}
          w={W - 0.2}
          h={1.35}
          ppm={110}
          emissive={0.12}
          cast
          paint={signboard({
            text: '밀리문방구',
            sub: '문구 · 완구 · 학용품 · 팬시 · 추억의 과자',
            bg: '#fff1b8',
            fg: '#d42a2a',
            border: '#2556a8',
            borderW: 14,
            stroke: '#ffffff',
            subColor: '#2556a8',
            seed: 31,
            letterSpacing: 18,
          })}
        />
        {[1, -1].map((s) => (
          <Sign key={s} id="sign-stationery-side" p={[W / 2 - 0.3 + s * 0.16, H1 + 0.9, 0.5]} r={[0, (s * Math.PI) / 2, 0]} w={0.85} h={1.4} ppm={160} emissive={0.25} paint={paintSideSign} />
        ))}
        <Sign id="stationery-phone" p={[-4, H1 + 2.75, 0.06]} w={2.2} h={0.32} ppm={160} paint={(ctx, w, h) => {
          ctx.fillStyle = '#2556a8'
          ctx.fillRect(0, 0, w, h)
          txt(ctx, '☎ 555-2009  학용품 도매', w / 2, h / 2 + 2, { size: h * 0.6, font: 'dohyeon', color: '#fff', maxW: w * 0.92 })
        }} />
      </HideWhenInside>
    </group>
  )
}

function paintSideSign(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#d42a2a'
  ctx.fillRect(0, 0, w, h * 0.12)
  ctx.fillRect(0, h * 0.88, w, h * 0.12)
  txt(ctx, '문', w / 2, h * 0.34, { size: w * 0.62, font: 'blackhan', color: '#2556a8' })
  txt(ctx, '구', w / 2, h * 0.66, { size: w * 0.62, font: 'blackhan', color: '#2556a8' })
}

/* ─────────────────────── 실내 ─────────────────────── */
function Interior() {
  const { prims, cols } = useMemo(() => {
    const r = rng(41)
    const p: Prim[] = []
    const cols: LocalBox[] = []
    const shelfWood = '#9b7250'
    const goods = ['#ff6b6b', '#ffd43b', '#4dabf7', '#69db7c', '#f783ac', '#9775fa', '#ffa94d', '#ffffff', '#20c997', '#e64980']
    // 뒷벽 선반
    p.push(box([0, 1.4, -D + 0.6], [W - 1.2, 2.6, 0.06], shelfWood))
    for (let i = 0; i < 5; i++) p.push(box([0, FL + 0.3 + i * 0.55, -D + 0.85], [W - 1.2, 0.04, 0.5], shelfWood))
    for (let i = 0; i < 5; i++) {
      let x = -W / 2 + 0.9
      while (x < W / 2 - 0.9) {
        const bw = 0.12 + r() * 0.3
        const bh = 0.2 + r() * 0.28
        p.push(box([x + bw / 2, FL + 0.32 + i * 0.55 + bh / 2, -D + 0.85 + (r() - 0.5) * 0.1], [bw - 0.02, bh, 0.3 + r() * 0.12], goods[Math.floor(r() * goods.length)], { j: 0.08 }))
        x += bw
      }
    }
    cols.push({ min: [-W / 2, 0, -D], max: [W / 2, 2.8, -D + 1.15], camera: false })
    // 왼쪽 벽 걸이 상품 (타공판)
    p.push(box([-W / 2 + 0.33, 1.8, -5], [0.03, 1.6, 7.5], '#d9c9a8'))
    for (let i = 0; i < 40; i++) {
      const z = -8.4 + (i % 10) * 0.75
      const y = 1.2 + Math.floor(i / 10) * 0.38
      p.push(box([-W / 2 + 0.42, y, z], [0.03, 0.3, 0.22], goods[Math.floor(r() * goods.length)]))
      p.push(box([-W / 2 + 0.43, y + 0.05, z], [0.035, 0.12, 0.16], '#ffffff'))
    }
    // 중앙 진열대 (지우개/연필/딱지 바구니)
    p.push(box([-1, 0.5, -5], [4.4, 0.7, 1.4], '#a8805a', { col: { camera: false } }))
    for (let i = 0; i < 8; i++) {
      const x = -2.8 + (i % 4) * 1.2
      const z = -5.35 + Math.floor(i / 4) * 0.7
      p.push(box([x, 0.92, z], [1.0, 0.14, 0.55], ['#e9d8a6', '#cfe8ff', '#ffd6e0', '#d3f9d8'][i % 4]))
      for (let k = 0; k < 9; k++) {
        const kind = i % 4
        const px = x + (r() - 0.5) * 0.8
        const pz = z + (r() - 0.5) * 0.4
        if (kind === 0) p.push(box([px, 1.02, pz], [0.12, 0.05, 0.06], goods[Math.floor(r() * goods.length)]))
        else if (kind === 1) p.push(cyl([px, 1.03, pz], 0.025, 0.4, ['#ffcf33', '#ff6b6b', '#4dabf7'][k % 3], { seg: 6, r: [Math.PI / 2, 0, r() * 3] }))
        else if (kind === 2) p.push(cyl([px, 1.0 + k * 0.012, pz], 0.16, 0.01, goods[k % goods.length], { seg: 10 }))
        else p.push(sph([px, 1.02, pz], 0.05, goods[Math.floor(r() * goods.length)], { w: 6, h: 4 }))
      }
    }
    // 계산대 (오른쪽)
    p.push(box([6.0, 0.55, -4.3], [1.3, 0.9, 3.0], '#8f6a46', { col: { camera: false } }))
    p.push(box([6.0, 1.02, -4.3], [1.4, 0.05, 3.1], '#c9a67c'))
    p.push(box([6.0, 1.15, -3.4], [0.5, 0.25, 0.45], '#e8e0cc'))
    p.push(box([6.0, 1.3, -3.42], [0.45, 0.06, 0.3], '#5a5a5a', { r: [0.3, 0, 0] }))
    p.push(box([5.8, 1.08, -5.1], [0.25, 0.04, 0.18], '#333'))
    // 선풍기
    p.push(cyl([6.2, 1.3, -5.4], 0.06, 0.5, '#ddd', { seg: 6 }))
    p.push(cyl([6.2, 1.62, -5.32], 0.5, 0.05, '#86c5e8', { seg: 14, r: [Math.PI / 2 - 0.2, 0, 0] }))
    // 오른쪽 벽 공책/스케치북 선반
    p.push(box([W / 2 - 0.55, 1.3, -7.5], [0.5, 2.3, 3.4], shelfWood))
    for (let i = 0; i < 4; i++)
      for (let k = 0; k < 12; k++) p.push(box([W / 2 - 0.82, FL + 0.35 + i * 0.52, -9.0 + k * 0.26], [0.04, 0.38, 0.22], goods[(k + i) % goods.length], { j: 0.06 }))
    cols.push({ min: [W / 2 - 0.85, 0, -9.3], max: [W / 2, 2.5, -5.8], camera: false })
    // 천장에 매단 연/공 그물
    for (let i = 0; i < 4; i++) {
      p.push({ ...box([-4 + i * 2.5, 2.7, -3 - (i % 2) * 2.5], [0.6, 0.6, 0.02], goods[i * 2 % goods.length], { r: [0, 0, Math.PI / 4] }) })
      p.push(cyl([-4 + i * 2.5, 3.1, -3 - (i % 2) * 2.5], 0.01, 0.6, '#eee', { seg: 3 }))
    }
    return { prims: p, cols }
  }, [])
  useColliders(cols)
  useInteractable({
    id: 'stationery-counter',
    p: [4.6, 1, -4.3],
    radius: 1.9,
    height: 1.9,
    label: '[E] 할머니께 학용품 사기',
    action: () => {
      sfx.click()
      useGame.getState().openModal({ type: 'shop', shop: 'stationery' })
    },
  })
  return <Merged prims={prims} />
}

/* ─────────────────────── 캡슐뽑기 기계 ─────────────────────── */
function GachaCorner() {
  const xs = [-7.3, -6.33, -5.36, -4.39, -3.42]
  const { body, metal, plastic, capsules } = useMemo(() => {
    const r = rng(7)
    const body: Prim[] = []
    const metal: Prim[] = []
    const plastic: Prim[] = []
    const capsules: Prim[] = []
    // 받침대
    body.push(box([-5.4, 0.16, 0.95], [4.9, 0.32, 1.15], '#8a5a3a'))
    body.push(box([-5.4, 0.33, 0.95], [4.95, 0.03, 1.2], '#a77a55'))
    xs.forEach((x, i) => {
      const c = GACHA_COLORS[i]
      const y0 = 0.345
      body.push(box([x, y0 + 0.39, 0.95], [0.72, 0.78, 0.58], c))
      body.push(box([x, y0 + 0.42, 1.245], [0.6, 0.6, 0.02], '#f7f4ec'))
      metal.push({ ...cyl([x, y0 + 0.55, 1.26], 0.28, 0.04, '#d7dcde', { seg: 18 }), r: [Math.PI / 2, 0, 0] })
      metal.push(box([x, y0 + 0.55, 1.29], [0.22, 0.045, 0.05], '#b9bfc2', { r: [0, 0, i * 0.5] }))
      metal.push(cyl([x, y0 + 0.55, 1.31], 0.07, 0.04, '#9aa1a5', { seg: 10, r: [Math.PI / 2, 0, 0] }))
      body.push(box([x + 0.2, y0 + 0.66, 1.257], [0.035, 0.1, 0.01], '#222'))
      body.push(box([x, y0 + 0.16, 1.25], [0.26, 0.17, 0.04], '#2a2a2a'))
      plastic.push(box([x, y0 + 0.16, 1.275], [0.24, 0.15, 0.01], '#e8f4ff'))
      // 투명 캡슐 통
      plastic.push(box([x, y0 + 0.78 + 0.34, 0.95], [0.66, 0.66, 0.52], '#eaf6ff'))
      for (const dx of [-0.34, 0.34]) for (const dz of [-0.27, 0.27]) metal.push(box([x + dx, y0 + 1.12, 0.95 + dz], [0.04, 0.68, 0.04], '#c9cfd2'))
      body.push(box([x, y0 + 1.56, 0.95], [0.76, 0.22, 0.62], c))
      body.push(box([x, y0 + 1.69, 0.95], [0.7, 0.04, 0.56], '#ffffff'))
      // 캡슐들
      for (let k = 0; k < 30; k++) {
        const cx = x + (r() - 0.5) * 0.5
        const cz = 0.95 + (r() - 0.5) * 0.38
        const cy = y0 + 0.86 + Math.pow(r(), 1.4) * 0.42
        const cc = CAPSULE_COLORS[Math.floor(r() * CAPSULE_COLORS.length)]
        capsules.push(sph([cx, cy, cz], 0.13, cc, { w: 10, h: 8 }))
        capsules.push(custom(G.hemi(10, 4), [cx, cy, cz], [0.135, 0.135, 0.135], '#ffffff', { r: [Math.PI + (r() - 0.5), r() * 3, 0] }))
      }
    })
    return { body, metal, plastic, capsules }
  }, [])
  useColliders(useMemo<LocalBox[]>(() => [{ min: [-7.85, 0, 0.35], max: [-2.95, 2.1, 1.55], camera: false }], []))
  xs.forEach((x, i) => {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    useInteractable({
      id: `gacha-${i}`,
      p: [x, 1.1, 2.0],
      radius: 1.05,
      height: 1.4,
      priority: 0.2,
      label: `[E] ${PRICES.gacha}원 캡슐뽑기`,
      action: () => {
        sfx.click()
        useGame.getState().openModal({ type: 'gacha', machine: i })
      },
    })
  })
  const blink = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    blink.current?.children.forEach((c, i) => {
      const m = (c as THREE.Mesh).material as THREE.MeshBasicMaterial
      m.color.set(Math.floor(t * 3 + i) % 2 ? '#fff3a0' : '#ff8a3d')
    })
  })
  const bulbGeo = useMemo(() => new THREE.SphereGeometry(0.05, 8, 6), [])
  return (
    <group>
      <Merged prims={body} />
      <Merged prims={metal} mat="metal" />
      <Merged prims={capsules} mat="glossy" cast={false} />
      <Merged prims={plastic} mat="clearPlastic" cast={false} receive={false} />
      {xs.map((x, i) => (
        <group key={i}>
          <Sign id={`gacha-head-${i}`} p={[x, 1.905, 1.262]} w={0.7} h={0.19} ppm={420} emissive={0.25} paint={gachaHeader(i)} />
          <Sign id="gacha-price" p={[x, 0.64, 1.258]} w={0.34} h={0.11} ppm={500} paint={paintGachaPrice} />
        </group>
      ))}
      {/* 큰 안내판 */}
      <Sign id="gacha-big" p={[-5.4, 2.35, 1.6]} w={4.2} h={0.55} ppm={200} emissive={0.35} doubleSide paint={paintGachaBig} />
      <group ref={blink}>
        {Array.from({ length: 14 }, (_, i) => (
          <mesh key={i} geometry={bulbGeo} position={[-7.45 + i * 0.315, 2.68, 1.6]}>
            <meshBasicMaterial color="#fff3a0" toneMapped={false} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

function gachaHeader(i: number) {
  return (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.fillStyle = GACHA_COLORS[i]
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#fff'
    roundRect(ctx, 6, 6, w - 12, h - 12, h * 0.3)
    ctx.fill()
    txt(ctx, GACHA_NAMES[i], w / 2, h / 2 + 2, { size: h * 0.55, font: 'jua', color: GACHA_COLORS[i], maxW: w * 0.85 })
  }
}
function paintGachaPrice(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#fff04a'
  ctx.fillRect(0, 0, w, h)
  txt(ctx, '1회 200원', w / 2, h / 2 + 2, { size: h * 0.7, font: 'blackhan', color: '#d42a2a', maxW: w * 0.92 })
}
function paintGachaBig(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const g = ctx.createLinearGradient(0, 0, w, 0)
  g.addColorStop(0, '#ff4d6d')
  g.addColorStop(0.5, '#ffb703')
  g.addColorStop(1, '#4cc9f0')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#fffdf2'
  roundRect(ctx, 8, 8, w - 16, h - 16, h * 0.3)
  ctx.fill()
  txt(ctx, '★ 캡슐뽑기 1회 200원 ★', w / 2, h / 2 + 3, { size: h * 0.56, font: 'blackhan', color: '#e63946', maxW: w * 0.9 })
}

/* ─────────────────────── 앞 진열대 (딱지·구슬·고무줄·학용품) ─────────────────────── */
function FrontDisplay() {
  const { prims, glass } = useMemo(() => {
    const r = rng(19)
    const p: Prim[] = []
    const glass: Prim[] = []
    const x0 = -0.1
    // 3단 진열대
    for (let i = 0; i < 3; i++) p.push(box([x0, 0.12 + 0.25 + i * 0.3 - (i * 0.3) / 2, 0.95 - i * 0.34], [3.0, 0.5 + i * 0.3, 0.34], '#b08355'))
    // 1단: 딱지 더미
    for (let k = 0; k < 6; k++) {
      const x = x0 - 1.2 + k * 0.48
      for (let s = 0; s < 6; s++) p.push(box([x + (r() - 0.5) * 0.05, 0.64 + s * 0.012, 1.0], [0.3, 0.012, 0.22], ['#e63946', '#457b9d', '#f4a261', '#2a9d8f', '#ffb703'][(k + s) % 5], { r: [0, r() * 0.5, 0] }))
    }
    // 2단: 구슬 병 + 고무줄 + 팽이
    glass.push(cyl([x0 - 1.0, 0.95 + 0.12, 0.64], 0.34, 0.4, '#e8f6ff', { seg: 14 }))
    for (let k = 0; k < 26; k++) p.push(sph([x0 - 1.0 + (r() - 0.5) * 0.22, 0.88 + r() * 0.3, 0.64 + (r() - 0.5) * 0.22], 0.05, ['#4dabf7', '#ff6b6b', '#51cf66', '#fcc419', '#cc5de8'][k % 5], { w: 6, h: 4 }))
    for (let k = 0; k < 5; k++) p.push(custom(G.torus(0.25, 4, 12), [x0 - 0.3 + k * 0.18, 0.95, 0.64], [0.16, 0.16, 0.16], ['#ff4d6d', '#ffd60a', '#06d6a0', '#118ab2', '#ef476f'][k], { r: [Math.PI / 2 - 0.3, 0, 0] }))
    for (let k = 0; k < 4; k++) {
      p.push(cone([x0 + 0.75 + k * 0.2, 0.97, 0.64], 0.14, 0.14, ['#e63946', '#2a9d8f', '#ffb703', '#6a4c93'][k], { seg: 8, r: [Math.PI, 0, 0] }))
      p.push(cyl([x0 + 0.75 + k * 0.2, 1.06, 0.64], 0.03, 0.06, '#eee', { seg: 5 }))
    }
    // 3단: 공책/연필/지우개
    for (let k = 0; k < 7; k++) p.push(box([x0 - 1.25 + k * 0.38, 1.25, 0.3], [0.3, 0.02, 0.22], ['#a5d8ff', '#ffc9c9', '#b2f2bb', '#ffec99', '#d0bfff', '#ffd8a8', '#c3fae8'][k], { r: [-0.5, 0, 0] }))
    // 줄넘기 걸이
    p.push(box([x0 + 1.4, 1.2, 0.3], [0.05, 1.4, 0.05], '#666'))
    return { prims: p, glass }
  }, [])
  useColliders(useMemo<LocalBox[]>(() => [{ min: [-1.65, 0, 0.25], max: [1.45, 1.4, 1.15], camera: false }], []))
  return (
    <group>
      <Merged prims={prims} />
      <Merged prims={glass} mat="clearPlastic" cast={false} />
      <Sign id="tag-ddakji" p={[-1.0, 0.45, 1.125]} w={0.5} h={0.22} ppm={400} paint={priceTag([{ t: '딱지' }, { t: '100원' }], { seed: 1 })} />
      <Sign id="tag-marble" p={[-1.1, 0.8, 0.795]} w={0.5} h={0.22} ppm={400} paint={priceTag([{ t: '구슬 10개' }, { t: '100원' }], { seed: 2 })} />
      <Sign id="tag-rubber" p={[-0.1, 0.8, 0.795]} w={0.5} h={0.22} ppm={400} paint={priceTag([{ t: '고무줄' }, { t: '200원' }], { seed: 3 })} />
      <Sign id="tag-note" p={[0.2, 1.12, 0.455]} w={0.6} h={0.2} ppm={400} paint={priceTag([{ t: '공책 300원 · 연필 100원' }], { seed: 4 })} />
    </group>
  )
}

/* ─────────────────────── 아이스크림 냉동고 ─────────────────────── */
function Freezer({ p }: { p: V3 }) {
  const { prims, plastic } = useMemo(() => {
    const r = rng(23)
    const pr: Prim[] = []
    const plastic: Prim[] = []
    pr.push(box([0, 0.04, 0], [1.82, 0.08, 0.82], '#8a8f92'))
    pr.push(box([0, 0.46, 0], [1.8, 0.76, 0.8], '#f4f6f6'))
    pr.push(box([0, 0.86, 0], [1.84, 0.06, 0.84], '#dfe5e8'))
    pr.push(box([0, 0.62, 0], [1.66, 0.02, 0.66], '#dcecf4'))
    pr.push(box([0, 0.66, 0], [1.6, 0.06, 0.6], '#eef7fb'))
    // 얼린 쿨피스 팩 + 하드
    const packColors = ['#ff9ec7', '#ffd84d', '#ffb38a', '#a8e6a1']
    for (let k = 0; k < 34; k++) {
      const x = -0.7 + (k % 9) * 0.17 + (r() - 0.5) * 0.03
      const z = -0.22 + Math.floor(k / 9) * 0.15
      const c = packColors[Math.floor(r() * packColors.length)]
      pr.push(box([x, 0.73, z], [0.09, 0.06, 0.13], c, { r: [0, (r() - 0.5) * 0.4, 0] }))
      pr.push(box([x, 0.763, z], [0.091, 0.005, 0.06], '#ffffff', { r: [0, (r() - 0.5) * 0.4, 0] }))
    }
    for (let k = 0; k < 8; k++) pr.push(cyl([0.55 + (k % 4) * 0.08, 0.72, -0.2 + Math.floor(k / 4) * 0.4], 0.045, 0.2, ['#ff6b6b', '#ffd43b'][k % 2], { seg: 6, r: [Math.PI / 2, 0, 0] }))
    // 유리 뚜껑
    plastic.push(box([-0.43, 0.9, 0], [0.92, 0.02, 0.74], '#e6f7ff'))
    plastic.push(box([0.43, 0.92, 0], [0.92, 0.02, 0.74], '#e6f7ff'))
    // 숟가락 컵
    plastic.push(cyl([0.78, 0.99, 0.28], 0.11, 0.14, '#f0f8ff', { seg: 10 }))
    for (let k = 0; k < 6; k++) pr.push(box([0.75 + (k % 3) * 0.03, 1.08, 0.26 + Math.floor(k / 3) * 0.04], [0.012, 0.16, 0.02], k % 2 ? '#ffffff' : '#ff9ec7', { r: [(r() - 0.5) * 0.4, 0, (r() - 0.5) * 0.4] }))
    return { prims: pr, plastic }
  }, [])
  useColliders(useMemo<LocalBox[]>(() => [{ min: [p[0] - 0.92, 0, p[2] - 0.42], max: [p[0] + 0.92, 1.0, p[2] + 0.42], camera: false }], []))
  useInteractable({
    id: 'freezer',
    p: [p[0], 1, p[2] + 1.15],
    radius: 1.4,
    height: 1.5,
    priority: 0.2,
    label: `[E] 얼린 쿨피스 사기 (${PRICES.coolpis}원)`,
    action: () => {
      if (buy('coolpis', PRICES.coolpis)) useGame.getState().say('freezer', '사각사각~')
    },
  })
  return (
    <group position={p}>
      <Merged prims={prims} />
      <Merged prims={plastic} mat="clearPlastic" cast={false} />
      <Sign id="freezer-sticker" p={[0, 0.48, 0.402]} w={1.7} h={0.34} ppm={300} paint={paintFreezerBand} />
      <Sign id="freezer-price" p={[-0.45, 1.13, -0.3]} r={[-0.15, 0, 0]} w={0.72} h={0.46} ppm={320} paint={priceTag([{ t: '얼린 쿨피스', c: '#d6336c', s: 1.1 }, { t: '300원', c: '#1d3fbf', s: 1.1 }, { t: '숟가락 공짜!', c: '#2b8a3e', s: 0.8 }], { bg: '#fff7d6', seed: 9 })} />
      <mesh position={[-0.45, 0.94, -0.33]} rotation-x={-0.15}>
        <boxGeometry args={[0.04, 0.12, 0.02]} />
        <meshStandardMaterial color="#b08a5a" />
      </mesh>
    </group>
  )
}

function paintFreezerBand(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, w, h)
  const g = ctx.createLinearGradient(0, 0, w, 0)
  g.addColorStop(0, '#1c7ed6')
  g.addColorStop(1, '#4dabf7')
  ctx.fillStyle = g
  ctx.fillRect(0, h * 0.15, w, h * 0.7)
  txt(ctx, '시원한 아이스크림', w * 0.38, h * 0.5 + 2, { size: h * 0.42, font: 'jua', color: '#fff', stroke: '#e03131', strokeW: 6, maxW: w * 0.6 })
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = ['#ff6b6b', '#ffd43b', '#69db7c', '#f783ac', '#ffffff'][i]
    ctx.beginPath()
    ctx.arc(w * (0.75 + i * 0.05), h * 0.5, h * 0.14, 0, Math.PI * 2)
    ctx.fill()
  }
}

/* ─────────────────────── 불량식품 진열대 ─────────────────────── */
function SnackStand() {
  const prims = useMemo(() => {
    const r = rng(29)
    const p: Prim[] = []
    const X = 6.7
    p.push(box([X, 0.45, 0.9], [2.2, 0.9, 0.9], '#b08355'))
    for (let i = 0; i < 3; i++) {
      p.push(box([X, 0.95 + i * 0.12, 1.15 - i * 0.28], [2.15, 0.04, 0.3], '#d9c49a', { r: [0.35, 0, 0] }))
      for (let k = 0; k < 18; k++) {
        const c = ['#ff6b6b', '#ffd43b', '#4dabf7', '#ff922b', '#f06595', '#94d82d', '#845ef7', '#ffffff'][Math.floor(r() * 8)]
        p.push(box([X - 0.98 + k * 0.115, 1.0 + i * 0.12, 1.15 - i * 0.28], [0.09, 0.035, 0.18], c, { r: [0.35, (r() - 0.5) * 0.5, 0] }))
      }
    }
    // 아폴로/쫀드기 막대들
    for (let k = 0; k < 12; k++) p.push(cyl([X - 0.9 + k * 0.16, 1.42, 0.4], 0.03, 0.26, ['#ff8787', '#ffe066', '#74c0fc'][k % 3], { seg: 5 }))
    return p
  }, [])
  useColliders(useMemo<LocalBox[]>(() => [{ min: [5.55, 0, 0.4], max: [7.85, 1.3, 1.4], camera: false }], []))
  return (
    <group>
      <Merged prims={prims} />
      <Sign id="snack-header" p={[6.7, 1.75, 0.38]} w={2.1} h={0.38} ppm={280} paint={paintSnackHeader} />
      <Sign id="snack-tag-1" p={[6.0, 0.7, 1.356]} w={0.5} h={0.22} ppm={400} paint={priceTag([{ t: '쫀드기' }, { t: '50원' }], { seed: 5 })} />
      <Sign id="snack-tag-2" p={[6.7, 0.7, 1.356]} w={0.5} h={0.22} ppm={400} paint={priceTag([{ t: '아폴로' }, { t: '100원' }], { seed: 6 })} />
      <Sign id="snack-tag-3" p={[7.4, 0.7, 1.356]} w={0.5} h={0.22} ppm={400} paint={priceTag([{ t: '쥐포' }, { t: '200원' }], { seed: 7 })} />
    </group>
  )
}
function paintSnackHeader(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#ff6b6b'
  ctx.fillRect(0, 0, w, h)
  txt(ctx, '추억의 불량식품 코너', w / 2, h / 2 + 2, { size: h * 0.55, font: 'jua', color: '#fff', maxW: w * 0.92 })
  weather(ctx, w, h, 4, 0.6)
}

/* ─────────────────────── 차양막 ─────────────────────── */
function Awning() {
  const slope = Math.atan2(0.42, 2.5)
  const len = Math.hypot(2.5, 0.42)
  const frame = useMemo(() => {
    const p: Prim[] = []
    p.push(box([0, 2.56, 2.5], [W, 0.05, 0.05], '#8c8c8c'))
    for (const sx of [-1, 0, 1]) p.push(box([sx * (W / 2 - 0.1), 2.77, 1.25], [0.05, 0.05, len], '#8c8c8c', { r: [-slope, 0, 0] }))
    // 매달린 상품들 (공 그물, 물총, 줄넘기)
    const goods: [number, string][] = [
      [-2.2, '#ff6b6b'],
      [-1.3, '#4dabf7'],
      [1.0, '#ffd43b'],
      [2.0, '#51cf66'],
      [5.0, '#f783ac'],
    ]
    goods.forEach(([x, c], i) => {
      p.push(cyl([x, 2.35, 2.42], 0.01, 0.4, '#ddd', { seg: 3 }))
      if (i % 2 === 0) {
        for (let k = 0; k < 4; k++) p.push(sph([x + (k % 2) * 0.16 - 0.08, 1.98 - Math.floor(k / 2) * 0.16, 2.42], 0.16, ['#ff6b6b', '#ffd43b', '#4dabf7', '#51cf66'][(k + i) % 4], { w: 8, h: 6 }))
      } else {
        p.push(box([x, 2.0, 2.42], [0.28, 0.36, 0.06], c))
        p.push(box([x, 2.05, 2.45], [0.18, 0.12, 0.02], '#ffffff'))
      }
    })
    return p
  }, [len, slope])
  return (
    <group>
      <Merged prims={frame} mat="metal" />
      <Sign id="awning-stationery" p={[0, 2.77, 1.25]} r={[-(Math.PI / 2 - slope), 0, 0]} w={W + 0.1} h={len} ppm={60} doubleSide cast paint={stripes('#d93a3a', '#fff6ea', 18)} />
      <Sign id="awning-valance-st" p={[0, 2.42, 2.52]} w={W + 0.1} h={0.3} ppm={80} transparent doubleSide paint={valance('#d93a3a', '#fff6ea', 18)} />
      <Col p={[0, 2.75, 1.25]} s={[W, 0.1, 2.5]} solid={false} camera={false} />
    </group>
  )
}

export function stripes(a: string, b: string, n: number) {
  return (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = i % 2 ? b : a
      ctx.fillRect((i * w) / n, 0, w / n + 1, h)
    }
    weather(ctx, w, h, n, 0.5)
  }
}
export function valance(a: string, b: string, n: number) {
  return (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const sw = w / n
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = i % 2 ? b : a
      ctx.beginPath()
      ctx.moveTo(i * sw, 0)
      ctx.lineTo(i * sw + sw, 0)
      ctx.lineTo(i * sw + sw, h * 0.55)
      ctx.quadraticCurveTo(i * sw + sw / 2, h * 1.05, i * sw, h * 0.55)
      ctx.closePath()
      ctx.fill()
    }
  }
}

/* ─────────────────────── 종이 뽑기판 ─────────────────────── */
function LotteryBoard() {
  useInteractable({
    id: 'lottery',
    p: [7.0, 1, 1.95],
    radius: 1.2,
    height: 1.9,
    priority: 0.1,
    label: '[E] 종이 뽑기 (100원)',
    action: () => {
      sfx.paper()
      useGame.getState().openModal({ type: 'lottery' })
    },
  })
  return <Sign id="lottery-board" p={[7.62, 2.05, 0.03]} w={0.95} h={1.2} ppm={300} cast paint={paintLottery} />
}

export function paintLottery(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#ffe14d'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#e03131'
  ctx.fillRect(0, 0, w, h * 0.18)
  txt(ctx, '종이 뽑기', w / 2, h * 0.09, { size: h * 0.1, font: 'blackhan', color: '#fff' })
  // 상품 진열
  const prizes = ['1등', '2등', '3등']
  prizes.forEach((p, i) => {
    const x = w * (0.2 + i * 0.3)
    ctx.fillStyle = ['#ff6b6b', '#4dabf7', '#51cf66'][i]
    roundRect(ctx, x - w * 0.12, h * 0.21, w * 0.24, h * 0.13, 6)
    ctx.fill()
    txt(ctx, p, x, h * 0.275, { size: h * 0.06, font: 'jua', color: '#fff' })
  })
  // 접힌 종이들
  const cols = 8,
    rows = 9
  const gw = (w * 0.88) / cols,
    gh = (h * 0.56) / rows
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const x = w * 0.06 + c * gw
      const y = h * 0.37 + r * gh
      const torn = (r * 7 + c * 3) % 5 === 0
      ctx.fillStyle = torn ? '#f5e6a8' : ['#ffffff', '#ffd8e4', '#d8f0ff', '#e3ffd8'][(r + c) % 4]
      ctx.fillRect(x + 2, y + 2, gw - 4, gh - 4)
      if (!torn) {
        ctx.fillStyle = 'rgba(0,0,0,0.12)'
        ctx.fillRect(x + 2, y + gh / 2, gw - 4, 1.5)
      }
    }
  txt(ctx, '1회 100원', w / 2, h * 0.96, { size: h * 0.06, font: 'pen', color: '#c92a2a' })
}
