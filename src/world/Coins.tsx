import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { canvasTex, txt } from '../engine/textures'
import { player } from '../game/playerState'
import { useGame } from '../game/store'
import { sfx } from '../game/sfx'

/** 곳곳에 떨어진 100원 동전 (주우면 용돈 +100원, 90초 뒤 다시 생김) */
const SPOTS: [number, number, number][] = [
  [-30, 0.75, -75.0],
  [44, 0.5, -31],
  [47, 4.2, -46],
  [-48, 0.5, -45],
  [26, 0.5, -16],
  [-57.5, 1.7, -30],
  [-24, 0.6, 30],
  [-0.5, 0.6, -75.2],
  [-12, 1.8, -58.2],
  [60.5, 0.6, -2],
  [-36, 0.6, 15],
  [-62, 0.6, 16],
]

export function Coins() {
  const refs = useRef<(THREE.Group | null)[]>([])
  const gone = useRef<number[]>(SPOTS.map(() => 0))
  const { geo, mats } = useMemo(() => {
    const geo = new THREE.CylinderGeometry(0.24, 0.24, 0.05, 24)
    const face = canvasTex('coin-face', 128, 128, (ctx, w, h) => {
      const g = ctx.createRadialGradient(w * 0.4, h * 0.35, 4, w / 2, h / 2, w / 2)
      g.addColorStop(0, '#ffffff')
      g.addColorStop(1, '#b9c0c4')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#8f979c'
      ctx.lineWidth = 6
      ctx.beginPath()
      ctx.arc(w / 2, h / 2, w / 2 - 8, 0, Math.PI * 2)
      ctx.stroke()
      txt(ctx, '100', w / 2, h / 2 + 3, { size: 46, font: 'jua', color: '#6b7378' })
    })
    const side = new THREE.MeshStandardMaterial({ color: '#c9d0d4', metalness: 0.8, roughness: 0.3 })
    const top = new THREE.MeshStandardMaterial({ map: face, metalness: 0.5, roughness: 0.35, emissive: '#555555', emissiveMap: face })
    return { geo, mats: [side, top, top] }
  }, [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const now = performance.now()
    const playing = useGame.getState().phase === 'playing'
    SPOTS.forEach((s, i) => {
      const g = refs.current[i]
      if (!g) return
      const hidden = gone.current[i] > now
      g.visible = !hidden
      if (hidden) return
      g.position.y = s[1] + Math.sin(t * 2.4 + i) * 0.12
      g.rotation.y = t * 2.2 + i
      if (!playing) return
      const dx = player.pos.x - s[0]
      const dz = player.pos.z - s[2]
      const dy = player.pos.y + 0.6 - s[1]
      if (dx * dx + dz * dz < 0.8 && Math.abs(dy) < 1.4) {
        gone.current[i] = now + 90000
        useGame.getState().earn(100)
        sfx.coin()
        if (useGame.getState().markVisited('coin-tip')) useGame.getState().toast('100원 주웠다! 동전은 곳곳에 숨어 있어요.', 'good', '🪙')
      }
    })
  })
  return (
    <group>
      {SPOTS.map((s, i) => (
        <group key={i} ref={(el) => (refs.current[i] = el)} position={s}>
          <mesh geometry={geo} material={mats} rotation-x={Math.PI / 2} castShadow />
        </group>
      ))}
    </group>
  )
}
