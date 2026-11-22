import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CharacterModel, type Motion } from './CharacterModel'
import { NameTag } from './NameTag'
import { getCharacter } from './characters'
import { PLAYER_HEIGHT, PLAYER_RADIUS, STEP_HEIGHT, ceilingAt, groundAt, resolveHorizontal } from '../engine/physics'
import { cam, detach, player, teleport } from '../game/playerState'
import { findNearest, type Interactable } from '../game/interactions'
import { RUN_STICK, isDown, onPress, virtual } from '../game/input'
import { useGame } from '../game/store'
import { sfx } from '../game/sfx'
import { SPAWN, zoneAt } from '../game/layout'

const WALK = 4.3
const RUN = 7.6
const JUMP = 7.4
const GRAVITY = 22
const MAX_BOUNCE = 16.5

/** 현재 상호작용 대상 (말풍선 위치용) */
export const interactState = { current: null as Interactable | null, detachPrompt: false }

let jumpQueued = false
let spaceAt = 0

const ZONE_HINTS: Record<string, string> = {
  '밀리문방구 앞': '문방구 도착! 캡슐뽑기 기계에 다가가 E를 눌러보세요.',
  '엄마손분식': '분식집 냄새~ 조리대에서 컵볶이와 캐릭터 돈까스를 살 수 있어요.',
  '신나는 방방장': '방방장! 트램펄린 위에서 Space를 타이밍 맞춰 누르면 더 높이!',
  '놀이터': '옛날 놀이터! 정글짐·그네·시소·미끄럼틀·철봉 모두 E로 탈 수 있어요.',
  '1층 복도': '학습만화반 교실 문 앞에서 E를 누르면 입장해요.',
  '운동장': '15년 만의 운동장! 정면의 본관 중앙현관으로 들어가 볼까요?',
}

function lerpAngle(a: number, b: number, t: number) {
  let d = b - a
  while (d > Math.PI) d -= Math.PI * 2
  while (d < -Math.PI) d += Math.PI * 2
  return a + d * t
}
const ease = (k: number) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2)

