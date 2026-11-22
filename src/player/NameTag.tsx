import { useMemo } from 'react'
import * as THREE from 'three'
import { canvasTex, roundRect, txt } from '../engine/textures'

/** 머리 위 이름표 (스프라이트). NPC 는 회색 'NPC' 배지로 실제 접속자와 구분 */
export function NameTag({ name, npc, y, scale = 1 }: { name: string; npc?: boolean; y: number; scale?: number }) {
  const key = `tag-${npc ? 'npc' : 'me'}-${name}`
  const mat = useMemo(() => {
    const tex = canvasTex(
      key,
      512,
      128,
      (ctx, w, h) => {
        const label = name
        ctx.font = '700 56px "Jua", sans-serif'
        const tw = Math.min(w - 40, ctx.measureText(label).width + (npc ? 150 : 70))
        const x0 = (w - tw) / 2
        roundRect(ctx, x0, 18, tw, h - 36, 40)
        ctx.fillStyle = npc ? 'rgba(40,44,52,0.72)' : 'rgba(255,212,59,0.96)'
        ctx.fill()
        if (npc) {
          roundRect(ctx, x0 + 14, 30, 96, h - 60, 26)
          ctx.fillStyle = '#9aa3b2'
          ctx.fill()
          txt(ctx, 'NPC', x0 + 62, h / 2 + 2, { size: 34, font: 'jua', color: '#20242c' })
          txt(ctx, label, x0 + 122 + (tw - 136) / 2, h / 2 + 2, { size: 52, font: 'jua', color: '#ffffff', maxW: tw - 140 })
        } else {
          txt(ctx, label, w / 2, h / 2 + 2, { size: 54, font: 'jua', color: '#2b2118', maxW: tw - 40 })
        }
      },
      { noMips: true },
    )
    return new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, sizeAttenuation: true })
  }, [key])
  return <sprite material={mat} position-y={y} scale={[1.6 * scale, 0.4 * scale, 1]} renderOrder={5} />
}
