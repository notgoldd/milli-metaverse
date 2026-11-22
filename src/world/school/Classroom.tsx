import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Merged } from '../../engine/Merged'
import { G, box, cone, custom, cyl, rng, sph, type Prim } from '../../engine/geo'
import { Place, useColliders, type LocalBox, type V3 } from '../../engine/place'
import { Sign } from '../../engine/Sign'
import { canvasTex, redrawTex, txt } from '../../engine/textures'
import { useInteractable } from '../../game/interactions'
import { attachTo, player, runScript } from '../../game/playerState'
import { useGame } from '../../game/store'
import { attend } from '../../game/actions'
import { sfx } from '../../game/sfx'
import { SCHOOL, type ClassTheme, type RoomDef } from '../../game/layout'
import { paintClockFace, paintTaegukgi } from '../env/paint'
import { ClockHands, DOOR_H, DOOR_W, classDoorXs } from './SchoolBuilding'
import {
  THEME,
  paintBlackboard,
  paintBulletin,
  paintCleaning,
  paintClassSign,
  paintHanjaRow,
  paintMapPoster,
  paintMotto,
  paintSpines,
  paintTimetable,
  paintTvScreen,
  paintWhyPoster,
} from './classroomPaint'

const FY = SCHOOL.floorY
const CW = SCHOOL.corridorWallZ
const ZIN = SCHOOL.frontZ - 0.4
const CZ = (CW + ZIN) / 2 // 교실 중심 z (-68.45)
const ZC = CW - CZ // 복도벽 중심 (로컬)
const ZN = ZC + 0.125 // 복도벽 안쪽 면
const ZS = ZIN - CZ // 앞벽 안쪽 면
const XW = 5.375 // 좌우 벽 안쪽 면

const ROWS_X = [-2.4, -0.7, 1.0, 2.7]
const PAIRS_Z = [-2.55, 0, 2.55]
const WOOD = '#c99c64'
const METAL = '#64736d'

/** 교실 좌석 월드 좌표 (NPC 배치용) */
export function classSeat(room: RoomDef, row: number, pair: number, side: -1 | 1): { p: V3; yaw: number } {
  const cx = (room.minX + room.maxX) / 2
  return { p: [cx + ROWS_X[row] + 0.42, FY + 0.36, CZ + PAIRS_Z[pair] + side * 0.34], yaw: -Math.PI / 2 }
}

export function Classroom({ room }: { room: RoomDef }) {
  const cx = (room.minX + room.maxX) / 2
  return (
    <Place p={[cx, 0, CZ]}>
      <ClassroomInner room={room} />
    </Place>
  )
}

