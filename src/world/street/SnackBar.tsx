import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Merged } from '../../engine/Merged'
import { box, cone, cyl, rng, sph, type Prim } from '../../engine/geo'
import { Col, Place, toWorld, useColliders, useXF, type LocalBox, type V3 } from '../../engine/place'
import { Sign } from '../../engine/Sign'
import { canvasTex, txt, weather } from '../../engine/textures'
import { priceTag, signboard } from '../env/paint'
import { useInteractable } from '../../game/interactions'
import { anchors, attachTo, player } from '../../game/playerState'
import { useGame } from '../../game/store'
import { eat, firstFood } from '../../game/actions'
import { sfx } from '../../game/sfx'
import { SHOP_FRONT_Z, SNACK } from '../../game/layout'
import { stripes, valance } from './StationeryShop'

const W = SNACK.w
const D = SNACK.d
const H1 = 3.3

export function SnackBar() {
  return (
    <Place p={[SNACK.cx, 0, SHOP_FRONT_Z]} r={Math.PI}>
      <Building />
      <Counter />
      <Stools />
      <Steam p={[-2.6, 1.15, 0.55]} />
      <Steam p={[-0.55, 1.2, 0.55]} />
    </Place>
  )
}

function Building() {
  const { prims, glass } = useMemo(() => {
    const p: Prim[] = []
    const g: Prim[] = []
    const wall = '#f6e7c8'
    p.push(box([0, 0.08, -D / 2], [W, 0.16, D], '#b5aca0'))
    p.push(box([0, H1 / 2, -D + 0.15], [W, H1, 0.3], wall))
    for (const sx of [-1, 1]) p.push(box([sx * (W / 2 - 0.15), H1 / 2, -D / 2], [0.3, H1, D], wall))
    // 정면: 왼쪽(로컬 +x)은 유리문, 오른쪽은 조리대 개구부
    p.push(box([W / 2 - 0.2, H1 / 2, -0.15], [0.4, H1, 0.3], '#e3cfa8'))
    p.push(box([-W / 2 + 0.2, H1 / 2, -0.15], [0.4, H1, 0.3], '#e3cfa8'))
    p.push(box([0.6, H1 / 2, -0.15], [0.3, H1, 0.3], '#e3cfa8'))
    p.push(box([0, H1 - 0.35, -0.15], [W, 0.7, 0.3], '#e3cfa8'))
    // 유리문 + 창
    p.push(box([3.25, 1.3, -0.15], [4.6, 0.06, 0.2], '#c7cbca'))
    p.push(box([3.25, 0.3, -0.15], [4.6, 0.6, 0.28], '#d9cbb0'))
    for (const x of [1.4, 2.6, 3.9, 5.1]) p.push(box([x, 1.6, -0.15], [0.06, 2.0, 0.12], '#c7cbca'))
    g.push(box([3.25, 1.6, -0.15], [4.6, 2.0, 0.03], '#bfe0e8'))
    // 지붕 파라펫 + 물탱크
    p.push(box([0, H1 + 0.6, -0.12], [W + 0.1, 1.2, 0.24], '#e9d3a8'))
    p.push(box([0, H1 + 0.05, -D / 2], [W, 0.1, D], '#cdb894'))
    p.push(cyl([-3.5, H1 + 0.9, -6], 1.4, 1.4, '#3d8f5a', { seg: 14 }))
    // 내부 (창 너머)
    for (let i = 0; i < 2; i++) {
      p.push(box([2.2 + i * 2.2, 0.75, -3.2], [1.2, 0.05, 0.8], '#e8e2d2'))
      p.push(box([2.2 + i * 2.2, 0.38, -3.2], [0.08, 0.72, 0.08], '#777'))
      for (const dz of [-0.6, 0.6]) p.push(cyl([2.2 + i * 2.2, 0.22, -3.2 + dz], 0.32, 0.44, '#e03131', { seg: 10 }))
    }
    p.push(box([4.5, 1.0, -8.3], [1.4, 2.0, 0.8], '#dfe6e9'))
    p.push(box([-3, 1.6, -8.6], [5, 0.05, 0.6], '#9b7250'))
    for (let k = 0; k < 8; k++) p.push(cyl([-5 + k * 0.55, 1.75, -8.6], 0.2, 0.25, ['#c0392b', '#f1c40f', '#ecf0f1'][k % 3], { seg: 8 }))
    // 분식 이모 뒤 조리 공간
    p.push(box([-3, 0.45, -1.8], [5.2, 0.9, 0.6], '#c9ced1'))
    p.push(cyl([-4.4, 1.05, -1.8], 0.5, 0.3, '#b0b8bd', { seg: 12 }))
    return { prims: p, glass: g }
  }, [])
  const cols = useMemo<LocalBox[]>(
    () => [
      { min: [-W / 2, 0, -D], max: [W / 2, H1 + 1.2, -0.0] },
      { min: [-W / 2, -0.5, -D], max: [W / 2, 0.16, 0], camera: false },
    ],
    [],
  )
  useColliders(cols)
  return (
    <group>
      <Merged prims={prims} />
      <Merged prims={glass} mat="glass" cast={false} />
      <Sign
        id="sign-snack"
        p={[0, H1 + 0.62, 0.005]}
        w={W - 0.3}
        h={1.1}
        ppm={120}
        emissive={0.1}
        paint={signboard({ text: '엄마손분식', sub: '떡볶이 · 튀김 · 순대 · 어묵 · 캐릭터돈까스', bg: '#c92a2a', fg: '#fff6d8', border: '#f2b632', borderW: 12, subColor: '#ffe08a', seed: 12, stroke: '#7a1010', letterSpacing: 14 })}
      />
      <Sign id="snack-menu-board" p={[-2.7, H1 - 0.35, 0.01]} w={4.4} h={0.62} ppm={160} paint={paintMenu} />
      <Sign id="snack-glass-1" p={[2.3, 1.75, -0.12]} w={0.8} h={0.9} ppm={260} paint={priceTag([{ t: '떡볶이', c: '#c92a2a' }, { t: '1인분' }, { t: '1,000원', c: '#c92a2a' }], { tape: true, seed: 3 })} />
      <Sign id="snack-glass-2" p={[4.4, 1.75, -0.12]} w={0.8} h={0.9} ppm={260} paint={priceTag([{ t: '김밥', c: '#2b8a3e' }, { t: '한 줄' }, { t: '1,000원', c: '#c92a2a' }], { tape: true, seed: 4 })} />
    </group>
  )
}

