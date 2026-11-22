import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { CharacterModel, type Motion } from '../player/CharacterModel'
import { NameTag } from '../player/NameTag'
import { npcLook } from '../player/characters'
import { NPCS, type NpcDef } from './npcData'
import { anchors, player } from '../game/playerState'
import { useInteractable } from '../game/interactions'
import { useGame } from '../game/store'
import { sfx } from '../game/sfx'
import { npcBounceY } from '../world/street/TrampolinePark'

/** NPC 위치 (미니맵용) */
export const npcPositions = new Map<string, THREE.Vector3>()

export function NPCs() {
  return (
    <group>
      {NPCS.map((d) => (
        <NPC key={d.id} def={d} />
      ))}
    </group>
  )
}

/** 받침 유무에 따른 조사 (민수와 / 지은과) */
function withParticle(name: string) {
  const last = name.charCodeAt(name.length - 1)
  if (last < 0xac00 || last > 0xd7a3) return name + '와'
  return name + ((last - 0xac00) % 28 ? '과' : '와')
}

function NPC({ def }: { def: NpcDef }) {
  const root = useRef<THREE.Group>(null)
  const motion = useRef<Motion>({ speed: 0, grounded: true, vy: 0, pose: 'stand' })
  const look = useMemo(() => def.look ?? npcLook(def.seed, !!def.girl), [def])
  const st = useMemo(() => {
    const b = def.behavior
    const pos = new THREE.Vector3()
    if (b.type === 'wander') pos.set((b.area[0] + b.area[1]) / 2 + (Math.random() - 0.5) * 6, b.y, (b.area[2] + b.area[3]) / 2)
    else if (b.type === 'idle') pos.set(b.p[0], b.p[1], b.p[2])
    else if (b.type === 'bounce') pos.set(b.p[0], b.y, b.p[1])
    return { pos, target: pos.clone(), wait: Math.random() * 2, yaw: b.type === 'idle' ? b.yaw : Math.random() * 6, talkYaw: null as number | null, talkUntil: 0, line: 0, q: new THREE.Quaternion(), up: new THREE.Vector3(0, 1, 0) }
  }, [def])
  npcPositions.set(def.id, st.pos)
  const myId = `npc-${def.id}`
  const speech = useGame((s) => (s.speech && s.speech.id === myId ? s.speech.text : null))

  useInteractable({
    id: myId,
    getPos: (out) => out.copy(st.pos),
    radius: 2.0,
    height: look.adult ? 2.3 : 1.95,
    priority: -0.2,
    enabled: !def.silent,
    label: () => (def.lines.length ? `[E] 동창 ${withParticle(def.name)} 대화하기` : null),
    action: () => {
      if (!def.lines.length) return
      const text = def.lines[st.line % def.lines.length]
      st.line++
      sfx.talk()
      useGame.getState().say(myId, text, 4500)
      st.talkUntil = performance.now() + 4500
      st.talkYaw = Math.atan2(player.pos.x - st.pos.x, player.pos.z - st.pos.z)
    },
  })

  useFrame(({ clock }, dtRaw) => {
    const r = root.current
    if (!r) return
    const dt = Math.min(dtRaw, 0.05)
    const b = def.behavior
    const m = motion.current
    const talking = performance.now() < st.talkUntil
    if (b.type === 'anchor') {
      const a = anchors.get(b.anchor)
      if (!a) {
        r.visible = false
        return
      }
      r.visible = true
      a.updateWorldMatrix(true, false)
      a.getWorldPosition(st.pos)
      a.getWorldQuaternion(st.q)
      r.position.copy(st.pos)
      r.quaternion.copy(st.q)
      m.pose = b.pose
      m.swing = (a.userData.swing as number) ?? 0
      return
    }
    if (b.type === 'bounce') {
      st.pos.y = npcBounceY(clock.elapsedTime, b.phase)
      const rising = Math.cos((((clock.elapsedTime + b.phase) % 0.95) / 0.95) * Math.PI) > 0
      m.grounded = st.pos.y < 0.42
      m.vy = rising ? 1 : -1
      m.pose = 'bounce'
      st.yaw += dt * 0.6
    } else if (b.type === 'wander') {
      const near = player.pos.distanceToSquared(st.pos) < 1.1
      if (talking || near) {
        m.speed = 0
        st.talkYaw = Math.atan2(player.pos.x - st.pos.x, player.pos.z - st.pos.z)
      } else if (st.wait > 0) {
        st.wait -= dt
        m.speed = 0
      } else {
        const dx = st.target.x - st.pos.x
        const dz = st.target.z - st.pos.z
        const dist = Math.hypot(dx, dz)
        if (dist < 0.2) {
          st.wait = 1 + Math.random() * 4
          const [x0, x1, z0, z1] = b.area
          st.target.set(x0 + Math.random() * (x1 - x0), b.y, z0 + Math.random() * (z1 - z0))
          m.speed = 0
        } else {
          const sp = b.speed ?? 1.5
          st.pos.x += (dx / dist) * sp * dt
          st.pos.z += (dz / dist) * sp * dt
          st.yaw = lerpAngle(st.yaw, Math.atan2(dx, dz), 1 - Math.exp(-8 * dt))
          m.speed = sp
        }
      }
      m.pose = 'stand'
      m.grounded = true
    } else {
      m.pose = b.pose ?? 'stand'
      m.speed = 0
      m.grounded = true
    }
    let yaw = st.yaw
    if (st.talkYaw !== null && (talking || (b.type === 'wander' && m.speed === 0 && player.pos.distanceToSquared(st.pos) < 1.1))) {
      if (b.type === 'wander' || (b.type === 'idle' && (b.pose ?? 'stand') === 'stand')) yaw = st.talkYaw
    }
    if (!talking && b.type !== 'wander') st.talkYaw = null
    r.visible = true
    r.position.copy(st.pos)
    r.quaternion.setFromAxisAngle(st.up, yaw)
    if (b.type === 'wander') st.yaw = yaw
  })

  const tagY = look.adult ? 2.08 : 1.8
  return (
    <group ref={root}>
      <CharacterModel look={look} motion={motion} />
      <NameTag name={def.name} npc y={tagY} scale={0.9} />
      {speech && (
        <Html position={[0, tagY + 0.55, 0]} center distanceFactor={9} zIndexRange={[20, 10]} style={{ pointerEvents: 'none' }}>
          <div className="speech-bubble">{speech}</div>
        </Html>
      )}
    </group>
  )
}

function lerpAngle(a: number, b: number, t: number) {
  let d = b - a
  while (d > Math.PI) d -= Math.PI * 2
  while (d < -Math.PI) d += Math.PI * 2
  return a + d * t
}