function ClassroomInner({ room }: { room: RoomDef }) {
  const theme = room.theme as ClassTheme
  const cx = (room.minX + room.maxX) / 2
  const T = THEME[theme]
  const nickname = useGame((s) => s.profile.nickname)

  useEffect(() => {
    redrawTex(`blackboard-${theme}`)
    redrawTex(`bulletin-${theme}`)
  }, [nickname, theme])

  const { prims, metal, glass, cols } = useMemo(() => {
    const r = rng(theme.length * 31)
    const p: Prim[] = []
    const metal: Prim[] = []
    const glass: Prim[] = []
    const cols: LocalBox[] = []
    // 칠판 틀 + 분필받이
    p.push(box([-XW + 0.03, FY + 2.26, 0], [0.06, 0.07, 5.6], '#b7bcb8'))
    p.push(box([-XW + 0.03, FY + 0.95, 0], [0.06, 0.07, 5.6], '#b7bcb8'))
    for (const s of [-1, 1]) p.push(box([-XW + 0.03, FY + 1.6, s * 2.78], [0.06, 1.38, 0.07], '#b7bcb8'))
    p.push(box([-XW + 0.1, FY + 0.92, 0], [0.14, 0.04, 5.4], '#a9aea9'))
    for (let i = 0; i < 6; i++) p.push(cyl([-XW + 0.1, FY + 0.955, -2 + i * 0.5 + r() * 0.2], 0.022, 0.08, ['#ffffff', '#fff27a', '#ffb3c7', '#9fd8ff'][i % 4], { seg: 6, r: [Math.PI / 2, 0, r()] }))
    p.push(box([-XW + 0.1, FY + 0.97, 1.4], [0.06, 0.05, 0.16], '#5c4a3a'))
    p.push(box([-XW + 0.1, FY + 0.995, 1.4], [0.065, 0.01, 0.165], '#dddddd'))
    // 태극기/급훈/스피커 액자
    p.push(box([-XW + 0.02, FY + 2.65, 0], [0.04, 0.68, 0.98], '#6b4a2b'))
    p.push(box([-XW + 0.06, FY + 2.88, 2.7], [0.16, 0.32, 0.46], '#7b5a3a'))
    p.push(box([-XW + 0.13, FY + 2.88, 2.7], [0.02, 0.24, 0.38], '#3b2e24'))
    // 교탁 + 출석부
    p.push(box([-4.2, FY + 0.52, 0.2], [0.55, 1.04, 0.95], '#a8794a', { col: true }))
    p.push(box([-4.2, FY + 1.06, 0.2], [0.65, 0.05, 1.05], '#8d6238'))
    p.push(box([-4.15, FY + 1.1, 0.35], [0.24, 0.03, 0.32], '#2c4a7a'))
    p.push(box([-4.0, FY + 0.6, 0.2], [0.02, 0.5, 0.6], '#c9a070'))
    // 교사용 책상 + 의자
    p.push(box([-4.3, FY + 0.72, 3.45], [0.75, 0.04, 1.4], '#8b6a45', { col: { maxY: FY + 0.76 } }))
    p.push(box([-4.3, FY + 0.36, 2.95], [0.7, 0.7, 0.4], '#9fa7a2'))
    for (const dz of [-0.62, 0.62]) for (const dx of [-0.3, 0.3]) metal.push(box([-4.3 + dx, FY + 0.35, 3.45 + dz], [0.04, 0.7, 0.04], METAL))
    p.push(box([-3.75, FY + 0.45, 3.45], [0.4, 0.05, 0.42], '#3b3b3b'))
    p.push(box([-3.55, FY + 0.72, 3.45], [0.05, 0.5, 0.42], '#3b3b3b'))
    p.push(box([-4.3, FY + 0.84, 3.8], [0.22, 0.18, 0.3], '#d6d0c2'))
    p.push(cyl([-4.35, FY + 0.82, 3.0], 0.1, 0.12, '#f2f2f2', { seg: 10 }))
    // 학생 책상/의자 (4줄 × 3분단 × 2)
    for (const rx of ROWS_X) {
      for (const pz of PAIRS_Z) {
        cols.push({ min: [rx - 0.24, 0, pz - 0.68], max: [rx + 0.62, FY + 0.82, pz + 0.68], camera: false })
        for (const side of [-1, 1]) {
          const z = pz + side * 0.34
          p.push(box([rx, FY + 0.7, z], [0.46, 0.03, 0.64], WOOD, { j: 0.06 }))
          metal.push(box([rx, FY + 0.62, z], [0.4, 0.1, 0.58], '#7f9a8b'))
          for (const dx of [-0.19, 0.19]) for (const dz of [-0.27, 0.27]) metal.push(box([rx + dx, FY + 0.31, z + dz], [0.03, 0.62, 0.03], METAL))
          const chx = rx + 0.44
          p.push(box([chx, FY + 0.42, z], [0.36, 0.03, 0.36], WOOD, { j: 0.06 }))
          p.push(box([chx + 0.17, FY + 0.68, z], [0.03, 0.26, 0.34], WOOD, { j: 0.06 }))
          for (const dz of [-0.16, 0.16]) {
            metal.push(box([chx + 0.17, FY + 0.34, z + dz], [0.03, 0.68, 0.03], METAL))
            metal.push(box([chx - 0.16, FY + 0.21, z + dz], [0.03, 0.42, 0.03], METAL))
          }
          const k = r()
          if (k < 0.35) p.push(box([rx + 0.02, FY + 0.73, z + (r() - 0.5) * 0.2], [0.2, 0.025, 0.26], ['#e74c3c', '#3498db', '#f1c40f', '#2ecc71', T.accent][Math.floor(r() * 5)], { r: [0, (r() - 0.5) * 0.6, 0] }))
          else if (k < 0.55) p.push(box([rx + 0.05, FY + 0.735, z], [0.07, 0.035, 0.22], ['#ff7aa2', '#5fa8ff', '#9b59b6'][Math.floor(r() * 3)], { r: [0, 0.3, 0] }))
          else if (k < 0.65) p.push(box([rx + 0.1, FY + 0.73, z], [0.08, 0.02, 0.17], '#ffcf33', { r: [0, r(), 0] }))
        }
      }
    }
    // 사물함
    p.push(box([XW - 0.21, FY + 0.7, 0], [0.42, 1.4, 7.25], '#d9cfbd', { col: true }))
    const lockerColors = ['#f7b2b7', '#a8d8ea', '#ffe29a', '#b8e0b4', '#d4b8f0', '#ffc8a2']
    for (let row = 0; row < 2; row++)
      for (let i = 0; i < 12; i++) {
        const z = -3.3 + i * 0.6
        const y = FY + 0.4 + row * 0.66
        p.push(box([XW - 0.43, y, z], [0.02, 0.6, 0.55], lockerColors[(i + row * 3) % lockerColors.length], { j: 0.05 }))
        p.push(box([XW - 0.445, y + 0.18, z], [0.01, 0.07, 0.3], '#ffffff'))
        metal.push(box([XW - 0.45, y - 0.05, z + 0.2], [0.02, 0.1, 0.03], '#999999'))
      }
    // 게시판 틀
    p.push(box([XW - 0.02, FY + 2.3, 0], [0.04, 1.22, 7.55], '#8b6a45'))
    // 청소도구함 + 대걸레
    metal.push(box([XW - 0.23, FY + 0.93, 4.45], [0.45, 1.86, 0.62], '#8fa1ad', { col: true }))
    metal.push(box([XW - 0.46, FY + 0.93, 4.45], [0.01, 1.8, 0.01], '#6d7f8a'))
    metal.push(box([XW - 0.47, FY + 1.0, 4.36], [0.02, 0.12, 0.03], '#555'))
    p.push(cyl([XW - 0.5, FY + 0.85, 3.95], 0.035, 1.7, '#c8a46e', { seg: 6, r: [0, 0, 0.12] }))
    p.push(box([XW - 0.42, FY + 0.06, 3.95], [0.32, 0.1, 0.12], '#9aa0a6'))
    p.push(cyl([XW - 0.62, FY + 0.2, 4.0], 0.38, 0.38, '#3f8fd8', { seg: 12 }))
    // 책장 (복도 쪽 벽)
    p.push(box([0, FY + 0.8, ZN + 0.03], [4.1, 1.6, 0.04], '#7a5534'))
    for (const sx of [-1, 1]) p.push(box([sx * 2.05, FY + 0.8, ZN + 0.19], [0.05, 1.6, 0.36], '#8d6238'))
    for (let i = 0; i < 5; i++) p.push(box([0, FY + 0.02 + i * 0.385, ZN + 0.19], [4.1, 0.04, 0.36], '#8d6238'))
    cols.push({ min: [-2.1, 0, ZN], max: [2.1, FY + 1.62, ZN + 0.38], camera: false })
    // 커튼 + 레일
    const a0 = -5.5 + 0.7,
      ww = (9.6 - 0.7) / 3
    for (let i = 0; i < 3; i++) {
      const wa = a0 + i * (ww + 0.35)
      for (const ex of [wa + 0.15, wa + ww - 0.15]) p.push(box([ex, FY + 1.85, ZS - 0.1], [0.32, 2.0, 0.08], T.curtain, { j: 0.05 }))
    }
    metal.push(box([0, FY + 2.92, ZS - 0.1], [10.6, 0.04, 0.04], '#bbbbbb'))
    // 징두리 판벽
    p.push(box([0, FY + 0.46, ZS - 0.015], [10.7, 0.88, 0.03], '#cfb48c'))
    p.push(box([-XW + 0.015, FY + 0.46, 0], [0.03, 0.88, 9.9], '#cfb48c'))
    // TV
    metal.push(box([-XW + 0.12, FY + 2.6, -4.3], [0.2, 0.06, 0.1], '#555'))
    p.push(box([-4.98, FY + 2.6, -4.3], [0.52, 0.48, 0.6], '#3a3d42'))
    p.push(box([-4.71, FY + 2.6, -4.3], [0.03, 0.42, 0.54], '#25282c'))

    // 테마 장식
    if (theme === 'magic') {
      for (let i = 0; i < 5; i++) {
        p.push(custom(G.torus(0.04, 4, 24), [4.05, FY + 0.03, 0], [1.6 - i * 0.28, 1.6 - i * 0.28, 1.6 - i * 0.28], i % 2 ? '#f2c14e' : '#c0392b', { r: [Math.PI / 2, 0, 0] }))
      }
      p.push(cyl([4.05, FY + 0.01, 0], 1.75, 0.02, '#7a1f12', { seg: 24 }))
      // 여의봉 장난감
      p.push(cyl([XW - 0.75, FY + 1.0, -3.9], 0.07, 1.9, '#c0392b', { seg: 8, r: [0, 0, 0.18] }))
      p.push(cyl([XW - 0.92, FY + 1.92, -3.9], 0.11, 0.12, '#f2c14e', { seg: 8, r: [0, 0, 0.18] }))
      p.push(cyl([XW - 0.58, FY + 0.08, -3.9], 0.11, 0.12, '#f2c14e', { seg: 8, r: [0, 0, 0.18] }))
      // 족자
      p.push(cyl([-XW + 0.05, FY + 2.32, 3.9], 0.05, 0.75, '#6b4a2b', { seg: 6, r: [Math.PI / 2, 0, 0] }))
      p.push(cyl([-XW + 0.05, FY + 0.78, 3.9], 0.05, 0.75, '#6b4a2b', { seg: 6, r: [Math.PI / 2, 0, 0] }))
    } else if (theme === 'why') {
      // 과학 탁자
      p.push(box([4.0, FY + 0.72, 0], [0.8, 0.04, 1.6], '#8b6a45', { col: { maxY: FY + 0.76 } }))
      for (const dz of [-0.7, 0.7]) for (const dx of [-0.33, 0.33]) metal.push(box([4.0 + dx, FY + 0.36, dz], [0.04, 0.72, 0.04], METAL))
      // 지구본
      metal.push(cyl([4.0, FY + 0.78, -0.45], 0.16, 0.06, '#5a4a3a', { seg: 10 }))
      metal.push(custom(G.torus(0.04, 4, 20, Math.PI), [4.0, FY + 1.02, -0.45], [0.46, 0.46, 0.46], '#b08d57', { r: [0, Math.PI / 2, 0.4] }))
      p.push(sph([4.0, FY + 1.02, -0.45], 0.38, '#3b8fd9', { w: 16, h: 12 }))
      p.push(sph([4.05, FY + 1.08, -0.38], [0.2, 0.16, 0.12], '#6cbf5a', { w: 8, h: 6 }))
      // 현미경
      metal.push(box([4.0, FY + 0.76, 0.15], [0.18, 0.03, 0.22], '#333'))
      metal.push(box([4.0, FY + 0.92, 0.2], [0.05, 0.3, 0.05], '#333'))
      metal.push(cyl([4.0, FY + 1.05, 0.12], 0.06, 0.25, '#f0f0f0', { seg: 8, r: [-0.4, 0, 0] }))
      metal.push(box([4.0, FY + 0.86, 0.12], [0.14, 0.02, 0.12], '#555'))
      // 비커
      for (let i = 0; i < 3; i++) {
        glass.push(cyl([3.85 + i * 0.15, FY + 0.83, 0.55], 0.1, 0.16, '#cfeaf2', { seg: 10 }))
        p.push(cyl([3.85 + i * 0.15, FY + 0.79, 0.55], 0.085, 0.08, ['#ff6b6b', '#4dd4ac', '#ffd43b'][i], { seg: 10 }))
      }
      // 화산 모형
      p.push(cone([4.0, FY + 0.88, -0.05], 0.3, 0.24, '#8b5a3c', { seg: 9 }))
      p.push(cyl([4.0, FY + 1.0, -0.05], 0.08, 0.02, '#ff5a1f', { seg: 8 }))
    } else {
      // 텐트
      p.push(custom(G.hemi(10, 5), [4.0, FY, 0.0], [1.55, 1.4, 1.7], '#f08a24', { col: { maxY: FY + 1.0, grow: -0.15 } }))
      p.push(box([3.25, FY + 0.35, 0], [0.02, 0.6, 0.45], '#5a3a1e'))
      p.push(cyl([4.0, FY + 0.7, 0], 0.04, 1.45, '#6a4a2a', { seg: 5 }))
      // 모닥불
      for (let i = 0; i < 3; i++) p.push(cyl([3.6, FY + 0.06, 2.2], 0.08, 0.55, '#6b4423', { seg: 6, r: [Math.PI / 2, (i * Math.PI) / 3, 0] }))
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2
        p.push(sph([3.6 + Math.cos(a) * 0.36, FY + 0.06, 2.2 + Math.sin(a) * 0.36], [0.14, 0.1, 0.12], '#8d8a84', { w: 6, h: 4 }))
      }
      // 배낭/밧줄
      p.push(box([3.3, FY + 0.25, -1.3], [0.3, 0.45, 0.35], '#5c7a3a'))
      p.push(box([3.3, FY + 0.5, -1.3], [0.32, 0.12, 0.36], '#4a6530'))
      p.push(custom(G.torus(0.25, 6, 16), [3.55, FY + 0.06, -2.1], [0.5, 0.5, 0.5], '#c9a35e', { r: [Math.PI / 2, 0, 0] }))
      p.push(custom(G.torus(0.25, 6, 16), [3.55, FY + 0.12, -2.1], [0.42, 0.42, 0.42], '#c9a35e', { r: [Math.PI / 2, 0, 0] }))
      // 야자 화분
      for (const z of [-1.9, 2.0]) {
        p.push(cyl([z, FY + 0.2, ZS - 0.5], 0.4, 0.4, '#b5651d', { seg: 10, taper: 1.2 }))
        p.push(cyl([z, FY + 0.85, ZS - 0.5], 0.08, 1.0, '#8b6b3a', { seg: 6 }))
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2
          p.push(box([z + Math.cos(a) * 0.35, FY + 1.35, ZS - 0.5 + Math.sin(a) * 0.35], [0.7, 0.03, 0.18], '#4f9a3a', { r: [0, -a, -0.45] }))
        }
      }
      p.push(box([-XW + 0.04, FY + 1.6, 3.9], [0.04, 1.4, 0.8], '#6b4a2b'))
    }
    return { prims: p, metal, glass, cols }
  }, [theme])

  useColliders(cols)

  // 플레이어 자리
  const seat = useRef<THREE.Group>(null)
  const seatLocal: V3 = [ROWS_X[2] + 0.42, FY + 0.36, PAIRS_Z[1] - 0.34]
  useInteractable({
    id: `${room.id}-seat`,
    p: [seatLocal[0], 1.0, seatLocal[2]],
    radius: 1.1,
    height: 1.4,
    label: () => (player.mode === 'free' ? '[E] 내 자리에 앉기' : null),
    action: () => {
      if (!seat.current) return
      sfx.click()
      attachTo(seat.current, 'sit', { exit: new THREE.Vector3(cx + seatLocal[0], FY, CZ - 1.27), yaw: 0 })
    },
  })
  useInteractable({
    id: `${room.id}-books`,
    p: [0, 1.0, ZN + 0.9],
    radius: 1.8,
    height: 1.9,
    label: '[E] 학습만화 책장 보기',
    action: () => {
      sfx.paper()
      useGame.getState().openModal({ type: 'bookshelf', theme })
    },
  })

  const doors = classDoorXs(room.minX, room.maxX)

  return (
    <>
      <Merged prims={prims} />
      <Merged prims={metal} mat="metal" />
      <Merged prims={glass} mat="glass" cast={false} />
      <group ref={seat} position={seatLocal} rotation-y={-Math.PI / 2} />

      {/* 칠판 */}
      <Sign id={`blackboard-${theme}`} p={[-XW + 0.035, FY + 1.6, 0]} r={[0, Math.PI / 2, 0]} w={5.5} h={1.3} ppm={230} paint={paintBlackboard(theme)} rough={0.95} />
      <Sign id="taegukgi" p={[-XW + 0.045, FY + 2.65, 0]} r={[0, Math.PI / 2, 0]} w={0.9} h={0.6} ppm={300} paint={paintTaegukgi} />
      <Sign id={`motto-${theme}`} p={[-XW + 0.02, FY + 2.65, -1.8]} r={[0, Math.PI / 2, 0]} w={1.7} h={0.42} ppm={260} paint={paintMotto(theme)} />
      <RoomClock p={[-XW + 0.03, FY + 2.65, 1.75]} />
      <Sign id={`timetable-${theme}`} p={[-XW + 0.02, FY + 1.6, -3.85]} r={[0, Math.PI / 2, 0]} w={0.95} h={0.8} ppm={300} paint={paintTimetable(theme)} />
      <Sign id="tv-screen" p={[-4.69, FY + 2.6, -4.3]} r={[0, Math.PI / 2, 0]} w={0.5} h={0.38} ppm={400} paint={paintTvScreen} emissive={0.6} />
      {theme === 'magic' ? (
        <Sign id="scroll-magic" p={[-XW + 0.04, FY + 1.55, 3.9]} r={[0, Math.PI / 2, 0]} w={0.62} h={1.5} ppm={220} paint={paintScroll} />
      ) : theme === 'survival' ? (
        <Sign id="survival-rules" p={[-XW + 0.07, FY + 1.6, 3.9]} r={[0, Math.PI / 2, 0]} w={0.72} h={1.3} ppm={220} paint={paintRules} />
      ) : (
        <Sign id="why-planets" p={[-XW + 0.02, FY + 1.6, 3.9]} r={[0, Math.PI / 2, 0]} w={0.8} h={1.1} ppm={220} paint={paintPlanetPoster} />
      )}
      {/* 게시판 */}
      <Sign id={`bulletin-${theme}`} p={[XW - 0.045, FY + 2.3, 0]} r={[0, -Math.PI / 2, 0]} w={7.4} h={1.1} ppm={200} paint={paintBulletin(theme)} />
      <Sign id="cleaning-label" p={[XW - 0.465, FY + 1.65, 4.45]} r={[0, -Math.PI / 2, 0]} w={0.46} h={0.11} ppm={400} paint={paintCleaning} />
      {/* 책장 책등 */}
      {[0, 1, 2, 3].map((i) => (
        <Sign key={i} id={`spines-${theme}-${i}`} p={[0, FY + 0.21 + i * 0.385, ZN + 0.3]} w={3.98} h={0.34} ppm={260} paint={paintSpines(theme, i)} />
      ))}
      {theme === 'magic' && <Sign id="hanja-row" p={[0, FY + 2.35, ZN + 0.02]} w={3.6} h={0.6} ppm={220} transparent paint={paintHanjaRow} />}
      {theme === 'why' && <Sign id="why-poster" p={[0, FY + 2.3, ZN + 0.02]} w={1.6} h={0.95} ppm={240} paint={paintWhyPoster} />}
      {theme === 'survival' && <Sign id="map-poster" p={[0, FY + 2.3, ZN + 0.02]} w={1.6} h={0.95} ppm={240} paint={paintMapPoster} />}

      {theme === 'magic' && <FloatingHanja />}
      {theme === 'why' && <PlanetMobile />}
      {theme === 'survival' && <Campfire p={[3.6, FY + 0.1, 2.2]} />}

      <ClassDoor room={room} side="front" localX={doors.front - cx} cx={cx} />
      <ClassDoor room={room} side="back" localX={doors.back - cx} cx={cx} />
      {/* 복도 쪽 학급 표지판 */}
      <ClassSignBoard room={room} x={doors.front - cx} />
    </>
  )
}