export function Player() {
  const root = useRef<THREE.Group>(null)
  const motion = useRef<Motion>({ speed: 0, grounded: true, vy: 0, pose: 'stand' })
  const characterId = useGame((s) => s.profile.characterId)
  const nickname = useGame((s) => s.profile.nickname)
  const look = useMemo(() => getCharacter(characterId).look, [characterId])
  const tmp = useMemo(() => ({ q: new THREE.Quaternion(), e: new THREE.Euler(), yq: new THREE.Quaternion(), up: new THREE.Vector3(0, 1, 0), v: new THREE.Vector3() }), [])
  const timers = useRef({ zone: 0, coyote: 0, lastLabel: '' })

  useEffect(() => {
    return onPress((code) => {
      const g = useGame.getState()
      if (g.phase !== 'playing') return
      if (code === 'Escape') {
        if (g.modal) g.closeModal()
        else if (g.inventoryOpen) g.setInventoryOpen(false)
        return
      }
      if (g.modal || g.itemGet) return
      if (code === 'KeyI' || code === 'Tab') {
        g.setInventoryOpen(!g.inventoryOpen)
        return
      }
      if (code === 'KeyE') {
        if (player.mode === 'attached') {
          detach()
          return
        }
        if (player.mode !== 'free') return
        interactState.current?.action()
      }
      if (code === 'Space') {
        jumpQueued = true
        spaceAt = performance.now()
      }
    })
  }, [])

  useFrame((_, dtRaw) => {
    const g = useGame.getState()
    const r = root.current
    if (!r) return
    if (g.phase !== 'playing') {
      r.visible = false
      return
    }
    r.visible = true
    const dt = Math.min(dtRaw, 1 / 30)
    const blocked = !!g.modal || !!g.itemGet
    let ix = 0,
      iz = 0,
      speedScale = 1
    let run = isDown('ShiftLeft', 'ShiftRight')
    if (!blocked) {
      if (isDown('KeyW', 'ArrowUp')) iz += 1
      if (isDown('KeyS', 'ArrowDown')) iz -= 1
      if (isDown('KeyA', 'ArrowLeft')) ix -= 1
      if (isDown('KeyD', 'ArrowRight')) ix += 1
      // 터치 조이스틱: 살짝 밀면 천천히, 끝까지 밀면 달리기
      const vm = Math.min(1, Math.hypot(virtual.x, virtual.y))
      if (!ix && !iz && vm > 0.12) {
        ix = virtual.x
        iz = virtual.y
        if (vm >= RUN_STICK) run = true
        else speedScale = 0.45 + 0.55 * (vm / RUN_STICK)
      }
    }
    const m = motion.current

    if (player.mode === 'attached') {
      if ((ix || iz) && performance.now() - player.attachedAt > 450) detach()
    }

    if (player.mode === 'attached' && player.anchor) {
      const a = player.anchor
      a.updateWorldMatrix(true, false)
      a.getWorldPosition(player.pos)
      a.getWorldQuaternion(tmp.q)
      tmp.yq.setFromAxisAngle(tmp.up, player.anchorYaw)
      r.quaternion.copy(tmp.q).multiply(tmp.yq)
      tmp.e.setFromQuaternion(r.quaternion, 'YXZ')
      player.yaw = tmp.e.y
      m.pose = player.pose
      m.speed = 0
      m.grounded = true
      m.swing = (a.userData.swing as number) ?? 0
    } else if (player.mode === 'scripted') {
      const step = player.script[0]
      if (!step) {
        player.mode = 'free'
      } else {
        player.scriptT += dt
        const k = Math.min(1, player.scriptT / step.dur)
        const from = player.scriptFrom
        player.pos.lerpVectors(from, step.to, ease(k))
        const dx = step.to.x - from.x
        const dz = step.to.z - from.z
        const dist = Math.hypot(dx, dz)
        const targetYaw = step.yaw ?? (dist > 0.05 ? Math.atan2(dx, dz) : player.yaw)
        player.yaw = lerpAngle(player.yaw, targetYaw, 1 - Math.exp(-14 * dt))
        m.pose = step.pose ?? 'stand'
        m.speed = step.pose ? 0 : dist / step.dur
        m.grounded = true
        if (k >= 1) {
          from.copy(step.to)
          player.script.shift()
          player.scriptT = 0
          if (player.script.length === 0) {
            player.mode = 'free'
            player.pose = 'stand'
            player.vel.set(0, 0, 0)
            const cb = player.onScriptDone
            player.onScriptDone = null
            cb?.()
          }
        }
      }
      r.quaternion.setFromAxisAngle(tmp.up, player.yaw)
    } else {
      stepFree(dt, ix, iz, run, speedScale)
      m.pose = 'stand'
      m.speed = Math.hypot(player.vel.x, player.vel.z)
      m.running = run && m.speed > WALK + 0.5
      m.grounded = player.grounded
      m.vy = player.vel.y
      r.quaternion.setFromAxisAngle(tmp.up, player.yaw)
    }
    r.position.copy(player.pos)

    // 위치/실내 판정
    timers.current.zone -= dt
    if (timers.current.zone <= 0) {
      timers.current.zone = 0.2
      const z = zoneAt(player.pos.x, player.pos.z)
      player.interior = z?.interior ?? null
      const name = z?.name ?? '학교 앞 거리'
      if (name !== g.location) {
        g.setLocation(name)
        const hint = ZONE_HINTS[name]
        if (hint && g.markVisited('zone:' + name)) g.toast(hint, 'info', '💡')
      }
    }

    // 상호작용 대상 찾기
    let label: string | null = null
    let id = ''
    if (player.mode === 'attached') {
      interactState.current = null
      interactState.detachPrompt = true
      label = '[E] 내리기'
      id = '__detach'
    } else if (player.mode === 'free' && !blocked) {
      interactState.detachPrompt = false
      const it = findNearest(player.pos, player.yaw)
      interactState.current = it
      if (it) {
        label = it.label()
        id = it.id
      }
    } else {
      interactState.current = null
      interactState.detachPrompt = false
    }
    const key = id + '|' + (label ?? '')
    if (key !== timers.current.lastLabel) {
      timers.current.lastLabel = key
      g.setPrompt(label ? { id, label } : null)
    }
  })

  function stepFree(dt: number, ix: number, iz: number, run: boolean, speedScale = 1) {
    const p = player.pos
    const v = player.vel
    const fx = -Math.sin(cam.yaw),
      fz = -Math.cos(cam.yaw)
    const rx = Math.cos(cam.yaw),
      rz = -Math.sin(cam.yaw)
    const mx = fx * iz + rx * ix
    const mz = fz * iz + rz * ix
    const len = Math.hypot(mx, mz)
    const speed = (run ? RUN : WALK) * speedScale
    const tx = len > 0 ? (mx / len) * speed : 0
    const tz = len > 0 ? (mz / len) * speed : 0
    const accel = player.grounded ? 16 : 5
    v.x += (tx - v.x) * Math.min(1, accel * dt)
    v.z += (tz - v.z) * Math.min(1, accel * dt)
    if (len > 0) player.yaw = lerpAngle(player.yaw, Math.atan2(mx, mz), 1 - Math.exp(-13 * dt))

    timers.current.coyote = player.grounded ? 0 : timers.current.coyote + dt
    if (jumpQueued) {
      jumpQueued = false
      if (player.grounded || timers.current.coyote < 0.12) {
        v.y = JUMP
        player.grounded = false
        timers.current.coyote = 1
        sfx.jump()
      }
    }

    p.x += v.x * dt
    p.z += v.z * dt
    resolveHorizontal(p, PLAYER_RADIUS, PLAYER_HEIGHT, STEP_HEIGHT)

    const prevY = p.y
    v.y -= GRAVITY * dt
    p.y += v.y * dt
    if (v.y > 0) {
      const c = ceilingAt(p.x, p.z, PLAYER_RADIUS, prevY + PLAYER_HEIGHT, p.y + PLAYER_HEIGHT)
      if (c !== null) {
        p.y = c - PLAYER_HEIGHT
        v.y = 0
      }
    }
    const hit = groundAt(p.x, p.z, PLAYER_RADIUS, Math.max(prevY, p.y) + STEP_HEIGHT)
    const wasGrounded = player.grounded
    let onGround = false
    if (p.y <= hit.y + 0.001) {
      onGround = true
    } else if (wasGrounded && v.y <= 0 && prevY - hit.y < 0.5) {
      onGround = true // 내리막 계단에 붙어 걷기
    }
    if (onGround) {
      const impact = -v.y
      p.y = hit.y
      if (hit.c && hit.c.bouncy > 0) {
        const boost = isDown('Space') || performance.now() - spaceAt < 260
        const base = hit.c.bouncy * 0.82
        let nv = Math.max(base, Math.min(MAX_BOUNCE, impact * 0.93 + (boost ? 3.0 : 0)))
        if (!wasGrounded && impact < 1) nv = base
        v.y = nv
        player.grounded = false
        sfx.boing(nv / 8)
      } else {
        v.y = 0
        player.grounded = true
      }
    } else {
      player.grounded = false
    }
    // 안전장치
    if (p.y < -6 || !isFinite(p.x) || !isFinite(p.z)) teleport(SPAWN.x, 0.12, SPAWN.z, SPAWN.yaw)
  }

  const tagY = look.adult ? 2.05 : 1.78
  return (
    <group ref={root} visible={false}>
      <CharacterModel look={look} motion={motion} />
      <NameTag name={nickname || '나'} y={tagY} />
    </group>
  )
}