function paintMenu(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#fffdf4'
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = '#c92a2a'
  ctx.lineWidth = 5
  ctx.strokeRect(4, 4, w - 8, h - 8)
  const items: [string, string][] = [
    ['컵볶이', '500원'],
    ['캐릭터돈까스', '500원'],
    ['튀김 1개', '300원'],
    ['어묵', '200원'],
  ]
  items.forEach(([a, b], i) => {
    const x = (w / 4) * (i + 0.5)
    txt(ctx, a, x, h * 0.35, { size: h * 0.3, font: 'pen', color: '#1d3fbf', maxW: w / 4 - 10 })
    txt(ctx, b, x, h * 0.72, { size: h * 0.32, font: 'pen', color: '#c92a2a' })
  })
  weather(ctx, w, h, 22, 0.6)
}

/* ─────────────────────── 조리대 (떡볶이 철판·튀김·돈까스) ─────────────────────── */
function Counter() {
  const { prims, metal, glass, food } = useMemo(() => {
    const r = rng(55)
    const p: Prim[] = []
    const m: Prim[] = []
    const g: Prim[] = []
    const f: Prim[] = []
    const cx = -2.6
    // 스테인리스 조리대 (밖으로 돌출)
    m.push(box([cx + 0.1, 0.48, 0.45], [5.6, 0.85, 1.3], '#c3c9cc'))
    m.push(box([cx + 0.1, 0.92, 0.45], [5.7, 0.04, 1.36], '#dde2e4'))
    // 떡볶이 철판
    m.push(box([cx - 1.25, 0.99, 0.45], [1.7, 0.1, 1.05], '#3a3d40'))
    for (const dz of [-0.5, 0.5]) m.push(box([cx - 1.25, 1.06, 0.45 + dz], [1.7, 0.1, 0.04], '#55595c'))
    for (const dx of [-0.83, 0.83]) m.push(box([cx - 1.25 + dx, 1.06, 0.45], [0.04, 0.1, 1.05], '#55595c'))
    f.push(box([cx - 1.25, 1.05, 0.45], [1.62, 0.02, 0.98], '#d1341f'))
    for (let k = 0; k < 70; k++) {
      f.push(cyl([cx - 1.25 + (r() - 0.5) * 1.45, 1.075, 0.45 + (r() - 0.5) * 0.85], 0.045, 0.16, r() > 0.25 ? '#f3dcc9' : '#e8b86d', { seg: 6, r: [Math.PI / 2, r() * 3, 0] }))
    }
    for (let k = 0; k < 10; k++) f.push(box([cx - 1.25 + (r() - 0.5) * 1.3, 1.08, 0.45 + (r() - 0.5) * 0.7], [0.14, 0.015, 0.1], '#e9c27a', { r: [0, r() * 3, 0] }))
    for (let k = 0; k < 14; k++) f.push(sph([cx - 1.25 + (r() - 0.5) * 1.4, 1.07, 0.45 + (r() - 0.5) * 0.8], 0.05, '#b3261e', { w: 5, h: 4 }))
    // 어묵 통
    m.push(box([cx - 0.15, 1.08, 0.45], [0.6, 0.3, 0.8], '#9aa1a5'))
    f.push(box([cx - 0.15, 1.22, 0.45], [0.55, 0.02, 0.75], '#c9a16a'))
    for (let k = 0; k < 9; k++) {
      const x = cx - 0.33 + (k % 3) * 0.18
      const z = 0.2 + Math.floor(k / 3) * 0.25
      f.push(cyl([x, 1.38, z], 0.012, 0.42, '#d7b98a', { seg: 3, r: [0.25, 0, 0.2] }))
      f.push(box([x, 1.3, z], [0.1, 0.18, 0.02], '#e6c58c', { r: [0, 0.4, 0] }))
    }
    // 튀김 진열장 (유리)
    m.push(box([cx + 0.9, 1.0, 0.45], [1.1, 0.08, 0.95], '#b0b8bd'))
    g.push(box([cx + 0.9, 1.25, 0.45], [1.08, 0.46, 0.93], '#f2fbff'))
    m.push(box([cx + 0.9, 1.49, 0.45], [1.12, 0.03, 0.97], '#c3c9cc'))
    for (let k = 0; k < 22; k++) {
      const kind = k % 3
      const x = cx + 0.9 + (r() - 0.5) * 0.85
      const z = 0.45 + (r() - 0.5) * 0.7
      if (kind === 0) f.push(cyl([x, 1.09, z], 0.07, 0.22, '#c98a3a', { seg: 6, r: [Math.PI / 2, r() * 3, 0] }))
      else if (kind === 1) f.push(sph([x, 1.09, z], [0.18, 0.08, 0.12], '#d99a3a', { w: 6, h: 4 }))
      else f.push(box([x, 1.08, z], [0.2, 0.05, 0.07], '#e0a94a', { r: [0, r() * 3, 0] }))
    }
    // 컵볶이 (종이컵 + 이쑤시개)
    for (let k = 0; k < 6; k++) {
      const x = cx + 1.7 + (k % 3) * 0.2
      const z = 0.25 + Math.floor(k / 3) * 0.22
      p.push(cyl([x, 1.0, z], 0.15, 0.17, '#ffffff', { seg: 10, taper: 1.2 }))
      p.push(cyl([x, 1.03, z], 0.13, 0.02, '#e03a2a', { seg: 10 }))
      for (let t = 0; t < 2; t++) p.push(cyl([x + (t - 0.5) * 0.04, 1.08, z], 0.01, 0.16, '#ead8b4', { seg: 3, r: [0.2, 0, (t - 0.5) * 0.5] }))
      p.push(cyl([x, 1.06, z + 0.02], 0.035, 0.07, '#f3dcc9', { seg: 5, r: [Math.PI / 2, 0, 0] }))
    }
    // 캐릭터 돈까스 쟁반
    m.push(box([cx + 1.9, 0.95, 0.8], [0.7, 0.03, 0.45], '#e6e9eb'))
    for (let k = 0; k < 3; k++) {
      const x = cx + 1.7 + k * 0.2
      const z = 0.8
      f.push(sph([x, 0.99, z], [0.17, 0.05, 0.2], '#e0a33a', { w: 8, h: 4 }))
      f.push(sph([x, 1.0, z + 0.12], [0.13, 0.05, 0.12], '#e0a33a', { w: 8, h: 4 }))
      f.push(cone([x - 0.05, 1.01, z + 0.22], 0.05, 0.12, '#e0a33a', { seg: 4, r: [Math.PI / 2 - 0.2, 0, 0.3] }))
      f.push(cone([x + 0.05, 1.01, z + 0.22], 0.05, 0.12, '#e0a33a', { seg: 4, r: [Math.PI / 2 - 0.2, 0, -0.3] }))
      f.push(sph([x - 0.06, 1.03, z + 0.11], 0.035, '#d6281b', { w: 6, h: 4 }))
      f.push(sph([x + 0.06, 1.03, z + 0.11], 0.035, '#d6281b', { w: 6, h: 4 }))
    }
    // 가게 앞 어닝 프레임
    m.push(box([cx + 0.1, 2.56, 2.3], [6.2, 0.05, 0.05], '#8c8c8c'))
    return { prims: p, metal: m, glass: g, food: f }
  }, [])
  useColliders(useMemo<LocalBox[]>(() => [{ min: [-5.4, 0, -0.3], max: [0.2, 1.1, 1.12], camera: false }], []))
  useInteractable({
    id: 'snack-counter',
    p: [-2.6, 1, 1.9],
    radius: 2.2,
    height: 1.9,
    label: '[E] 분식 메뉴 고르기 (컵볶이·돈까스)',
    action: () => {
      sfx.click()
      useGame.getState().openModal({ type: 'shop', shop: 'snack' })
    },
  })
  const slope = Math.atan2(0.4, 2.3)
  const len = Math.hypot(2.3, 0.4)
  return (
    <group>
      <Merged prims={prims} />
      <Merged prims={metal} mat="metal" />
      <Merged prims={food} mat="glossy" />
      <Merged prims={glass} mat="clearPlastic" cast={false} />
      <Sign id="tag-cupbokki" p={[-0.7, 0.75, 1.106]} w={0.55} h={0.3} ppm={400} paint={priceTag([{ t: '컵볶이', c: '#c92a2a' }, { t: '500원' }], { seed: 31 })} />
      <Sign id="tag-donkatsu" p={[-1.5, 0.75, 1.106]} w={0.75} h={0.3} ppm={400} paint={priceTag([{ t: '캐릭터돈까스', c: '#e67700' }, { t: '500원' }], { seed: 32 })} />
      <Sign id="tag-twigim" p={[-2.6, 0.75, 1.106]} w={0.55} h={0.3} ppm={400} paint={priceTag([{ t: '튀김' }, { t: '1개 300원' }], { seed: 33 })} />
      <Sign id="awning-snack" p={[-2.5, 2.76, 1.15]} r={[-(Math.PI / 2 - slope), 0, 0]} w={6.3} h={len} ppm={60} doubleSide cast paint={stripes('#2f9e44', '#fff8e8', 10)} />
      <Sign id="awning-valance-sn" p={[-2.5, 2.42, 2.32]} w={6.3} h={0.3} ppm={80} transparent doubleSide paint={valance('#2f9e44', '#fff8e8', 10)} />
      <Col p={[-2.5, 2.75, 1.15]} s={[6.3, 0.1, 2.3]} solid={false} camera={false} />
    </group>
  )
}