function ClassSignBoard({ room, x }: { room: RoomDef; x: number }) {
  const prims = useMemo(() => [box([x, FY + 2.75, ZC - 0.5], [0.06, 0.34, 0.95], '#8b6a45'), box([x, FY + 2.95, ZC - 0.2], [0.04, 0.12, 0.2], '#777')], [x])
  return (
    <>
      <Merged prims={prims} />
      {[1, -1].map((s) => (
        <Sign key={s} id={`classsign-${room.id}`} p={[x + s * 0.035, FY + 2.75, ZC - 0.5]} r={[0, (s * Math.PI) / 2, 0]} w={0.9} h={0.28} ppm={300} paint={paintClassSign(room)} />
      ))}
    </>
  )
}

function ClassDoor({ room, side, localX, cx }: { room: RoomDef; side: 'front' | 'back'; localX: number; cx: number }) {
  const id = `${room.id}-${side}`
  const open = useGame((s) => !!s.doorsOpen[id])
  const ref = useRef<THREE.Group>(null)
  const slide = side === 'front' ? 1.28 : -1.28
  const boxes = useMemo<LocalBox[]>(() => [{ min: [localX - DOOR_W / 2, 0, ZC - 0.16], max: [localX + DOOR_W / 2, DOOR_H, ZC + 0.16], camera: false }], [localX])
  const colRef = useColliders(boxes)
  useEffect(() => {
    colRef.current.forEach((c) => (c.enabled = !open))
  }, [open, colRef])
  useFrame((_, dt) => {
    if (!ref.current) return
    const target = open ? localX + slide : localX
    ref.current.position.x += (target - ref.current.position.x) * Math.min(1, dt * 6)
  })
  const prims = useMemo(
    () => [
      box([0, DOOR_H / 2, 0], [DOOR_W, DOOR_H - 0.02, 0.05], '#b98b57'),
      box([0, DOOR_H * 0.7, 0], [DOOR_W * 0.62, 0.75, 0.056], '#a4774a'),
      box([DOOR_W * 0.38, 1.05, 0.03], [0.05, 0.22, 0.03], '#6b6b6b'),
      box([DOOR_W * 0.38, 1.05, -0.03], [0.05, 0.22, 0.03], '#6b6b6b'),
    ],
    [],
  )
  const glassP = useMemo(() => [box([0, DOOR_H * 0.7, 0], [DOOR_W * 0.55, 0.66, 0.06], '#cfe7ee')], [])
  const T = room.theme ? THEME[room.theme] : null
  useInteractable({
    id: `door-${id}`,
    p: [localX, 1.2, ZC - 1.0],
    radius: 1.7,
    height: 1.4,
    priority: 0.3,
    label: () => (useGame.getState().doorsOpen[id] ? null : `[E] ${room.short} 입장하기`),
    action: () => {
      const g = useGame.getState()
      g.openDoor(id)
      sfx.door()
      const wx = cx + localX
      const inward = side === 'front' ? 0.5 : -0.5
      runScript(
        [
          { to: new THREE.Vector3(wx, FY, CZ + ZC - 0.6), dur: 0.35 },
          { to: new THREE.Vector3(wx, FY, CZ + ZC + 0.2), dur: 0.35 },
          { to: new THREE.Vector3(wx + inward, FY, CZ + ZC + 1.5), dur: 0.5 },
        ],
        () => {
          attend(room.id, room.title)
          const fav = g.profile.favorite
          if (fav && room.theme && (fav === room.theme || fav === 'all')) {
            setTimeout(() => g.toast(`${T?.book ?? ''} 덕후 인정! 우리 반 동창이 돌아왔다 🎉`, 'good', '🎒'), 900)
          }
        },
      )
    },
  })
  return (
    <group ref={ref} position={[localX, 0, ZC - 0.17]}>
      <Merged prims={prims} />
      <Merged prims={glassP} mat="glass" cast={false} />
    </group>
  )
}

