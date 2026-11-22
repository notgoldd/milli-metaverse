import { Vector3 } from 'three'

/**
 * 아주 가벼운 커스텀 물리.
 * - 월드의 모든 충돌체는 축 정렬 박스(AABB)
 * - 캐릭터는 XZ 평면의 원 + 높이(캡슐 근사)
 * - 박스의 윗면은 자동으로 "밟을 수 있는 바닥"이 된다 (계단/연석/정글짐/트램펄린)
 */
export interface Collider {
  minX: number
  maxX: number
  minY: number
  maxY: number
  minZ: number
  maxZ: number
  /** 캐릭터 이동을 막는지 */
  solid: boolean
  /** 카메라 시선을 막는지 (카메라가 벽 안으로 파고들지 않도록) */
  camera: boolean
  /** >0 이면 트램펄린: 착지 시 이 속도로 튕겨 오름 */
  bouncy: number
  enabled: boolean
  /** 플레이어가 이 실내(interior)에 있을 때는 카메라 충돌을 무시 (숨김 처리되는 지붕/윗층) */
  hideWith?: string
  tag?: string
}

const colliders: Collider[] = []
let version = 0

export function addCollider(c: Collider) {
  colliders.push(c)
  version++
  return c
}
export function removeCollider(c: Collider) {
  const i = colliders.indexOf(c)
  if (i >= 0) colliders.splice(i, 1)
  version++
}
export function allColliders() {
  return colliders
}
export function collidersVersion() {
  return version
}

export const PLAYER_RADIUS = 0.3
export const PLAYER_HEIGHT = 1.4
export const STEP_HEIGHT = 0.43

/** 원(캐릭터)을 박스들 밖으로 밀어낸다 */
export function resolveHorizontal(pos: Vector3, radius = PLAYER_RADIUS, height = PLAYER_HEIGHT, step = STEP_HEIGHT) {
  for (let iter = 0; iter < 4; iter++) {
    let moved = false
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i]
      if (!c.enabled || !c.solid) continue
      if (c.maxY <= pos.y + step) continue // 넘어갈 수 있는 턱
      if (c.minY >= pos.y + height) continue // 머리 위
      if (pos.x + radius < c.minX || pos.x - radius > c.maxX || pos.z + radius < c.minZ || pos.z - radius > c.maxZ) continue
      const cx = pos.x < c.minX ? c.minX : pos.x > c.maxX ? c.maxX : pos.x
      const cz = pos.z < c.minZ ? c.minZ : pos.z > c.maxZ ? c.maxZ : pos.z
      const dx = pos.x - cx
      const dz = pos.z - cz
      const d2 = dx * dx + dz * dz
      if (d2 >= radius * radius) continue
      if (d2 > 1e-10) {
        const d = Math.sqrt(d2)
        const push = radius - d + 1e-4
        pos.x += (dx / d) * push
        pos.z += (dz / d) * push
      } else {
        const pl = pos.x - c.minX
        const pr = c.maxX - pos.x
        const pb = pos.z - c.minZ
        const pf = c.maxZ - pos.z
        const m = Math.min(pl, pr, pb, pf)
        if (m === pl) pos.x = c.minX - radius
        else if (m === pr) pos.x = c.maxX + radius
        else if (m === pb) pos.z = c.minZ - radius
        else pos.z = c.maxZ + radius
      }
      moved = true
    }
    if (!moved) break
  }
}

export interface GroundHit {
  y: number
  c: Collider | null
}
const _hit: GroundHit = { y: 0, c: null }

/** (x,z) 아래에서 maxTop 이하인 가장 높은 바닥 높이 */
export function groundAt(x: number, z: number, radius: number, maxTop: number): GroundHit {
  let best = 0
  let bc: Collider | null = null
  const r = radius * 0.7
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i]
    if (!c.enabled || !c.solid) continue
    if (c.maxY > maxTop) continue
    if (x + r < c.minX || x - r > c.maxX || z + r < c.minZ || z - r > c.maxZ) continue
    if (c.maxY > best || (c.maxY === best && bc && bc.bouncy > 0 && c.bouncy === 0)) {
      best = c.maxY
      bc = c
    }
  }
  _hit.y = best
  _hit.c = bc
  return _hit
}

/** 머리 위 천장: headFrom~headTo 사이에 아랫면이 있는 박스 */
export function ceilingAt(x: number, z: number, radius: number, headFrom: number, headTo: number): number | null {
  let best: number | null = null
  const r = radius * 0.7
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i]
    if (!c.enabled || !c.solid) continue
    if (c.minY < headFrom - 0.01 || c.minY > headTo) continue
    if (x + r < c.minX || x - r > c.maxX || z + r < c.minZ || z - r > c.maxZ) continue
    if (best === null || c.minY < best) best = c.minY
  }
  return best
}

/** 카메라 레이캐스트 (slab method). 충돌 거리 또는 maxDist */
export function raycastCamera(o: Vector3, d: Vector3, maxDist: number, interior: string | null): number {
  let tMin = maxDist
  const ix = 1 / (d.x || 1e-9)
  const iy = 1 / (d.y || 1e-9)
  const iz = 1 / (d.z || 1e-9)
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i]
    if (!c.enabled || !c.camera) continue
    if (c.hideWith && c.hideWith === interior) continue
    let t1 = (c.minX - o.x) * ix
    let t2 = (c.maxX - o.x) * ix
    let tn = Math.min(t1, t2)
    let tf = Math.max(t1, t2)
    t1 = (c.minY - o.y) * iy
    t2 = (c.maxY - o.y) * iy
    tn = Math.max(tn, Math.min(t1, t2))
    tf = Math.min(tf, Math.max(t1, t2))
    t1 = (c.minZ - o.z) * iz
    t2 = (c.maxZ - o.z) * iz
    tn = Math.max(tn, Math.min(t1, t2))
    tf = Math.min(tf, Math.max(t1, t2))
    if (tf < 0 || tn > tf) continue
    if (tn < 0) continue // 시작점이 박스 안 → 무시
    if (tn < tMin) tMin = tn
  }
  return tMin
}
