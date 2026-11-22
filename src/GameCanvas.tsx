import { Suspense, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Html, PerformanceMonitor } from '@react-three/drei'
import * as THREE from 'three'
import { Atmosphere } from './world/env/Atmosphere'
import { World } from './world/World'
import { Player, interactState } from './player/Player'
import { CameraRig } from './player/CameraRig'
import { NPCs } from './npc/NPCs'
import { useGame } from './game/store'
import { player } from './game/playerState'

export function GameCanvas() {
  const [dpr, setDpr] = useState(Math.min(window.devicePixelRatio || 1, 1.6))
  return (
    <Canvas
      className="game-canvas"
      shadows={{ type: THREE.PCFShadowMap }}
      dpr={dpr}
      flat
      camera={{ fov: 48, near: 0.15, far: 900, position: [30, 26, 30] }}
      gl={{ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false }}
      onCreated={(state) => {
        state.gl.setClearColor('#f3e5c8')
        if (import.meta.env.DEV) {
          const dbg = (window as unknown as { __milli?: Record<string, unknown> }).__milli
          if (dbg) {
            dbg.r3f = state
            // 창이 가려져 rAF 가 느려질 때 테스트용으로 프레임을 직접 돌림
            dbg.pump = (ms: number) =>
              new Promise<void>((res) => {
                const end = performance.now() + ms
                const tick = () => {
                  state.advance(performance.now())
                  if (performance.now() < end) setTimeout(tick, 16)
                  else res()
                }
                tick()
              })
          }
        }
      }}
    >
      <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(Math.min(window.devicePixelRatio || 1, 1.6))} />
      <Suspense fallback={null}>
        <Atmosphere />
        <World />
        <NPCs />
        <Player />
        <CameraRig />
        <InteractionPrompt />
        <ReadySignal />
      </Suspense>
    </Canvas>
  )
}

/** 첫 프레임 렌더 후 로딩 화면 해제 */
function ReadySignal() {
  const done = useRef(false)
  useFrame(() => {
    if (done.current) return
    done.current = true
    requestAnimationFrame(() => window.dispatchEvent(new Event('world-ready')))
  })
  return null
}

/** 상호작용 대상 위에 뜨는 [E] 말풍선 */
function InteractionPrompt() {
  const prompt = useGame((s) => (s.phase === 'playing' ? s.prompt : null))
  const ref = useRef<THREE.Group>(null)
  const tmp = useRef(new THREE.Vector3())
  useFrame(() => {
    const g = ref.current
    if (!g) return
    const it = interactState.current
    if (interactState.detachPrompt) {
      g.position.set(player.pos.x, player.pos.y + 2.2, player.pos.z)
    } else if (it) {
      it.getPos(tmp.current)
      g.position.set(tmp.current.x, tmp.current.y + it.height * 0.75, tmp.current.z)
    }
  })
  return (
    <group ref={ref}>
      {prompt && (
        <Html center zIndexRange={[30, 20]} style={{ pointerEvents: 'none' }}>
          <div className="prompt-bubble" key={prompt.id + prompt.label}>
            {renderLabel(prompt.label)}
          </div>
        </Html>
      )}
    </group>
  )
}

function renderLabel(label: string) {
  const m = label.match(/^\[(\w+)\]\s*(.*)$/)
  if (!m) return label
  return (
    <>
      <kbd>{m[1]}</kbd>
      <span>{m[2]}</span>
    </>
  )
}