function RoomClock({ p }: { p: V3 }) {
  const hourRef = useRef<THREE.Mesh>(null)
  const minRef = useRef<THREE.Mesh>(null)
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#222', roughness: 0.5 }), [])
  useFrame(() => {
    const d = new Date()
    const m = d.getMinutes() + d.getSeconds() / 60
    const hh = (d.getHours() % 12) + m / 60
    if (minRef.current) minRef.current.rotation.z = -(m / 60) * Math.PI * 2
    if (hourRef.current) hourRef.current.rotation.z = -(hh / 12) * Math.PI * 2
  })
  return (
    <group position={p} rotation-y={Math.PI / 2}>
      <mesh position={[0, 0, -0.01]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.31, 0.31, 0.04, 24]} />
        <meshStandardMaterial color="#3b3b3b" />
      </mesh>
      <group rotation-x={0}>
        <Sign id="clock-face-room" p={[0, 0, 0.02]} w={0.56} h={0.56} ppm={500} paint={paintClockFace} />
      </group>
      <group position={[0, 0, 0.01]}>
        <ClockHands hourRef={hourRef} minRef={minRef} mat={mat} scale={0.32} />
      </group>
    </group>
  )
}

function FloatingHanja() {
  const group = useRef<THREE.Group>(null)
  const sprites = useMemo(() => {
    return ['火', '水', '風', '光'].map((c, i) => {
      const tex = canvasTex(`hanja-glow-${c}`, 128, 128, (ctx, w, h) => {
        const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2)
        g.addColorStop(0, 'rgba(255,230,140,0.8)')
        g.addColorStop(1, 'rgba(255,200,80,0)')
        ctx.fillStyle = g
        ctx.fillRect(0, 0, w, h)
        txt(ctx, c, w / 2, h / 2 + 4, { size: 80, font: 'blackhan', color: ['#ff5b3a', '#3aa0ff', '#7ad957', '#fff2a8'][i], stroke: '#fff6d6', strokeW: 6 })
      })
      return new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })
    })
  }, [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    group.current?.children.forEach((c, i) => {
      c.position.y = FY + 2.6 + Math.sin(t * 1.2 + i * 1.7) * 0.15
      c.rotation.z = Math.sin(t + i) * 0.1
    })
  })
  return (
    <group ref={group}>
      {sprites.map((m, i) => (
        <sprite key={i} material={m} position={[-2.2 + i * 1.6, FY + 2.6, -1.5 + (i % 2) * 2.6]} scale={[0.55, 0.55, 1]} />
      ))}
    </group>
  )
}

