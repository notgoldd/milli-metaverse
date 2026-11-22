import { useMemo } from 'react'
import * as THREE from 'three'
import { Merged } from '../../engine/Merged'
import { box, cone, cyl, ico, rng, type Prim } from '../../engine/geo'
import { useColliders, type LocalBox } from '../../engine/place'
import { canvasTex, txt } from '../../engine/textures'
import { texMat } from '../../engine/materials'
import { Trees, type TreeDef } from './Vegetation'

/** 멀리 보이는 산, 아파트, 다세대 주택, 골목 담장 */
export function Backdrop() {
  return (
    <group>
      <Mountains />
      <Apartments />
      <Houses />
      <AlleyWalls />
      <Trees trees={BACK_TREES} seed={9} />
    </group>
  )
}

const BACK_TREES: TreeDef[] = [
  { p: [-62, 30], kind: 'round', s: 1.2 },
  { p: [62, 28], kind: 'round', s: 1.3 },
  { p: [-16, 45], kind: 'ginkgo' },
  { p: [10, 45], kind: 'round' },
  { p: [44, 45], kind: 'ginkgo' },
  { p: [-70, -20], kind: 'round', s: 1.4 },
  { p: [70, -30], kind: 'round', s: 1.4 },
  { p: [72, 4], kind: 'pine', s: 1.2 },
  { p: [-72, 6], kind: 'pine', s: 1.2 },
]

function Mountains() {
  const prims = useMemo(() => {
    const r = rng(101)
    const p: Prim[] = []
    const ring = (count: number, distMin: number, distMax: number, aMin: number, aMax: number, hMin: number, hMax: number, colors: string[]) => {
      for (let i = 0; i < count; i++) {
        const a = aMin + (i / count) * (aMax - aMin) + (r() - 0.5) * 0.12
        const dist = distMin + r() * (distMax - distMin)
        const h = hMin + r() * (hMax - hMin)
        const wdt = h * (2.4 + r())
        p.push(ico([Math.sin(a) * dist, h * 0.2, -20 - Math.cos(a) * dist], [wdt, h * 1.6, wdt * 0.8], colors[Math.floor(r() * colors.length)], { detail: 1, r: [0, r() * 3, 0] }))
      }
    }
    // 학교 뒷산 (가까운 초록)
    ring(9, 135, 160, -1.0, 1.0, 26, 42, ['#6f9a5a', '#7ea866', '#63904f'])
    // 먼 산 (푸른빛)
    ring(14, 220, 260, -1.7, 1.7, 40, 70, ['#8fae9c', '#9bb7a8', '#86a493'])
    ring(10, 210, 250, 2.2, 4.1, 30, 55, ['#93b0a1', '#a0bbab'])
    return p
  }, [])
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }), [])
  return <Merged prims={prims} mat={mat} cast={false} receive={false} />
}

function Apartments() {
  const tex = useMemo(
    () =>
      canvasTex(
        'apt-facade',
        256,
        512,
        (ctx, w, h) => {
          ctx.fillStyle = '#f1ebdf'
          ctx.fillRect(0, 0, w, h)
          const rows = 15,
            cols = 4
          for (let r = 0; r < rows; r++)
            for (let c = 0; c < cols; c++) {
              const x = 10 + c * ((w - 20) / cols)
              const y = 10 + r * ((h - 20) / rows)
              ctx.fillStyle = '#d4c9b5'
              ctx.fillRect(x, y + 20, (w - 20) / cols - 6, 6)
              ctx.fillStyle = (r * 7 + c * 3) % 5 === 0 ? '#9db6c2' : '#7f9caa'
              ctx.fillRect(x + 4, y + 4, (w - 20) / cols - 14, 15)
            }
        },
        { repeat: [1, 1] },
      ),
    [],
  )
  const mat = useMemo(() => texMat(tex, { rough: 0.9 }), [tex])
  const blocks = useMemo(() => {
    const r = rng(5)
    const out: { p: [number, number, number]; s: [number, number, number]; n: string; ry: number }[] = []
    const spots: [number, number, number][] = [
      [-90, 85, 0.1],
      [-50, 95, 0],
      [-10, 90, -0.05],
      [35, 92, 0.05],
      [80, 82, -0.1],
      [120, 40, 1.2],
      [-125, 30, -1.3],
      [-115, -60, -1.5],
      [118, -70, 1.5],
    ]
    spots.forEach(([x, z, ry], i) => {
      const h = 34 + r() * 12
      out.push({ p: [x, h / 2, z], s: [34, h, 12], n: `${101 + i}`, ry })
    })
    return out
  }, [])
  return (
    <group>
      {blocks.map((b) => (
        <group key={b.n} position={b.p} rotation-y={b.ry}>
          <mesh material={mat} scale={b.s}>
            <boxGeometry />
          </mesh>
          <AptNumber n={b.n} h={b.s[1]} w={b.s[0]} d={b.s[2]} />
        </group>
      ))}
    </group>
  )
}

