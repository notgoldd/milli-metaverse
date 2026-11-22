import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { addCollider, removeCollider, type Collider } from './physics'

export type V3 = [number, number, number]

/** 월드 변환(이동 + Y축 회전)을 React 트리로 전달 → 로컬 좌표로 모델링해도 충돌체/상호작용 위치를 월드로 계산 */
export interface XF {
  x: number
  y: number
  z: number
  r: number
}
const XFContext = createContext<XF>({ x: 0, y: 0, z: 0, r: 0 })

export function useXF() {
  return useContext(XFContext)
}

export function composeXF(parent: XF, p: V3, r: number): XF {
  const c = Math.cos(parent.r)
  const s = Math.sin(parent.r)
  return {
    x: parent.x + c * p[0] + s * p[2],
    y: parent.y + p[1],
    z: parent.z - s * p[0] + c * p[2],
    r: parent.r + r,
  }
}

export function toWorld(xf: XF, p: V3): V3 {
  const c = Math.cos(xf.r)
  const s = Math.sin(xf.r)
  return [xf.x + c * p[0] + s * p[2], xf.y + p[1], xf.z - s * p[0] + c * p[2]]
}

export function Place({ p = [0, 0, 0], r = 0, children }: { p?: V3; r?: number; children?: ReactNode }) {
  const parent = useXF()
  const xf = useMemo(() => composeXF(parent, p, r), [parent, p[0], p[1], p[2], r])
  return (
    <XFContext.Provider value={xf}>
      <group position={p} rotation-y={r}>
        {children}
      </group>
    </XFContext.Provider>
  )
}

/** 로컬 AABB (Place 기준) */
export interface LocalBox {
  min: V3
  max: V3
  solid?: boolean
  camera?: boolean
  bouncy?: number
  hideWith?: string
  tag?: string
  enabled?: boolean
}

export function boxFromCenter(p: V3, s: V3, opts: Omit<LocalBox, 'min' | 'max'> = {}): LocalBox {
  return {
    min: [p[0] - s[0] / 2, p[1] - s[1] / 2, p[2] - s[2] / 2],
    max: [p[0] + s[0] / 2, p[1] + s[1] / 2, p[2] + s[2] / 2],
    ...opts,
  }
}

export function localBoxToCollider(xf: XF, b: LocalBox): Collider {
  const c = Math.cos(xf.r)
  const s = Math.sin(xf.r)
  let minX = Infinity,
    maxX = -Infinity,
    minZ = Infinity,
    maxZ = -Infinity
  const xs = [b.min[0], b.max[0]]
  const zs = [b.min[2], b.max[2]]
  for (const x of xs)
    for (const z of zs) {
      const wx = xf.x + c * x + s * z
      const wz = xf.z - s * x + c * z
      if (wx < minX) minX = wx
      if (wx > maxX) maxX = wx
      if (wz < minZ) minZ = wz
      if (wz > maxZ) maxZ = wz
    }
  const h = b.max[1] - b.min[1]
  const thin = Math.min(b.max[0] - b.min[0], b.max[2] - b.min[2])
  return {
    minX,
    maxX,
    minZ,
    maxZ,
    minY: xf.y + b.min[1],
    maxY: xf.y + b.max[1],
    solid: b.solid ?? true,
    camera: b.camera ?? (h >= 2.4 && thin >= 0.15),
    bouncy: b.bouncy ?? 0,
    enabled: b.enabled ?? true,
    hideWith: b.hideWith,
    tag: b.tag,
  }
}

/** 로컬 박스 목록을 월드 충돌체로 등록 (언마운트 시 해제) */
export function useColliders(boxes: LocalBox[] | null | undefined) {
  const xf = useXF()
  const ref = useRef<Collider[]>([])
  const key = useMemo(() => JSON.stringify(boxes ?? []), [boxes])
  useEffect(() => {
    if (!boxes || boxes.length === 0) {
      ref.current = []
      return
    }
    const list = boxes.map((b) => addCollider(localBoxToCollider(xf, b)))
    ref.current = list
    return () => {
      list.forEach(removeCollider)
      ref.current = []
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, xf])
  return ref
}

/** 보이지 않는 충돌 박스 */
export function Col(props: { p: V3; s: V3 } & Omit<LocalBox, 'min' | 'max'>) {
  const { p, s, ...rest } = props
  const boxes = useMemo(() => [boxFromCenter(p, s, rest)], [JSON.stringify(props)])
  useColliders(boxes)
  return null
}