function PlanetMobile() {
  const ref = useRef<THREE.Group>(null)
  const prims = useMemo(() => {
    const p: Prim[] = []
    p.push(sph([0, 0, 0], 0.5, '#ffcf3a', { w: 16, h: 12 }))
    const planets: [number, number, string, number][] = [
      [0.9, 0.18, '#d9a066', 0.4],
      [1.4, 0.26, '#3b8fd9', 1.9],
      [1.9, 0.2, '#e0603a', 3.3],
      [2.5, 0.36, '#e8c47a', 4.6],
    ]
    for (const [rad, s, c, a] of planets) {
      const x = Math.cos(a) * rad,
        z = Math.sin(a) * rad
      p.push(sph([x, -0.35, z], s, c, { w: 12, h: 8 }))
      p.push(cyl([x, 0.05, z], 0.01, 0.8, '#eeeeee', { seg: 3 }))
      if (c === '#e8c47a') p.push(custom(G.torus(0.08, 4, 20), [x, -0.35, z], [0.62, 0.62, 0.62], '#cdb27a', { r: [1.2, 0, 0.3] }))
    }
    p.push(cyl([0, 0.5, 0], 0.012, 0.6, '#eeeeee', { seg: 3 }))
    return p
  }, [])
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.25
  })
  return (
    <group ref={ref} position={[0.2, FY + 2.75, 0]}>
      <Merged prims={prims} mat="glossy" cast={false} />
    </group>
  )
}

