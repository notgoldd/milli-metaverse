import { useMemo } from 'react'
import { Merged } from '../../engine/Merged'
import { box, cyl, ico, rng, type Prim } from '../../engine/geo'
import { useColliders, type LocalBox } from '../../engine/place'
import { Sign } from '../../engine/Sign'
import { roundRect, seeded, txt, weather } from '../../engine/textures'
import { useInteractable } from '../../game/interactions'
import { useGame } from '../../game/store'
import { sfx } from '../../game/sfx'
import { SCHOOL } from '../../game/layout'
import { paintClassSign } from './classroomPaint'

const FY = SCHOOL.floorY
const CW = SCHOOL.corridorWallZ
const ZBi = SCHOOL.backZ + 0.4
const ZFi = SCHOOL.frontZ - 0.4

export function SchoolInterior() {
  const { prims, metal, cols } = useMemo(() => {
    const r = rng(77)
    const p: Prim[] = []
    const metal: Prim[] = []
    const cols: LocalBox[] = []
    // 현관 신발장 (좌우)
    for (const sx of [-1, 1]) {
      const x = sx * (5.875 - 0.19)
      const z0 = -72.6,
        z1 = -64.9
      p.push(box([x + sx * 0.17, FY + 0.78, (z0 + z1) / 2], [0.04, 1.56, z1 - z0], '#9c7448'))
      for (let i = 0; i <= 5; i++) p.push(box([x, FY + 0.02 + i * 0.305, (z0 + z1) / 2], [0.38, 0.03, z1 - z0], '#b78a58'))
      const n = 19
      for (let k = 0; k <= n; k++) p.push(box([x, FY + 0.78, z0 + (k * (z1 - z0)) / n], [0.38, 1.56, 0.03], '#b78a58'))
      for (let row = 0; row < 5; row++)
        for (let k = 0; k < n; k++) {
          if (r() < 0.45) continue
          const z = z0 + ((k + 0.5) * (z1 - z0)) / n
          const y = FY + 0.07 + row * 0.305
          const c = r() > 0.5 ? '#f4f4f0' : '#eef3ff'
          const acc = ['#3a6fd8', '#e04a4a', '#3a9a5a'][Math.floor(r() * 3)]
          for (const dz of [-0.06, 0.06]) {
            p.push(box([x - sx * 0.02, y, z + dz], [0.28, 0.08, 0.1], c))
            p.push(box([x - sx * 0.13, y + 0.01, z + dz], [0.06, 0.06, 0.105], acc))
          }
        }
      cols.push({ min: [x - 0.21, 0, z0], max: [x + 0.21, FY + 1.6, z1], camera: false })
      // 화분
      p.push(cyl([sx * 5.3, FY + 0.25, -64.2], 0.55, 0.5, '#c8693c', { seg: 12, taper: 1.2, col: { camera: false } }))
      for (let i = 0; i < 5; i++) p.push(ico([sx * 5.3 + (r() - 0.5) * 0.4, FY + 0.8 + i * 0.22, -64.2 + (r() - 0.5) * 0.4], 0.5 - i * 0.05, '#3f8a45', { detail: 0, j: 0.1 }))
    }
    // 안내판 이젤
    p.push(box([3.4, FY + 0.75, -70.95], [0.06, 1.5, 0.06], '#7a5534', { r: [0.12, 0, 0] }))
    p.push(box([2.7, FY + 0.75, -70.75], [0.06, 1.5, 0.06], '#7a5534', { r: [-0.1, 0, 0.05] }))
    p.push(box([4.1, FY + 0.75, -70.75], [0.06, 1.5, 0.06], '#7a5534', { r: [-0.1, 0, -0.05] }))
    p.push(box([3.4, FY + 1.45, -70.82], [1.75, 1.2, 0.05], '#7a5534'))
    cols.push({ min: [2.5, 0, -71.1], max: [4.3, 2, -70.5], camera: false })
    // 환영 현수막 줄
    for (const sx of [-1, 1]) metal.push(cyl([sx * 2.9, FY + 3.25, -73.3], 0.015, 0.7, '#777', { seg: 3 }))

    // 복도: 소화기함/음수대
    for (const x of [-26, -14, 14, 26]) {
      p.push(box([x, FY + 0.6, ZBi + 0.1], [0.5, 0.75, 0.2], '#d63c35'))
      p.push(box([x, FY + 0.6, ZBi + 0.205], [0.36, 0.5, 0.01], '#fbe9e7'))
    }
    metal.push(box([-20, FY + 0.45, ZBi + 0.3], [1.4, 0.9, 0.55], '#c9cdd0', { col: { camera: false } }))
    metal.push(box([-20, FY + 0.92, ZBi + 0.3], [1.45, 0.06, 0.6], '#e6e9eb'))
    for (const dx of [-0.4, 0, 0.4]) metal.push(cyl([-20 + dx, FY + 1.0, ZBi + 0.35], 0.05, 0.12, '#aaaaaa', { seg: 6 }))
    // 추억 게시판 틀
    p.push(box([0, FY + 1.65, ZBi + 0.03], [4.5, 1.75, 0.06], '#7a5534'))

    // 타임캡슐 보관실 내부 (창 너머로 보임)
    for (const z of [-72.6, -64.3]) {
      p.push(box([22.5, FY + 1.0, z], [9.5, 2.0, 0.4], '#9aa6ad'))
      for (let i = 0; i < 12; i++)
        for (let row = 0; row < 3; row++) {
          const x = 18.3 + i * 0.75
          const y = FY + 0.35 + row * 0.62
          metal.push(cyl([x, y, z + (z < -70 ? 0.3 : -0.3)], 0.28, 0.42, '#c8ced3', { seg: 10, r: [Math.PI / 2, 0, 0] }))
          p.push(cyl([x, y, z + (z < -70 ? 0.52 : -0.52)], 0.29, 0.05, ['#ffd43b', '#ff7a6b', '#6bc5ff', '#7bdc8a'][(i + row) % 4], { seg: 10, r: [Math.PI / 2, 0, 0] }))
        }
    }
    p.push(box([22.5, FY + 0.4, -68.5], [1.6, 0.8, 1.6], '#e9e2d0'))
    metal.push(cyl([22.5, FY + 1.5, -68.5], 1.0, 1.4, '#d9b54a', { seg: 20 }))
    metal.push(ico([22.5, FY + 2.25, -68.5], 1.0, '#d9b54a', { detail: 1 }))
    // 교무실 / 보건실 실루엣
    p.push(box([-30.0, FY + 0.38, -67], [1.4, 0.76, 2.4], '#8b6a45'))
    p.push(box([-30.0, FY + 0.98, -66.3], [0.5, 0.45, 0.45], '#d8d4c8'))
    p.push(box([30.0, FY + 0.35, -67.5], [1.0, 0.7, 2.2], '#f3f3f3'))
    p.push(box([30.0, FY + 0.75, -68.4], [0.9, 0.15, 0.4], '#ffffff'))
    return { prims: p, metal, cols }
  }, [])
  useColliders(cols)

  useInteractable({
    id: 'memory-board',
    p: [0, FY + 1, ZBi + 1.1],
    radius: 2.2,
    height: 2.0,
    label: '[E] 추억 게시판 보기',
    action: () => {
      sfx.paper()
      useGame.getState().openModal({ type: 'memoryBoard' })
    },
  })
  useInteractable({
    id: 'capsule-door',
    p: [18.35, FY + 1, CW - 1.0],
    radius: 1.7,
    height: 1.4,
    label: '[E] 타임캡슐 보관실 (준비중)',
    action: () => {
      sfx.click()
      useGame.getState().openModal({ type: 'timecapsule' })
    },
  })
  useInteractable({
    id: 'office-door',
    p: [-29.95, FY + 1, CW - 1.0],
    radius: 1.7,
    height: 1.4,
    label: '[E] 교무실 노크하기',
    action: () => {
      sfx.click()
      useGame.getState().toast('선생님: "숙제는 다 해왔니?" …앗, 15년 전 숙제가 생각났다!', 'info', '🧑‍🏫')
    },
  })
  useInteractable({
    id: 'health-door',
    p: [29.95, FY + 1, CW - 1.0],
    radius: 1.7,
    height: 1.4,
    label: '[E] 보건실 노크하기',
    action: () => {
      sfx.click()
      useGame.getState().toast('보건 선생님: "또 꾀병이지? 밴드 하나 붙여줄게~"', 'info', '🩹')
    },
  })

  return (
    <group>
      <Merged prims={prims} />
      <Merged prims={metal} mat="metal" />
      <Sign id="lobby-directory" p={[3.4, FY + 1.45, -70.79]} w={1.65} h={1.1} ppm={260} paint={paintDirectory} />
      <Sign id="lobby-welcome" p={[0, FY + 2.9, -73.3]} w={6.2} h={0.62} ppm={180} doubleSide paint={paintWelcome} />
      <Sign id="memory-board" p={[0, FY + 1.65, ZBi + 0.065]} w={4.3} h={1.55} ppm={220} paint={paintMemoryBoard} />
      <Sign id="poster-hall-1" p={[-9, FY + 1.6, ZBi + 0.01]} w={1.2} h={0.85} ppm={240} paint={posterPainter('복도에서는', '사뿐사뿐', '#4caf50')} />
      <Sign id="poster-hall-2" p={[9, FY + 1.6, ZBi + 0.01]} w={1.2} h={0.85} ppm={240} paint={posterPainter('바른 말', '고운 말', '#e91e63')} />
      <Sign id="poster-hall-3" p={[-3.8, FY + 1.6, ZBi + 0.01]} w={1.0} h={0.75} ppm={240} paint={posterPainter('독서는', '마음의 양식', '#ff9800')} />
      {/* 잠긴 방 표지판 */}
      <DoorPlate x={18.35} title="타임캡슐 보관실" />
      <DoorPlate x={-29.95} title="교무실" />
      <DoorPlate x={29.95} title="보건실" />
      <Sign id="capsule-banner" p={[22.5, FY + 2.75, -72.35]} w={5} h={0.6} ppm={160} paint={paintCapsuleBanner} />
    </group>
  )
}