/* ─────────────────────── 플라스틱 의자 ─────────────────────── */
function Stools() {
  const xf = useXF()
  const spots: { p: V3; c: string }[] = [
    { p: [3.2, 0.12, 1.5], c: '#e03131' },
    { p: [4.1, 0.12, 1.5], c: '#1c7ed6' },
    { p: [3.2, 0.12, 3.0], c: '#f59f00' },
    { p: [4.1, 0.12, 3.0], c: '#2f9e44' },
    { p: [1.9, 0.12, 2.2], c: '#e03131' },
  ]
  const prims = useMemo(() => {
    const p: Prim[] = []
    for (const s of spots) {
      p.push(cyl([s.p[0], s.p[1] + 0.2, s.p[2]], 0.36, 0.4, s.c, { seg: 12, taper: 0.85 }))
      p.push(cyl([s.p[0], s.p[1] + 0.41, s.p[2]], 0.34, 0.03, s.c, { seg: 12 }))
    }
    // 낮은 상
    p.push(box([3.65, 0.62, 2.25], [1.1, 0.04, 0.7], '#f1f3f5'))
    p.push(cyl([3.65, 0.37, 2.25], 0.12, 0.5, '#adb5bd', { seg: 8 }))
    p.push(cyl([3.55, 0.69, 2.2], 0.14, 0.1, '#ffffff', { seg: 10, taper: 1.2 }))
    p.push(cyl([3.55, 0.73, 2.2], 0.12, 0.02, '#e03a2a', { seg: 10 }))
    return p
  }, [])
  useColliders(useMemo<LocalBox[]>(() => [{ min: [3.05, 0, 1.85], max: [4.25, 0.66, 2.65], camera: false }], []))
  const seatRefs = useRef<(THREE.Group | null)[]>([])
  useEffect(() => {
    seatRefs.current.forEach((s, i) => s && anchors.set(`snack-stool-${i}`, s))
  }, [])
  ;[0, 1].forEach((i) => {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    useInteractable({
      id: `snack-stool-${i}`,
      p: [spots[i].p[0], 1, spots[i].p[2] - 0.6],
      radius: 0.9,
      height: 1.3,
      label: () => (player.mode !== 'free' ? null : firstFood() ? '[E] 앉아서 먹기' : '[E] 의자에 앉기'),
      action: () => {
        const s = seatRefs.current[i]
        if (!s) return
        const ex = toWorld(xf, [spots[i].p[0], 0.12, spots[i].p[2] - 0.8])
        const food = firstFood()
        attachTo(s, food ? 'eat' : 'sit', { exit: new THREE.Vector3(ex[0], ex[1], ex[2]) })
        if (food) setTimeout(() => eat(food), 900)
        else useGame.getState().toast('먹을 게 없어요! 분식 메뉴를 먼저 골라볼까요?', 'info', '🍢')
      },
    })
  })
  return (
    <group>
      <Merged prims={prims} />
      {spots.map((s, i) => (
        <group key={i} ref={(el) => (seatRefs.current[i] = el)} position={[s.p[0], s.p[1] + 0.36, s.p[2]]} rotation-y={i < 2 ? 0 : Math.PI} />
      ))}
    </group>
  )
}

/** 김 모락모락 */
function Steam({ p }: { p: V3 }) {
  const group = useRef<THREE.Group>(null)
  const mat = useMemo(() => {
    const tex = canvasTex('steam-puff', 64, 64, (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2)
      g.addColorStop(0, 'rgba(255,255,255,0.55)')
      g.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)
    })
    return new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })
  }, [])
  const seeds = useMemo(() => Array.from({ length: 6 }, (_, i) => i / 6), [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 0.45
    group.current?.children.forEach((c, i) => {
      const k = (t + seeds[i]) % 1
      c.position.set(Math.sin(k * 6 + i) * 0.15, k * 1.4, Math.cos(k * 5 + i) * 0.1)
      const s = 0.3 + k * 0.6
      c.scale.set(s, s, 1)
      ;((c as THREE.Sprite).material as THREE.SpriteMaterial).opacity = Math.sin(k * Math.PI) * 0.8
    })
  })
  return (
    <group ref={group} position={p}>
      {seeds.map((_, i) => (
        <sprite key={i} material={mat.clone()} />
      ))}
    </group>
  )
}