function Campfire({ p }: { p: V3 }) {
  const ref = useRef<THREE.Group>(null)
  const mats = useMemo(() => [new THREE.MeshBasicMaterial({ color: '#ff7a1a' }), new THREE.MeshBasicMaterial({ color: '#ffd23f' })], [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    ref.current?.children.forEach((c, i) => {
      c.scale.y = 1 + Math.sin(t * 9 + i * 2) * 0.18
      c.rotation.y = t * (i ? -1.5 : 1.2)
    })
  })
  return (
    <group ref={ref} position={p}>
      <mesh material={mats[0]} position={[0, 0.22, 0]}>
        <coneGeometry args={[0.22, 0.5, 6]} />
      </mesh>
      <mesh material={mats[1]} position={[0, 0.18, 0]}>
        <coneGeometry args={[0.12, 0.32, 6]} />
      </mesh>
      <pointLight color="#ff9a3c" intensity={2.5} distance={4} decay={2} position={[0, 0.5, 0]} />
    </group>
  )
}

function paintScroll(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#f3e2b8'
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = '#b3261e'
  ctx.lineWidth = 6
  ctx.strokeRect(10, 10, w - 20, h - 20)
  const chars = ['한', '자', '마', '법', '수', '련', '장']
  chars.forEach((c, i) => txt(ctx, c, w / 2, h * 0.1 + i * h * 0.12, { size: w * 0.42, font: 'blackhan', color: '#2b1a10' }))
}
function paintRules(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#fff8e6'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#6a9c3a'
  ctx.fillRect(0, 0, w, h * 0.16)
  txt(ctx, '생존 키트', w / 2, h * 0.085, { size: h * 0.08, font: 'jua', color: '#fff' })
  ;['나침반', '손전등', '물통', '호루라기', '구급상자'].forEach((t, i) => txt(ctx, '☐ ' + t, w * 0.15, h * (0.28 + i * 0.14), { size: h * 0.07, font: 'pen', color: '#333', align: 'left' }))
}
function paintPlanetPoster(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#0f1d3a'
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 60; i++) {
    ctx.fillStyle = 'rgba(255,255,255,0.7)'
    ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2)
  }
  txt(ctx, '태양계 가족', w / 2, h * 0.1, { size: h * 0.08, font: 'jua', color: '#ffd43b' })
  const cols = ['#ffcf3a', '#d9a066', '#e8c27a', '#3b8fd9', '#e0603a', '#e8c47a']
  cols.forEach((c, i) => {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.arc(w * 0.25 + (i % 2) * w * 0.45, h * (0.3 + Math.floor(i / 2) * 0.25), w * (i === 0 ? 0.14 : 0.08), 0, Math.PI * 2)
    ctx.fill()
  })
}
