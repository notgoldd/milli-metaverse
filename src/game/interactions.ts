import { useEffect, useRef } from 'react'
import { Vector3 } from 'three'
import { toWorld, useXF, type V3 } from '../engine/place'

/**
 * 상호작용 가능한 오브젝트 레지스트리.
 * 플레이어가 반경 안에 들어오면 "[E] ..." 안내가 뜨고 E 키로 실행된다.
 */
export interface Interactable {
  id: string
  getPos: (out: Vector3) => Vector3
  radius: number
  /** 말풍선 높이 */
  height: number
  label: () => string | null
  action: () => void
  priority: number
}

const registry = new Map<string, Interactable>()

export function registerInteractable(i: Interactable) {
  registry.set(i.id, i)
  return () => {
    if (registry.get(i.id) === i) registry.delete(i.id)
  }
}

export function getInteractable(id: string) {
  return registry.get(id)
}

const _p = new Vector3()
/** 가장 가까운(정면 가중치) 상호작용 대상 */
export function findNearest(pos: Vector3, yaw: number): Interactable | null {
  let best: Interactable | null = null
  let bestScore = Infinity
  const fx = Math.sin(yaw)
  const fz = Math.cos(yaw)
  registry.forEach((it) => {
    it.getPos(_p)
    const dx = _p.x - pos.x
    const dz = _p.z - pos.z
    const dy = _p.y - pos.y
    if (dy > 3.2 || dy < -2.5) return
    const d = Math.sqrt(dx * dx + dz * dz)
    if (d > it.radius) return
    const facing = d > 0.01 ? (dx * fx + dz * fz) / d : 1
    const score = d * (1.35 - facing * 0.35) - it.priority
    if (score < bestScore) {
      if (!it.label()) return
      bestScore = score
      best = it
    }
  })
  return best
}

export interface UseInteractableDef {
  id: string
  /** Place 기준 로컬 위치 */
  p?: V3
  /** 움직이는 대상(NPC 등)은 직접 위치 제공 */
  getPos?: (out: Vector3) => Vector3
  radius?: number
  height?: number
  label: string | (() => string | null)
  action: () => void
  priority?: number
  enabled?: boolean
}

export function useInteractable(def: UseInteractableDef) {
  const xf = useXF()
  const ref = useRef(def)
  ref.current = def
  const world = def.p ? toWorld(xf, def.p) : null
  const wx = world?.[0] ?? 0
  const wy = world?.[1] ?? 0
  const wz = world?.[2] ?? 0
  useEffect(() => {
    if (def.enabled === false) return
    return registerInteractable({
      id: def.id,
      getPos: (out) => (ref.current.getPos ? ref.current.getPos(out) : out.set(wx, wy, wz)),
      radius: def.radius ?? 1.8,
      height: def.height ?? 1.6,
      label: () => {
        const l = ref.current.label
        return typeof l === 'function' ? l() : l
      },
      action: () => ref.current.action(),
      priority: def.priority ?? 0,
    })
  }, [def.id, wx, wy, wz, def.radius, def.height, def.enabled, def.priority])
}