function DoorPlate({ x, title }: { x: number; title: string }) {
  const prims = useMemo(() => [box([x, FY + 2.72, CW - 0.5], [0.06, 0.32, 0.95], '#8b6a45')], [x])
  return (
    <>
      <Merged prims={prims} />
      {[1, -1].map((s) => (
        <Sign key={s} id={`plate-${title}`} p={[x + s * 0.035, FY + 2.72, CW - 0.5]} r={[0, (s * Math.PI) / 2, 0]} w={0.9} h={0.27} ppm={300} paint={paintClassSign({ short: title })} />
      ))}
    </>
  )
}

function posterPainter(a: string, b: string, color: string) {
  return (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.fillStyle = '#fffdf3'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = color
    ctx.fillRect(0, h * 0.82, w, h * 0.18)
    txt(ctx, a, w / 2, h * 0.3, { size: h * 0.2, font: 'jua', color: '#333', maxW: w * 0.9 })
    txt(ctx, b, w / 2, h * 0.58, { size: h * 0.24, font: 'jua', color, maxW: w * 0.9 })
    weather(ctx, w, h, a.length, 0.4)
  }
}

function paintDirectory(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#fffaf0'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#ffd43b'
  ctx.fillRect(0, 0, w, h * 0.2)
  txt(ctx, '학습만화 동창회 안내도', w / 2, h * 0.1, { size: h * 0.1, font: 'jua', color: '#2b2118', maxW: w * 0.9 })
  const rows: [string, string, string][] = [
    ['←', '1반 마법천자문반', '#d6402f'],
    ['←', '2반 Why?반', '#2f7de1'],
    ['→', '3반 살아남기반', '#e8792f'],
    ['→', '타임캡슐 보관실 (준비중)', '#888'],
    ['↑', '추억 게시판 (복도 맞은편)', '#6a9c3a'],
  ]
  rows.forEach(([arrow, t, c], i) => {
    const y = h * (0.32 + i * 0.145)
    txt(ctx, arrow, w * 0.1, y, { size: h * 0.1, font: 'blackhan', color: c })
    txt(ctx, t, w * 0.2, y, { size: h * 0.085, font: 'jua', color: '#333', align: 'left', maxW: w * 0.75 })
  })
}

