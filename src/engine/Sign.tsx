import { useMemo } from 'react'
import * as THREE from 'three'
import { canvasTex, type Painter } from './textures'
import { texMat } from './materials'
import type { V3 } from './place'
import { G } from './geo'

interface SignProps {
  /** 텍스처 캐시 키 (같은 키 = 같은 텍스처) */
  id: string
  p: V3
  r?: V3
  /** 월드 단위 크기 */
  w: number
  h: number
  /** 미터당 픽셀 */
  ppm?: number
  paint: Painter
  transparent?: boolean
  emissive?: number
  rough?: number
  doubleSide?: boolean
  cast?: boolean
  maxPx?: number
}

/** 캔버스로 그린 평면 간판/포스터/가격표 */
export function Sign({ id, p, r, w, h, ppm = 110, paint, transparent, emissive, rough, doubleSide, cast = false, maxPx = 2048 }: SignProps) {
  const tex = useMemo(() => {
    let pw = Math.round(w * ppm)
    let ph = Math.round(h * ppm)
    const k = Math.max(pw, ph) / maxPx
    if (k > 1) {
      pw = Math.round(pw / k)
      ph = Math.round(ph / k)
    }
    return canvasTex(id, Math.max(8, pw), Math.max(8, ph), paint)
  }, [id])
  const mat = useMemo(
    () =>
      texMat(tex, {
        transparent,
        alphaTest: transparent ? 0.02 : 0,
        emissive,
        rough,
        side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
      }),
    [tex, transparent, emissive, rough, doubleSide],
  )
  return <mesh geometry={G.plane()} material={mat} position={p} rotation={r ?? [0, 0, 0]} scale={[w, h, 1]} castShadow={cast} receiveShadow />
}
