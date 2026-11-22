import { useMemo } from 'react'
import { Merged } from '../../engine/Merged'
import { box, cyl, sph, type Prim } from '../../engine/geo'
import { useColliders, type LocalBox } from '../../engine/place'
import { Sign } from '../../engine/Sign'
import { priceTag } from '../env/paint'
import { useInteractable } from '../../game/interactions'
import { useGame } from '../../game/store'
import { sfx } from '../../game/sfx'
import { PRICES } from '../../game/items'

/** 문방구와 분식집 사이 골목 입구의 달고나 노점 */
export function DalgonaStand() {
  const X = 4,
    Z = 18.3
  const { prims, metal } = useMemo(() => {
    const p: Prim[] = []
    const m: Prim[] = []
    p.push(box([X, 0.62, Z], [1.5, 0.05, 0.8], '#e9e2d2'))
    for (const dx of [-0.65, 0.65]) for (const dz of [-0.32, 0.32]) m.push(box([X + dx, 0.36, Z + dz], [0.04, 0.5, 0.04], '#777'))
    // 버너 + 국자
    m.push(cyl([X - 0.35, 0.72, Z], 0.32, 0.14, '#3a3a3a', { seg: 12 }))
    m.push(cyl([X - 0.35, 0.83, Z], 0.18, 0.04, '#c0c4c6', { seg: 10 }))
    m.push(box([X - 0.12, 0.84, Z], [0.32, 0.02, 0.03], '#c0c4c6'))
    // 달고나들
    const shapes = ['#d98a2b', '#c97a22', '#e09a3a']
    for (let i = 0; i < 6; i++) {
      p.push(cyl([X + 0.15 + (i % 3) * 0.2, 0.655, Z - 0.15 + Math.floor(i / 3) * 0.25], 0.17, 0.015, shapes[i % 3], { seg: 14 }))
    }
    p.push(box([X + 0.35, 0.66, Z + 0.28], [0.25, 0.01, 0.12], '#f7f7f7'))
    // 꼬마 의자
    for (const dx of [-0.4, 0.4]) {
      p.push(cyl([X + dx, 0.17, Z - 0.75], 0.32, 0.05, '#2f7de1', { seg: 10 }))
      for (const k of [-1, 1]) m.push(box([X + dx + k * 0.1, 0.08, Z - 0.75], [0.03, 0.16, 0.25], '#666'))
    }
    // 파라솔
    m.push(cyl([X + 0.7, 1.3, Z + 0.3], 0.05, 2.0, '#aaa', { seg: 5 }))
    p.push(cyl([X + 0.7, 2.25, Z + 0.3], 2.2, 0.35, '#ffd43b', { seg: 10, taper: 0.05 }))
    p.push(sph([X + 0.7, 2.44, Z + 0.3], 0.1, '#e03131'))
    return { prims: p, metal: m }
  }, [])
  useColliders(useMemo<LocalBox[]>(() => [{ min: [X - 0.75, 0, Z - 0.4], max: [X + 0.75, 0.9, Z + 0.4], camera: false }], []))
  useInteractable({
    id: 'dalgona',
    p: [X, 1, Z - 1.1],
    radius: 1.4,
    height: 1.6,
    label: `[E] 달고나 뽑기 (${PRICES.dalgona}원)`,
    action: () => {
      sfx.click()
      useGame.getState().openModal({ type: 'dalgona' })
    },
  })
  return (
    <group>
      <Merged prims={prims} />
      <Merged prims={metal} mat="metal" />
      <Sign id="dalgona-sign" p={[X, 0.4, Z - 0.41]} r={[0, Math.PI, 0]} w={1.2} h={0.42} ppm={300} paint={priceTag([{ t: '달고나 뽑기', c: '#b35c00' }, { t: '1판 300원 · 성공하면 하나 더!', c: '#c92a2a', s: 0.8 }], { bg: '#fff3bf', seed: 14 })} />
    </group>
  )
}
