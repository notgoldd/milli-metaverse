/**
 * 월드 배치도 (단위: m, +x=동쪽, -z=북쪽)
 *
 *  z=-86 ┌──────────── 학교 뒤뜰 ────────────┐
 *        │        [ 밀리초등학교 본관 ]        │  z -77 ~ -63
 *        │  수돗가   조회대·국기   화단  놀이터 │
 *        │            운 동 장               │
 *  z=-6  └────────── 교문(x=0) ───────────────┘
 *        ── 인도 ──  ── 도로(횡단보도 x=0) ──  ── 인도 ──   z -6 ~ 20
 *        [슈퍼] [방방장] [문방구] [분식집] [서점] [미용실]   z 20 ~
 */
export const SCHOOL = {
  minX: -32,
  maxX: 32,
  frontZ: -63,
  backZ: -77,
  floorH: 3.6,
  floors: 4,
  floorY: 0.12,
  corridorWallZ: -73.5,
}

export const YARD = { minX: -60, maxX: 60, minZ: -86, maxZ: -6 }
export const GATE = { x: 0, halfW: 5 }
export const ROAD = { minZ: 0, maxZ: 12 }
export const SIDEWALK_N = { minZ: -6, maxZ: 0 }
export const SIDEWALK_S = { minZ: 12, maxZ: 20 }
export const CROSSWALK = { minX: -3, maxX: 3 }
export const SHOP_FRONT_Z = 20
export const FIELD = { minX: -50, maxX: 28, minZ: -52, maxZ: -16 }
export const PLAYGROUND = { cx: 47, cz: -34, minX: 36, maxX: 58, minZ: -56, maxZ: -12 }

export const STATIONERY = { cx: -6, w: 16, d: 10 } // 문방구 x -14 ~ 2
export const SNACK = { cx: 12, w: 12, d: 9 } // 분식집 x 6 ~ 18
export const TRAMPOLINE = { cx: -32, w: 28, d: 22 } // 방방장 x -46 ~ -18

export const WORLD_BOUNDS = { minX: -64, maxX: 64, minZ: -88, maxZ: 46 }

export const SPAWN = { x: 0.5, z: 10.8, yaw: Math.PI }

/** 교실 구성 */
export type ClassTheme = 'magic' | 'why' | 'survival'
export interface RoomDef {
  id: string
  minX: number
  maxX: number
  theme?: ClassTheme
  title: string
  short: string
}
export const ROOMS: RoomDef[] = [
  { id: 'class1', minX: -28, maxX: -17, theme: 'magic', title: '1반 · 마법천자문반', short: '마법천자문반' },
  { id: 'class2', minX: -17, maxX: -6, theme: 'why', title: '2반 · Why?반', short: 'Why?반' },
  { id: 'lobby', minX: -6, maxX: 6, title: '중앙현관', short: '중앙현관' },
  { id: 'class3', minX: 6, maxX: 17, theme: 'survival', title: '3반 · 살아남기반', short: '살아남기반' },
  { id: 'capsule', minX: 17, maxX: 28, title: '타임캡슐 보관실', short: '타임캡슐 보관실' },
]

/** 위치 이름(좌측 상단 표시) + 실내 판정 */
export interface Zone {
  name: string
  minX: number
  maxX: number
  minZ: number
  maxZ: number
  interior?: string
}
const IN_Z0 = SCHOOL.backZ + 0.4
const IN_Z1 = SCHOOL.frontZ - 0.25
export const ZONES: Zone[] = [
  ...ROOMS.map((r) => ({ name: r.title, minX: r.minX, maxX: r.maxX, minZ: SCHOOL.corridorWallZ, maxZ: IN_Z1, interior: 'school' })),
  { name: '1층 복도', minX: SCHOOL.minX + 0.4, maxX: SCHOOL.maxX - 0.4, minZ: IN_Z0, maxZ: SCHOOL.corridorWallZ, interior: 'school' },
  { name: '밀리초등학교 본관', minX: SCHOOL.minX, maxX: SCHOOL.maxX, minZ: IN_Z0, maxZ: IN_Z1, interior: 'school' },
  { name: '밀리문방구', minX: -13.8, maxX: 1.8, minZ: 20.2, maxZ: 29.8, interior: 'stationery' },
  { name: '밀리문방구 앞', minX: -14, maxX: 2, minZ: 15.5, maxZ: 20.2 },
  { name: '엄마손분식', minX: 6, maxX: 18, minZ: 15.5, maxZ: 29 },
  { name: '신나는 방방장', minX: -46, maxX: -18, minZ: 19.5, maxZ: 42 },
  { name: '놀이터', minX: PLAYGROUND.minX, maxX: PLAYGROUND.maxX, minZ: PLAYGROUND.minZ, maxZ: PLAYGROUND.maxZ },
  { name: '학교 앞 횡단보도', minX: -4, maxX: 4, minZ: -0.5, maxZ: 12.5 },
  { name: '밀리초등학교 정문', minX: -7, maxX: 7, minZ: -12, maxZ: -0.5 },
  { name: '조회대 앞', minX: -22, maxX: -2, minZ: -63, maxZ: -54 },
  { name: '운동장', minX: YARD.minX, maxX: YARD.maxX, minZ: SCHOOL.frontZ, maxZ: YARD.maxZ },
  { name: '학교 뒤뜰', minX: YARD.minX, maxX: YARD.maxX, minZ: YARD.minZ, maxZ: SCHOOL.frontZ },
  { name: '학교 앞 거리', minX: -70, maxX: 70, minZ: -6, maxZ: 46 },
]

export function zoneAt(x: number, z: number): Zone | null {
  for (const zn of ZONES) if (x >= zn.minX && x <= zn.maxX && z >= zn.minZ && z <= zn.maxZ) return zn
  return null
}
