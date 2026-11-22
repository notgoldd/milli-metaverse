import { useMemo } from 'react'
import { Merged } from '../../engine/Merged'
import { box, cone, cyl, ico, rng, sph, type Prim } from '../../engine/geo'
import type { V3 } from '../../engine/place'

export type TreeKind = 'round' | 'ginkgo' | 'pine' | 'juniper' | 'cherry'
export interface TreeDef {
  p: [number, number]
  kind: TreeKind
  s?: number
}

const LEAF = {
  round: ['#6fa64a', '#7fb655', '#5f9940', '#8cc062'],
  ginkgo: ['#a7c94b', '#b7d35a', '#97bd42'],
  pine: ['#3f7a45', '#4b8a4f', '#356b3c'],
  juniper: ['#3d7346', '#47804f'],
  cherry: ['#f6c6d2', '#f3b5c5', '#fbd9e2'],
}

/** 나무 여러 그루를 두 개의 메쉬(줄기/잎)로 병합 */
export function Trees({ trees, seed = 1 }: { trees: TreeDef[]; seed?: number }) {
  const { trunks, leaves } = useMemo(() => {
    const r = rng(seed)
    const trunks: Prim[] = []
    const leaves: Prim[] = []
    for (const t of trees) {
      const s = (t.s ?? 1) * (0.85 + r() * 0.3)
      const [x, z] = t.p
      const pal = LEAF[t.kind]
      const leaf = () => pal[Math.floor(r() * pal.length)]
      if (t.kind === 'round' || t.kind === 'cherry') {
        const th = 2.6 * s
        trunks.push(cyl([x, th / 2, z], 0.42 * s, th, '#7a5a3e', { seg: 7, taper: 0.7, col: { camera: false, grow: -0.05, maxY: 3 } }))
        trunks.push(cyl([x + 0.5 * s, th * 0.85, z], 0.18 * s, 1.4 * s, '#7a5a3e', { seg: 5, r: [0, 0, -0.7] }))
        trunks.push(cyl([x - 0.45 * s, th * 0.9, z + 0.2], 0.16 * s, 1.3 * s, '#7a5a3e', { seg: 5, r: [0.3, 0, 0.7] }))
        const n = 5
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + r()
          const rad = (i === 0 ? 0 : 1.3) * s
          const sz = (i === 0 ? 3.4 : 2.4 + r() * 0.6) * s
          leaves.push(ico([x + Math.cos(a) * rad, th + (i === 0 ? 1.7 : 1.0 + r() * 0.8) * s, z + Math.sin(a) * rad], [sz, sz * 0.85, sz], leaf(), { detail: 1, r: [r(), r(), r()] }))
        }
      } else if (t.kind === 'ginkgo') {
        const th = 2.2 * s
        trunks.push(cyl([x, th / 2 + 1, z], 0.34 * s, th + 2, '#6d5644', { seg: 7, taper: 0.6, col: { camera: false, grow: -0.05, maxY: 3 } }))
        leaves.push(ico([x, th + 1.4 * s, z], [2.8 * s, 3.2 * s, 2.8 * s], leaf(), { detail: 1, r: [r(), r(), 0] }))
        leaves.push(ico([x, th + 3.4 * s, z], [2.2 * s, 2.8 * s, 2.2 * s], leaf(), { detail: 1, r: [r(), r(), 0] }))
        leaves.push(ico([x, th + 5.0 * s, z], [1.3 * s, 1.8 * s, 1.3 * s], leaf(), { detail: 0 }))
      } else if (t.kind === 'pine') {
        const th = 2.0 * s
        trunks.push(cyl([x, th / 2 + 0.5, z], 0.32 * s, th + 1, '#6b4a35', { seg: 6, r: [0.06, 0, 0.08], col: { camera: false, grow: -0.05, maxY: 3 } }))
        for (let i = 0; i < 3; i++) {
          leaves.push(cone([x + (r() - 0.5) * 0.4, th + 0.6 + i * 1.15 * s, z + (r() - 0.5) * 0.4], (3.3 - i * 0.8) * s, 1.4 * s, leaf(), { seg: 7, r: [0, r() * 3, 0] }))
        }
      } else {
        // 향나무 (나선형)
        trunks.push(cyl([x, 0.4, z], 0.25 * s, 0.8, '#6b4a35', { seg: 6, col: { camera: false, maxY: 2 } }))
        for (let i = 0; i < 5; i++) {
          const a = i * 1.4
          leaves.push(sph([x + Math.cos(a) * 0.25 * s, (0.8 + i * 0.62) * s, z + Math.sin(a) * 0.25 * s], [(1.6 - i * 0.22) * s, 0.75 * s, (1.6 - i * 0.22) * s], leaf(), { w: 8, h: 6 }))
        }
      }
    }
    return { trunks, leaves }
  }, [trees, seed])
  return (
    <>
      <Merged prims={trunks} mat="flat" />
      <Merged prims={leaves} mat="flat" />
    </>
  )
}

