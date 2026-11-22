import { useEffect, useRef } from 'react'
import { cam, player } from '../game/playerState'
import { npcPositions } from '../npc/NPCs'
import { FIELD, PLAYGROUND, ROAD, SCHOOL, SIDEWALK_N, SIDEWALK_S, SNACK, STATIONERY, TRAMPOLINE, YARD } from '../game/layout'

const X0 = -66,
  X1 = 66,
  Z0 = -90,
  Z1 = 46

/** 정북 고정 미니맵 */
export function Minimap() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const cv = ref.current!
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const S = 192
    cv.width = S * dpr
    cv.height = S * dpr
    const ctx = cv.getContext('2d')!
    // 정적 배경
    const bg = document.createElement('canvas')
    bg.width = cv.width
    bg.height = cv.height
    const b = bg.getContext('2d')!
    const sx = (S * dpr) / (X1 - X0)
    const sz = (S * dpr) / (Z1 - Z0)
    const k = Math.min(sx, sz)
    const ox = (S * dpr - (X1 - X0) * k) / 2
    const oz = (S * dpr - (Z1 - Z0) * k) / 2
    const mx = (x: number) => ox + (x - X0) * k
    const mz = (z: number) => oz + (z - Z0) * k
    const rect = (x0: number, z0: number, x1: number, z1: number, c: string, r = 0) => {
      b.fillStyle = c
      b.beginPath()
      b.roundRect(mx(x0), mz(z0), (x1 - x0) * k, (z1 - z0) * k, r * dpr)
      b.fill()
    }
    b.fillStyle = '#a3cd6f'
    b.fillRect(0, 0, bg.width, bg.height)
    rect(YARD.minX, SCHOOL.frontZ, YARD.maxX, YARD.maxZ, '#ecd4a2')
    rect(FIELD.minX, FIELD.minZ, FIELD.maxX, FIELD.maxZ, '#e5c891')
    b.strokeStyle = 'rgba(255,255,255,0.7)'
    b.lineWidth = 1 * dpr
    b.strokeRect(mx(FIELD.minX), mz(FIELD.minZ), (FIELD.maxX - FIELD.minX) * k, (FIELD.maxZ - FIELD.minZ) * k)
    rect(PLAYGROUND.minX, PLAYGROUND.minZ, PLAYGROUND.maxX, PLAYGROUND.maxZ, '#f6e3b6', 3)
    rect(SCHOOL.minX, SCHOOL.backZ, SCHOOL.maxX, SCHOOL.frontZ, '#f3e1bd', 2)
    b.strokeStyle = '#c9a874'
    b.strokeRect(mx(SCHOOL.minX), mz(SCHOOL.backZ), (SCHOOL.maxX - SCHOOL.minX) * k, (SCHOOL.frontZ - SCHOOL.backZ) * k)
    rect(-200, SIDEWALK_N.minZ, 200, SIDEWALK_N.maxZ, '#c9b8a6')
    rect(-200, ROAD.minZ, 200, ROAD.maxZ, '#6d6f74')
    rect(-200, SIDEWALK_S.minZ, 200, SIDEWALK_S.maxZ, '#c9b8a6')
    b.fillStyle = '#ffffff'
    for (let z = ROAD.minZ + 1; z < ROAD.maxZ; z += 2) b.fillRect(mx(-3), mz(z), 6 * k, 1 * k)
    rect(STATIONERY.cx - STATIONERY.w / 2, 20, STATIONERY.cx + STATIONERY.w / 2, 30, '#ff8a7a', 2)
    rect(SNACK.cx - SNACK.w / 2, 20, SNACK.cx + SNACK.w / 2, 29, '#ffb35c', 2)
    rect(TRAMPOLINE.cx - TRAMPOLINE.w / 2, 20, TRAMPOLINE.cx + TRAMPOLINE.w / 2, 42, '#7cc4f5', 2)
    rect(-60, 20, -46.5, 30, '#d9c9b0', 2)
    rect(24.5, 20, 39.5, 30, '#d9c9b0', 2)
    rect(43, 20, 57, 30, '#d9c9b0', 2)
    const label = (t: string, x: number, z: number, c = '#2b2118') => {
      b.font = `${11 * dpr}px Jua, sans-serif`
      b.textAlign = 'center'
      b.textBaseline = 'middle'
      b.lineWidth = 3 * dpr
      b.strokeStyle = 'rgba(255,255,255,0.85)'
      b.strokeText(t, mx(x), mz(z))
      b.fillStyle = c
      b.fillText(t, mx(x), mz(z))
    }
    label('밀리초등학교', 0, -70)
    label('운동장', -11, -34)
    label('놀이터', 47, -34)
    label('문방구', STATIONERY.cx, 25.5, '#b3261e')
    label('분식집', SNACK.cx, 25, '#a85300')
    label('방방장', TRAMPOLINE.cx, 31, '#1864ab')

    let raf = 0
    const draw = () => {
      ctx.drawImage(bg, 0, 0)
      // NPC
      ctx.fillStyle = 'rgba(80,90,110,0.85)'
      npcPositions.forEach((p) => {
        ctx.beginPath()
        ctx.arc(mx(p.x), mz(p.z), 2.2 * dpr, 0, Math.PI * 2)
        ctx.fill()
      })
      const px = mx(player.pos.x),
        pz = mz(player.pos.z)
      // 시야 부채꼴
      const viewAng = Math.atan2(-Math.cos(cam.yaw), -Math.sin(cam.yaw))
      ctx.fillStyle = 'rgba(255,212,59,0.35)'
      ctx.beginPath()
      ctx.moveTo(px, pz)
      ctx.arc(px, pz, 26 * dpr, viewAng - 0.5, viewAng + 0.5)
      ctx.closePath()
      ctx.fill()
      // 플레이어 화살표
      ctx.save()
      ctx.translate(px, pz)
      ctx.rotate(Math.PI - player.yaw)
      ctx.beginPath()
      ctx.moveTo(0, -7 * dpr)
      ctx.lineTo(5 * dpr, 5 * dpr)
      ctx.lineTo(0, 2.5 * dpr)
      ctx.lineTo(-5 * dpr, 5 * dpr)
      ctx.closePath()
      ctx.fillStyle = '#e8453c'
      ctx.strokeStyle = '#fff'
      ctx.lineWidth = 2 * dpr
      ctx.stroke()
      ctx.fill()
      ctx.restore()
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [])
  return (
    <div className="minimap">
      <canvas ref={ref} />
      <span className="map-label">N ▲ 지도</span>
    </div>
  )
}
