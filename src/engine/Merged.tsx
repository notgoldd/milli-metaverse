import { forwardRef, useEffect, useMemo } from 'react'
import type * as THREE from 'three'
import { mergePrims, primLocalBox, type Prim } from './geo'
import { MATS, type MatKey } from './materials'
import { useColliders } from './place'

interface MergedProps {
  prims: Prim[]
  mat?: MatKey | THREE.Material
  cast?: boolean
  receive?: boolean
  visible?: boolean
  renderOrder?: number
}

/** Prim 배열 → 단일 메쉬 + (col 지정된 Prim은) 충돌체 자동 등록 */
export const Merged = forwardRef<THREE.Mesh, MergedProps>(function Merged(
  { prims, mat = 'std', cast = true, receive = true, visible = true, renderOrder },
  ref,
) {
  const geo = useMemo(() => mergePrims(prims), [prims])
  useEffect(() => () => geo.dispose(), [geo])
  const boxes = useMemo(() => prims.filter((p) => p.col).map(primLocalBox), [prims])
  useColliders(boxes)
  return (
    <mesh
      ref={ref}
      geometry={geo}
      material={typeof mat === 'string' ? MATS[mat] : mat}
      castShadow={cast}
      receiveShadow={receive}
      visible={visible}
      renderOrder={renderOrder}
    />
  )
})
