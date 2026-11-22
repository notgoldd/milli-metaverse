import { useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { player } from '../game/playerState'
import { useGame } from '../game/store'

/** 플레이어가 해당 실내에 들어가면 지붕/윗층을 숨겨 내부가 보이도록 */
export function HideWhenInside({ id, children }: { id: string; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(() => {
    if (!ref.current) return
    const inside = useGame.getState().phase === 'playing' && player.interior === id
    ref.current.visible = !inside
  })
  return <group ref={ref}>{children}</group>
}
