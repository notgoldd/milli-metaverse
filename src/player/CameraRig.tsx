import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { cam, player } from '../game/playerState'
import { raycastCamera } from '../engine/physics'
import { useGame } from '../game/store'

const MIN_DIST = 3.2
const MAX_DIST = 18

/** 3인칭 추적 카메라 (마우스·손가락 드래그 회전 · 휠·두 손가락 줌 · 벽 충돌) + 타이틀 시네마틱 */
export function CameraRig() {
  const { camera, gl } = useThree()
  const st = useMemo(
    () => ({
      target: new THREE.Vector3(),
      look: new THREE.Vector3(),
      dir: new THREE.Vector3(),
      desired: new THREE.Vector3(),
      blendFrom: new THREE.Vector3(),
      blendLook: new THREE.Vector3(),
      minPitch: 0.1,
      t: 0,
      wasPlaying: false,
    }),
    [],
  )
  useEffect(() => {
    const el = gl.domElement
    // 손가락(포인터)별 마지막 위치: 1개 = 시점 회전, 2개 = 벌리고 오므려 확대·축소
    const pts = new Map<number, { x: number; y: number }>()
    let pinch = 0
    const spread = () => {
      const [a, b] = [...pts.values()]
      return Math.hypot(a.x - b.x, a.y - b.y)
    }
    const down = (e: PointerEvent) => {
      if (useGame.getState().phase !== 'playing' || useGame.getState().modal) return
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY })
      try {
        el.setPointerCapture(e.pointerId)
      } catch {
        /* noop */
      }
      cam.dragging = true
      pinch = pts.size === 2 ? spread() : 0
      el.style.cursor = 'grabbing'
    }
    const move = (e: PointerEvent) => {
      const p = pts.get(e.pointerId)
      if (!p) return
      const dx = e.clientX - p.x
      const dy = e.clientY - p.y
      p.x = e.clientX
      p.y = e.clientY
      if (pts.size === 1) {
        const k = e.pointerType === 'touch' ? 1.25 : 1
        cam.yaw -= dx * 0.0052 * k
        cam.pitch = THREE.MathUtils.clamp(cam.pitch + dy * 0.0042 * k, 0.02, 1.38)
      } else if (pts.size === 2) {
        const d = spread()
        if (pinch > 0 && d > 0) cam.targetDist = THREE.MathUtils.clamp(cam.targetDist * (pinch / d), MIN_DIST, MAX_DIST)
        pinch = d
      }
    }
    const up = (e: PointerEvent) => {
      if (!pts.delete(e.pointerId)) return
      try {
        el.releasePointerCapture(e.pointerId)
      } catch {
        /* noop */
      }
      pinch = pts.size === 2 ? spread() : 0
      if (pts.size === 0) {
        cam.dragging = false
        el.style.cursor = 'grab'
      }
    }
    const wheel = (e: WheelEvent) => {
      if (useGame.getState().phase !== 'playing') return
      e.preventDefault()
      cam.targetDist = THREE.MathUtils.clamp(cam.targetDist * Math.exp(e.deltaY * 0.0011), MIN_DIST, MAX_DIST)
    }
    const ctx = (e: Event) => e.preventDefault()
    el.style.cursor = 'grab'
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    el.addEventListener('wheel', wheel, { passive: false })
    el.addEventListener('contextmenu', ctx)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('wheel', wheel)
      el.removeEventListener('contextmenu', ctx)
    }
  }, [gl])

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const playing = useGame.getState().phase === 'playing'
    st.t += dt
    if (!playing) {
      // 타이틀: 학교와 거리를 천천히 훑는 시네마틱
      const a = 0.42 + Math.sin(st.t * 0.05) * 0.55
      const R = 64
      camera.position.set(Math.sin(a) * R, 25 + Math.sin(st.t * 0.08) * 3, -26 + Math.cos(a) * R)
      st.look.set(Math.sin(a) * 6, 4, -36)
      camera.lookAt(st.look)
      st.wasPlaying = false
      cam.blend = 0
      return
    }
    if (!st.wasPlaying) {
      st.wasPlaying = true
      st.blendFrom.copy(camera.position)
      st.blendLook.copy(st.look)
      st.target.set(player.pos.x, player.pos.y + 1.25, player.pos.z)
      cam.curDist = cam.targetDist
      cam.blend = 0
    }
    // 타깃 추적 (수직은 부드럽게: 방방 탈 때 덜 흔들리도록)
    const k = 1 - Math.exp(-16 * dt)
    const ky = 1 - Math.exp(-(player.mode === 'free' ? 5 : 10) * dt)
    st.target.x += (player.pos.x - st.target.x) * k
    st.target.z += (player.pos.z - st.target.z) * k
    st.target.y += (player.pos.y + 1.25 - st.target.y) * ky

    const interior = player.interior
    const wantMin = interior === 'school' ? 0.72 : interior ? 0.55 : 0.06
    st.minPitch += (wantMin - st.minPitch) * (1 - Math.exp(-4 * dt))
    const pitch = Math.max(cam.pitch, st.minPitch)
    const want = interior === 'school' ? Math.min(cam.targetDist, 11) : interior ? Math.min(cam.targetDist, 9) : cam.targetDist

    st.dir.set(Math.sin(cam.yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(cam.yaw) * Math.cos(pitch))
    const hit = raycastCamera(st.target, st.dir, want + 0.3, interior)
    const d = Math.max(1.1, Math.min(want, hit - 0.35))
    cam.curDist += (d - cam.curDist) * (1 - Math.exp(-(d < cam.curDist ? 22 : 3.5) * dt))
    st.desired.copy(st.target).addScaledVector(st.dir, cam.curDist)
    if (st.desired.y < 0.45) st.desired.y = 0.45

    if (cam.blend < 1) {
      cam.blend = Math.min(1, cam.blend + dt / 2.2)
      const e = cam.blend < 0.5 ? 4 * cam.blend ** 3 : 1 - Math.pow(-2 * cam.blend + 2, 3) / 2
      camera.position.lerpVectors(st.blendFrom, st.desired, e)
      st.look.lerpVectors(st.blendLook, st.target, e)
      camera.lookAt(st.look)
    } else {
      camera.position.copy(st.desired)
      st.look.copy(st.target)
      camera.lookAt(st.target)
    }
  })
  return null
}