function AptNumber({ n, h, w, d }: { n: string; h: number; w: number; d: number }) {
  const mat = useMemo(() => {
    const t = canvasTex(`apt-no-${n}`, 256, 128, (ctx, cw, ch) => {
      ctx.clearRect(0, 0, cw, ch)
      txt(ctx, `${n}동`, cw / 2, ch / 2 + 4, { size: ch * 0.7, font: 'blackhan', color: '#5a6f8a' })
    })
    return texMat(t, { transparent: true, alphaTest: 0.1 })
  }, [n])
  return (
    <>
      <mesh material={mat} position={[w * 0.32, h / 2 - 3, -d / 2 - 0.05]} rotation-y={Math.PI}>
        <planeGeometry args={[6, 3]} />
      </mesh>
      <mesh material={mat} position={[w * 0.32, h / 2 - 3, d / 2 + 0.05]}>
        <planeGeometry args={[6, 3]} />
      </mesh>
    </>
  )
}

function Houses() {
  const prims = useMemo(() => {
    const r = rng(17)
    const p: Prim[] = []
    const house = (x: number, z: number, w: number, d: number, floors: number, color: string) => {
      const H = floors * 2.9
      p.push(box([x, H / 2, z], [w, H, d], color, { col: { solid: false, camera: true } }))
      p.push(box([x, H + 0.25, z], [w + 0.2, 0.5, d + 0.2], '#d8cdbb'))
      for (let f = 0; f < floors; f++)
        for (let i = 0; i < Math.floor(w / 3); i++) {
          const wx = x - w / 2 + 1.5 + i * 3
          p.push(box([wx, f * 2.9 + 1.6, z - d / 2 - 0.03], [1.6, 1.1, 0.05], '#6f93a6', { j: 0.1 }))
          p.push(box([wx, f * 2.9 + 1.6, z - d / 2 - 0.06], [1.7, 0.05, 0.05], '#e8e8e8'))
        }
      // 옥상 초록 물탱크/안테나
      p.push(cyl([x + w * 0.2, H + 1.2, z], 1.3, 1.3, '#3d8f5a', { seg: 10 }))
      p.push(cyl([x - w * 0.3, H + 1.2, z], 0.05, 2, '#888', { seg: 4 }))
      p.push(box([x - w * 0.3, H + 2.0, z], [1.2, 0.05, 0.05], '#888'))
      if (r() > 0.5) p.push(box([x + w * 0.1, H + 0.9, z + d * 0.2], [w * 0.5, 0.04, 0.04], '#ddd'))
    }
    const brick = ['#a5523d', '#b0624a', '#9a4a36', '#c08a6a', '#e0cdb0']
    let x = -60
    while (x < 60) {
      const w = 9 + r() * 5
      house(x + w / 2, 50.5 + r() * 3, w, 8, 3 + Math.floor(r() * 2), brick[Math.floor(r() * brick.length)])
      x += w + 1.5
    }
    // 학교 양옆 바깥 주택
    for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) house(sx * (72 + (i % 2) * 6), -15 - i * 16, 10, 12, 2 + (i % 2), brick[(i + 2) % brick.length])
    return p
  }, [])
  return <Merged prims={prims} />
}

/** 상가 사이 골목: 낮은 담장 + 대문으로 막음 */
function AlleyWalls() {
  const alleys: [number, number][] = [
    [-18, -14],
    [2, 6],
    [18, 24.5],
    [39.5, 43],
    [57, 64],
  ]
  const { prims, cols } = useMemo(() => {
    const p: Prim[] = []
    const cols: LocalBox[] = []
    for (const [a, b] of alleys) {
      const z = 23
      p.push(box([(a + b) / 2, 0.9, z], [b - a, 1.8, 0.3], '#b5634d', { j: 0.05 }))
      p.push(box([(a + b) / 2, 1.85, z], [b - a + 0.1, 0.1, 0.4], '#d8cdbb'))
      if (b - a > 3) {
        p.push(box([(a + b) / 2, 1.0, z - 0.17], [1.6, 1.8, 0.05], '#3d6e8a'))
        p.push(cone([(a + b) / 2 - 1.4, 0.4, z - 0.6], 0.7, 0.8, '#5a9a45', { seg: 6 }))
      }
      // 화분
      p.push(cyl([a + 0.6, 0.25, z - 0.6], 0.5, 0.5, '#c8693c', { seg: 8 }))
      p.push(ico([a + 0.6, 0.75, z - 0.6], 0.7, '#4f8a3e', { detail: 0 }))
      cols.push({ min: [a, 0, z - 0.2], max: [b, 2.4, z + 0.2], camera: false })
    }
    return { prims: p, cols }
  }, [])
  useColliders(cols)
  return <Merged prims={prims} />
}