function paintWelcome(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#ffd43b'
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < w; i += h * 0.5) {
    ctx.fillStyle = i % (h) === 0 ? '#ff8a65' : '#4fc3f7'
    ctx.beginPath()
    ctx.moveTo(i, 0)
    ctx.lineTo(i + h * 0.25, h * 0.18)
    ctx.lineTo(i + h * 0.5, 0)
    ctx.fill()
  }
  txt(ctx, '어서 와! 15년 만의 등교를 환영해', w / 2, h * 0.58, { size: h * 0.48, font: 'jua', color: '#2b2118', maxW: w * 0.92 })
}

function paintMemoryBoard(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#3f6b4f'
  ctx.fillRect(0, 0, w, h)
  txt(ctx, '추억 게시판', w / 2, h * 0.11, { size: h * 0.1, font: 'jua', color: '#ffe27a' })
  const notes = [
    ['마법천자문 외치면서', '빗자루 들고 뛰었지 ㅋㅋ', '#fff59d'],
    ['Why? 읽고 과학자가', '될 줄 알았는데…', '#b3e5fc'],
    ['살아남기 보고 서바이벌', '가방 싸둔 사람 손!', '#ffccbc'],
    ['도서관 학습만화 코너', '자리 맡기 전쟁', '#c8e6c9'],
    ['쿨피스 얼려서', '숟가락으로 긁어먹기', '#f8bbd0'],
    ['곧 여러분의 추억이', '여기 붙어요!', '#ffffff'],
  ]
  const r = seeded(21)
  notes.forEach(([a, b, c], i) => {
    const x = w * (0.04 + (i % 3) * 0.32)
    const y = h * (0.22 + Math.floor(i / 3) * 0.38)
    ctx.save()
    ctx.translate(x + w * 0.14, y + h * 0.16)
    ctx.rotate((r() - 0.5) * 0.12)
    ctx.fillStyle = 'rgba(0,0,0,0.2)'
    ctx.fillRect(-w * 0.14 + 4, -h * 0.16 + 5, w * 0.28, h * 0.32)
    ctx.fillStyle = c
    roundRect(ctx, -w * 0.14, -h * 0.16, w * 0.28, h * 0.32, 6)
    ctx.fill()
    txt(ctx, a, 0, -h * 0.05, { size: h * 0.065, font: 'pen', color: '#333', maxW: w * 0.26 })
    txt(ctx, b, 0, h * 0.06, { size: h * 0.065, font: 'pen', color: '#333', maxW: w * 0.26 })
    ctx.fillStyle = '#e53935'
    ctx.beginPath()
    ctx.arc(0, -h * 0.14, 6, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  })
}

function paintCapsuleBanner(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#2d3f73'
  ctx.fillRect(0, 0, w, h)
  txt(ctx, '15년 전의 나에게, 15년 후의 나에게', w / 2, h / 2 + 2, { size: h * 0.48, font: 'jua', color: '#ffd43b', maxW: w * 0.92 })
}