/** 회양목 생울타리 + 꽃이 핀 화단 */
export function FlowerBed({ p, size, seed = 3, hedge = true }: { p: V3; size: [number, number]; seed?: number; hedge?: boolean }) {
  const prims = useMemo(() => {
    const r = rng(seed)
    const out: Prim[] = []
    const [w, d] = size
    // 벽돌 테두리
    out.push(box([p[0], p[1] + 0.18, p[2] - d / 2], [w + 0.3, 0.36, 0.15], '#a9533f', { col: { camera: false } }))
    out.push(box([p[0], p[1] + 0.18, p[2] + d / 2], [w + 0.3, 0.36, 0.15], '#a9533f', { col: { camera: false } }))
    out.push(box([p[0] - w / 2, p[1] + 0.18, p[2]], [0.15, 0.36, d], '#a9533f', { col: { camera: false } }))
    out.push(box([p[0] + w / 2, p[1] + 0.18, p[2]], [0.15, 0.36, d], '#a9533f', { col: { camera: false } }))
    out.push(box([p[0], p[1] + 0.12, p[2]], [w, 0.24, d], '#6b4a32'))
    // 흙 안쪽 충돌(낮음): 밟고 올라갈 수 있음
    if (hedge) {
      const n = Math.max(1, Math.floor(w / 1.1))
      for (let i = 0; i < n; i++) {
        const x = p[0] - w / 2 + (i + 0.5) * (w / n)
        out.push(sph([x, p[1] + 0.55, p[2] - d * 0.22], [1.0, 0.75, 0.8], r() > 0.5 ? '#4f8a3e' : '#5b9a48', { w: 8, h: 6 }))
      }
    }
    const flowerColors = ['#e8453c', '#f6c344', '#f08bb0', '#9b6fd6', '#ffffff', '#ff8c42']
    const count = Math.floor(w * d * 7)
    for (let i = 0; i < count; i++) {
      const x = p[0] - w / 2 + 0.15 + r() * (w - 0.3)
      const z = p[2] + (hedge ? 0.05 : -d / 2 + 0.15) + r() * (hedge ? d / 2 - 0.2 : d - 0.3)
      const c = flowerColors[Math.floor(r() * flowerColors.length)]
      out.push(cyl([x, p[1] + 0.35, z], 0.03, 0.25, '#4d8a3a', { seg: 4 }))
      out.push(sph([x, p[1] + 0.5, z], 0.14 + r() * 0.06, c, { w: 6, h: 4 }))
    }
    return out
  }, [p[0], p[1], p[2], size[0], size[1], seed, hedge])
  return <Merged prims={prims} mat="flat" />
}

/** 작은 풀숲 */
export function Bushes({ spots, seed = 4, color = '#5a9a45' }: { spots: [number, number, number][]; seed?: number; color?: string }) {
  const prims = useMemo(() => {
    const r = rng(seed)
    const out: Prim[] = []
    for (const [x, z, s] of spots) {
      for (let k = 0; k < 3; k++) out.push(ico([x + (r() - 0.5) * s, s * 0.35, z + (r() - 0.5) * s], s * (0.7 + r() * 0.3), color, { detail: 1, j: 0.1 }))
    }
    return out
  }, [spots, seed, color])
  return <Merged prims={prims} mat="flat" />
}
