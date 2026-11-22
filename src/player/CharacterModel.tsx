import { forwardRef, useMemo, useRef, type MutableRefObject, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { G, box, cone, custom, cyl, mergePrims, sph, type Prim } from '../engine/geo'
import type { Pose } from '../game/playerState'
import type { Appearance } from './characters'

export interface Motion {
  speed: number
  grounded: boolean
  vy: number
  pose: Pose
  running?: boolean
  /** 그네 등 외부 진동 위상 */
  swing?: number
}

interface Dims {
  hipY: number
  torsoH: number
  torsoW: number
  torsoD: number
  shoulderX: number
  shoulderY: number
  neckY: number
  headD: number
  armLen: number
  armR: number
  legR: number
  legX: number
}
const KID: Dims = { hipY: 0.5, torsoH: 0.4, torsoW: 0.36, torsoD: 0.27, shoulderX: 0.205, shoulderY: 0.33, neckY: 0.41, headD: 0.6, armLen: 0.32, armR: 0.056, legR: 0.072, legX: 0.085 }
const ADULT: Dims = { hipY: 0.8, torsoH: 0.58, torsoW: 0.44, torsoD: 0.3, shoulderX: 0.25, shoulderY: 0.5, neckY: 0.6, headD: 0.46, armLen: 0.52, armR: 0.062, legR: 0.085, legX: 0.11 }

const STONE = '#b9b4a8'
const charMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0 })
const eyeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0 })
const stoneMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 })

function shade(c: string, k: number) {
  const col = new THREE.Color(c)
  col.multiplyScalar(k)
  return '#' + col.getHexString()
}

interface Parts {
  torso: THREE.BufferGeometry
  head: THREE.BufferGeometry
  eyes: THREE.BufferGeometry
  arm: THREE.BufferGeometry
  leg: THREE.BufferGeometry
  d: Dims
}

const partsCache = new Map<string, Parts>()

function buildParts(look: Appearance): Parts {
  const key = JSON.stringify(look)
  const hit = partsCache.get(key)
  if (hit) return hit
  const d = look.adult ? ADULT : KID
  const S = (c: string) => (look.statue ? STONE : c)
  const skin = S(look.skin)
  const hair = S(look.hair)
  const shirt = S(look.shirt)
  const bottom = S(look.bottom)

  /* ── 몸통 ── */
  const t: Prim[] = []
  t.push(cyl([0, d.torsoH * 0.42, 0], 1, d.torsoH * 0.76, shirt, { seg: 16, taper: 0.86 }))
  t[t.length - 1].s = [d.torsoW, d.torsoH * 0.76, d.torsoD]
  t.push(sph([0, d.torsoH * 0.78, 0], [d.torsoW * 0.97, d.torsoH * 0.42, d.torsoD * 0.97], shirt, { w: 16, h: 10 }))
  t.push(box([0, 0.02, 0], [d.torsoW * 0.98, 0.1, d.torsoD * 0.98], bottom))
  t[t.length - 1].geo = G.cyl(16)
  if (look.stripe) {
    for (const y of [0.24, 0.42, 0.6]) {
      const k = 1 - y * 0.18
      t.push({ geo: G.cyl(16), p: [0, d.torsoH * y, 0], s: [d.torsoW * k + 0.012, d.torsoH * 0.07, d.torsoD * k + 0.012], c: S(look.stripe) })
    }
  }
  t.push(cyl([0, d.neckY - 0.02, 0], 0.12, 0.1, skin, { seg: 10 }))
  if (look.bottomType === 'skirt') t.push(cyl([0, -0.06, 0], d.torsoW * 1.5, 0.2, bottom, { seg: 16, taper: 0.66 }))
  if (look.apron) {
    t.push(box([0, d.torsoH * 0.2, d.torsoD / 2 + 0.012], [d.torsoW * 0.8, d.torsoH * 0.95 + 0.25, 0.02], S(look.apron)))
    t.push(box([0, d.torsoH * 0.05, d.torsoD / 2 + 0.03], [d.torsoW * 0.45, 0.12, 0.02], S(shade(look.apron, 0.85))))
  }
  if (look.bag) {
    const bag = S(look.bag)
    const acc = S(look.bagAccent ?? '#ffffff')
    const bz = -d.torsoD / 2 - 0.07
    t.push(box([0, d.torsoH * 0.5, bz], [d.torsoW * 0.86, d.torsoH * 0.82, 0.17], bag))
    t.push(sph([0, d.torsoH * 0.9, bz], [d.torsoW * 0.86, 0.1, 0.17], bag, { w: 10, h: 6 }))
    t.push(box([0, d.torsoH * 0.72, bz - 0.005], [d.torsoW * 0.9, d.torsoH * 0.36, 0.18], acc))
    t.push(box([0, d.torsoH * 0.28, bz - 0.1], [d.torsoW * 0.55, d.torsoH * 0.3, 0.06], S(shade(look.bag, 0.82))))
    t.push(box([0, d.torsoH * 0.36, bz - 0.135], [0.05, 0.02, 0.01], '#d8d8d8'))
    for (const sx of [-1, 1]) {
      t.push(box([sx * d.torsoW * 0.27, d.torsoH * 0.55, d.torsoD / 2 - 0.005], [0.05, d.torsoH * 0.72, 0.025], S(shade(look.bag, 0.7))))
      t.push(box([sx * d.torsoW * 0.27, d.torsoH * 0.93, 0], [0.05, 0.03, d.torsoD + 0.03], S(shade(look.bag, 0.7))))
    }
  }
  if (look.nametag) {
    t.push(box([-0.02, d.torsoH * 0.64, d.torsoD / 2 + 0.008], [0.09, 0.045, 0.012], S('#ffffff')))
    t.push(box([-0.02, d.torsoH * 0.64, d.torsoD / 2 + 0.014], [0.07, 0.012, 0.004], S('#3b5bdb')))
  }

  /* ── 머리 ── */
  const h: Prim[] = []
  const R = d.headD / 2
  const hc = R * 0.95
  h.push(sph([0, hc, 0], d.headD, skin, { w: 22, h: 16 }))
  h.push(sph([R * 0.98, hc - 0.02, 0], [0.07, 0.1, 0.07], skin, { w: 8, h: 6 }))
  h.push(sph([-R * 0.98, hc - 0.02, 0], [0.07, 0.1, 0.07], skin, { w: 8, h: 6 }))
  h.push(sph([0, hc - R * 0.16, R * 0.97], 0.045, S(shade(look.skin, 0.95)), { w: 8, h: 6 }))
  if (!look.statue) {
    h.push(sph([R * 0.55, hc - R * 0.28, R * 0.8], [0.09, 0.05, 0.03], '#ff9d94', { w: 8, h: 6 }))
    h.push(sph([-R * 0.55, hc - R * 0.28, R * 0.8], [0.09, 0.05, 0.03], '#ff9d94', { w: 8, h: 6 }))
  }
  h.push(custom(G.torus(0.22, 4, 10, Math.PI), [0, hc - R * 0.33, R * 0.93], [0.085, 0.07, 0.07], S('#8a3b32'), { r: [0.25, 0, Math.PI] }))
  for (const sx of [-1, 1]) h.push(box([sx * R * 0.36, hc + R * 0.36, R * 0.88], [0.085, 0.018, 0.02], hair, { r: [0, 0, sx * -0.12] }))
  const cap = (theta: number, scale = 1.08, tilt = -0.38) => h.push(custom(G.cap(18, 10, theta), [0, hc + 0.005, -0.005], [d.headD * scale, d.headD * scale, d.headD * scale], hair, { r: [tilt, 0, 0] }))
  const bangs = (w = 0.8, y = 0.6, z = 0.5, t2 = 0.26) => h.push(sph([0, hc + R * y, R * z], [d.headD * w, d.headD * t2, d.headD * 0.42], hair, { w: 12, h: 8 }))
  switch (look.hairStyle) {
    case 'spiky': {
      cap(Math.PI * 0.55)
      bangs(0.78, 0.58, 0.48, 0.22)
      const spikes: [number, number][] = [
        [0, 0.2], [0.9, 0.5], [-0.9, 0.5], [2.2, 0.55], [-2.2, 0.55], [3.14, 0.45], [0.4, 0.9], [-0.4, 0.9], [1.6, 0.8], [-1.6, 0.8],
      ]
      for (const [az, el] of spikes) {
        const dir = new THREE.Vector3(Math.sin(az) * Math.sin(el), Math.cos(el), Math.cos(az) * Math.sin(el) - 0.25).normalize()
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)
        const e = new THREE.Euler().setFromQuaternion(q)
        h.push(cone([dir.x * R * 0.98, hc + dir.y * R * 0.98, dir.z * R * 0.98], 0.15, 0.2, hair, { seg: 5, r: [e.x, e.y, e.z] }))
      }
      break
    }
    case 'bob':
      cap(Math.PI * 0.66, 1.1, -0.2)
      h.push(box([0, hc + R * 0.52, R * 0.66], [d.headD * 0.9, d.headD * 0.2, d.headD * 0.22], hair))
      for (const sx of [-1, 1]) h.push(sph([sx * R * 0.82, hc - R * 0.12, -R * 0.08], [R * 0.6, R * 1.25, R * 1.5], hair, { w: 10, h: 8 }))
      h.push(sph([0, hc - R * 0.1, -R * 0.55], [R * 1.9, R * 1.3, R * 1.0], hair, { w: 12, h: 8 }))
      break
    case 'pigtails':
      cap(Math.PI * 0.58)
      bangs(0.84, 0.58, 0.5)
      for (const sx of [-1, 1]) {
        h.push(sph([sx * R * 1.12, hc - R * 0.15, -R * 0.3], [R * 0.6, R * 0.95, R * 0.6], hair, { w: 10, h: 8 }))
        h.push(sph([sx * R * 0.92, hc + R * 0.05, -R * 0.25], 0.08, S('#ff4d6d'), { w: 8, h: 6 }))
      }
      break
    case 'ponytail':
      cap(Math.PI * 0.6)
      bangs(0.82, 0.58, 0.5)
      h.push(sph([0, hc + R * 0.25, -R * 1.0], 0.1, S('#ff8f5a'), { w: 8, h: 6 }))
      h.push(sph([0, hc - R * 0.35, -R * 1.18], [R * 0.55, R * 1.35, R * 0.55], hair, { w: 10, h: 8, r: [0.35, 0, 0] }))
      break
    case 'buzz':
      cap(Math.PI * 0.5, 1.04, -0.3)
      break
    case 'neat':
      cap(Math.PI * 0.56)
      h.push(sph([R * 0.15, hc + R * 0.62, R * 0.45], [d.headD * 0.85, d.headD * 0.22, d.headD * 0.42], hair, { w: 12, h: 8, r: [0, 0, -0.18] }))
      break
    case 'bun':
      cap(Math.PI * 0.6, 1.07, -0.3)
      h.push(sph([0, hc + R * 0.72, -R * 0.62], R * 0.75, hair, { w: 10, h: 8 }))
      break
    case 'perm': {
      cap(Math.PI * 0.62, 1.12, -0.25)
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2
        h.push(sph([Math.sin(a) * R * 1.0, hc + R * 0.3 + Math.cos(i * 2.3) * R * 0.25, Math.cos(a) * R * 0.95 - R * 0.1], R * 0.42, hair, { w: 7, h: 5 }))
      }
      break
    }
    default:
      cap(Math.PI * 0.56)
      bangs(0.78, 0.6, 0.48, 0.24)
      for (const sx of [-1, 1]) h.push(box([sx * R * 0.92, hc + R * 0.05, R * 0.15], [0.05, R * 0.6, R * 0.5], hair))
  }
  if (look.glasses) {
    for (const sx of [-1, 1]) h.push(custom(G.torus(0.1, 6, 14), [sx * R * 0.35, hc + 0.0, R * 0.95], [0.15, 0.15, 0.15], S('#333333')))
    h.push(box([0, hc + 0.01, R * 0.98], [0.06, 0.015, 0.015], S('#333333')))
  }
  if (look.cap) {
    h.push(custom(G.hemi(16, 8), [0, hc + R * 0.18, -0.01], [d.headD * 1.12, d.headD * 1.05, d.headD * 1.12], S(look.cap), { r: [-0.18, 0, 0] }))
    h.push(cyl([0, hc + R * 0.36, R * 0.95], R * 1.6, 0.03, S(look.cap), { seg: 14, r: [0.12, 0, 0] }))
    h.push(sph([0, hc + R * 1.12, -0.05], 0.06, S('#ffffff'), { w: 8, h: 6 }))
  }

  /* ── 눈 (깜빡임용 별도 메쉬, 원점 = 눈높이) ── */
  const e: Prim[] = []
  for (const sx of [-1, 1]) {
    e.push(sph([sx * R * 0.35, 0, R * 0.88], [0.075, 0.1, 0.05], look.statue ? '#8f8a80' : '#2a1d17', { w: 10, h: 8 }))
    if (!look.statue) e.push(sph([sx * R * 0.35 + 0.018, 0.025, R * 0.92], 0.028, '#ffffff', { w: 6, h: 4 }))
  }

  /* ── 팔 (어깨 기준) ── */
  const a: Prim[] = []
  const sleeve = S(look.sleeve ?? look.shirt)
  const longSleeve = !!look.adult || !!look.sleeve
  a.push(cyl([0, -0.05, 0], d.armR * 2.7, 0.13, sleeve, { seg: 10 }))
  a.push(cyl([0, -d.armLen / 2 - 0.02, 0], d.armR * 2, d.armLen - 0.06, longSleeve ? sleeve : skin, { seg: 8 }))
  a.push(sph([0, -d.armLen - 0.02, 0], d.armR * 2.4, skin, { w: 8, h: 6 }))

  /* ── 다리 (엉덩이 기준) ── */
  const l: Prim[] = []
  const pants = look.bottomType === 'pants'
  l.push(cyl([0, -(d.hipY - 0.1) / 2, 0], d.legR * 2, d.hipY - 0.12, pants ? bottom : skin, { seg: 8 }))
  if (look.bottomType === 'shorts') l.push(cyl([0, -0.08, 0], d.legR * 2.8, 0.2, bottom, { seg: 10 }))
  if (pants) l.push(cyl([0, -0.1, 0], d.legR * 2.7, 0.24, bottom, { seg: 10, taper: 1.05 }))
  if (!pants) l.push(cyl([0, -d.hipY + 0.15, 0], d.legR * 2.15, 0.1, S('#ffffff'), { seg: 8 }))
  l.push(sph([0, -d.hipY + 0.065, 0.04], [d.legR * 2.6, 0.13, 0.27], S(look.shoes), { w: 10, h: 8 }))
  l.push(box([0, -d.hipY + 0.018, 0.04], [d.legR * 2.6, 0.035, 0.26], S(look.shoeAccent ?? '#dddddd')))
  l.push(box([0, -d.hipY + 0.075, 0.1], [d.legR * 2.7, 0.025, 0.1], S(look.shoeAccent ?? '#dddddd')))

  const parts: Parts = { torso: mergePrims(t), head: mergePrims(h), eyes: mergePrims(e), arm: mergePrims(a), leg: mergePrims(l), d }
  partsCache.set(key, parts)
  return parts
}

export function characterHeight(look: Appearance) {
  const d = look.adult ? ADULT : KID
  return d.hipY + d.neckY + d.headD
}

interface Props {
  look: Appearance
  motion: MutableRefObject<Motion>
  children?: ReactNode
  castShadow?: boolean
}

const damp = (cur: number, target: number, rate: number, dt: number) => cur + (target - cur) * (1 - Math.exp(-rate * dt))

/** 절차적 애니메이션 캐릭터 (걷기/뛰기/점프/앉기/매달리기 등) */
export const CharacterModel = forwardRef<THREE.Group, Props>(function CharacterModel({ look, motion, children, castShadow = true }, ref) {
  const parts = useMemo(() => buildParts(look), [look])
  const d = parts.d
  const body = useRef<THREE.Group>(null)
  const head = useRef<THREE.Group>(null)
  const eyes = useRef<THREE.Mesh>(null)
  const armL = useRef<THREE.Group>(null)
  const armR = useRef<THREE.Group>(null)
  const legL = useRef<THREE.Group>(null)
  const legR = useRef<THREE.Group>(null)
  const st = useRef({ phase: Math.random() * 6, t: Math.random() * 10, blink: 2 + Math.random() * 3, lean: 0, bodyY: d.hipY })
  const mat = look.statue ? stoneMat : charMat

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const m = motion.current
    const s = st.current
    s.t += dt
    if (!body.current || !armL.current || !armR.current || !legL.current || !legR.current || !head.current) return
    let lx = 0,
      rx = 0,
      alx = 0,
      arx = 0,
      alz = 0.08,
      arz = -0.08,
      bodyY = d.hipY,
      lean = 0,
      headX = 0,
      headY = 0
    const pose = m.pose
    const sitting = pose === 'sit' || pose === 'read' || pose === 'eat' || pose === 'swing' || pose === 'slide'
    if (look.statue) {
      // 동상: 책 읽는 자세 고정
      lx = rx = -1.45
      alx = arx = -1.05
      alz = 0.3
      arz = -0.3
      bodyY = 0.08
      headX = 0.3
    } else if (sitting) {
      bodyY = 0.08
      lx = -1.42
      rx = -1.42
      alx = -0.5
      arx = -0.5
      if (pose === 'read') {
        alx = arx = -1.05
        alz = 0.32
        arz = -0.32
        headX = 0.28
      } else if (pose === 'eat') {
        alx = -0.6
        arx = -1.6 - Math.max(0, Math.sin(s.t * 3)) * 0.9
        arz = -0.25
        headX = 0.1
      } else if (pose === 'swing') {
        alx = arx = -2.75
        alz = 0.12
        arz = -0.12
        const sw = m.swing ?? 0
        lx = rx = -1.3 + sw * 0.6
        lean = -sw * 0.25
      } else if (pose === 'slide') {
        alx = arx = -2.6
        alz = 0.5
        arz = -0.5
      }
      if (pose === 'sit') {
        // 다리 까딱까딱
        lx += Math.sin(s.t * 3.1) * 0.12
        rx += Math.sin(s.t * 3.1 + 1.6) * 0.12
      }
    } else if (pose === 'hang') {
      bodyY = -(d.shoulderY + d.armLen + 0.04)
      alx = arx = Math.PI
      alz = 0.05
      arz = -0.05
      const sw = Math.sin(s.t * 2.2)
      lx = 0.25 + sw * 0.25
      rx = 0.15 + sw * 0.25
      lean = sw * 0.12
    } else if (pose === 'climb') {
      const c = Math.sin(s.t * 7)
      alx = -2.6 + c * 0.5
      arx = -2.6 - c * 0.5
      lx = -0.7 - c * 0.5
      rx = -0.7 + c * 0.5
      lean = -0.15
    } else if (pose === 'cheer') {
      const c = Math.sin(s.t * 8)
      alx = arx = Math.PI * 0.92
      alz = 0.4 + c * 0.25
      arz = -0.4 - c * 0.25
      bodyY = d.hipY + Math.max(0, Math.sin(s.t * 6)) * 0.12
    } else if (!m.grounded || pose === 'bounce') {
      const up = m.vy > 0
      lx = up ? -0.55 : -0.25
      rx = up ? 0.35 : 0.15
      alx = arx = up ? -2.6 : -1.8
      alz = up ? 0.55 : 0.9
      arz = -alz
      lean = 0.05
    } else if (m.speed > 0.3) {
      const run = !!m.running
      const amp = Math.min(1, m.speed / 4) * (run ? 0.95 : 0.65)
      s.phase += dt * (m.speed * (run ? 1.9 : 2.5) + 1.5)
      const sp = Math.sin(s.phase)
      lx = sp * amp
      rx = -sp * amp
      alx = -sp * amp * 0.9
      arx = sp * amp * 0.9
      alz = 0.12
      arz = -0.12
      bodyY = d.hipY + Math.abs(Math.cos(s.phase)) * 0.045 * amp
      lean = run ? 0.18 : 0.05
      headY = sp * 0.04
    } else {
      // 대기: 숨쉬기 + 살짝 두리번
      const b = Math.sin(s.t * 2.1)
      bodyY = d.hipY + b * 0.006
      alz = 0.1 + b * 0.02
      arz = -0.1 - b * 0.02
      headY = Math.sin(s.t * 0.5) * 0.15
      headX = Math.sin(s.t * 0.7) * 0.04
    }
    const k = 16
    legL.current.rotation.x = damp(legL.current.rotation.x, lx, k, dt)
    legR.current.rotation.x = damp(legR.current.rotation.x, rx, k, dt)
    armL.current.rotation.x = damp(armL.current.rotation.x, alx, k, dt)
    armR.current.rotation.x = damp(armR.current.rotation.x, arx, k, dt)
    armL.current.rotation.z = damp(armL.current.rotation.z, alz, k, dt)
    armR.current.rotation.z = damp(armR.current.rotation.z, arz, k, dt)
    s.bodyY = damp(s.bodyY, bodyY, pose === 'hang' || sitting ? 30 : 18, dt)
    body.current.position.y = s.bodyY
    s.lean = damp(s.lean, lean, 8, dt)
    body.current.rotation.x = s.lean
    head.current.rotation.x = damp(head.current.rotation.x, headX, 6, dt)
    head.current.rotation.y = damp(head.current.rotation.y, headY, 6, dt)
    // 눈 깜빡임
    s.blink -= dt
    if (eyes.current) {
      if (s.blink < 0) {
        eyes.current.scale.y = 0.12
        if (s.blink < -0.12) s.blink = 2 + Math.random() * 3.5
      } else eyes.current.scale.y = 1
    }
  })

  const R = d.headD / 2
  return (
    <group ref={ref}>
      <group ref={body} position-y={d.hipY}>
        <mesh geometry={parts.torso} material={mat} castShadow={castShadow} />
        <group ref={head} position-y={d.neckY}>
          <mesh geometry={parts.head} material={mat} castShadow={castShadow} />
          <mesh ref={eyes} geometry={parts.eyes} material={look.statue ? stoneMat : eyeMat} position-y={R * 0.95 + 0.0} />
        </group>
        <group ref={armL} position={[d.shoulderX, d.shoulderY, 0]}>
          <mesh geometry={parts.arm} material={mat} castShadow={castShadow} />
        </group>
        <group ref={armR} position={[-d.shoulderX, d.shoulderY, 0]}>
          <mesh geometry={parts.arm} material={mat} castShadow={castShadow} />
        </group>
        <group ref={legL} position={[d.legX, 0, 0]}>
          <mesh geometry={parts.leg} material={mat} castShadow={castShadow} />
        </group>
        <group ref={legR} position={[-d.legX, 0, 0]}>
          <mesh geometry={parts.leg} material={mat} castShadow={castShadow} />
        </group>
        {children}
      </group>
    </group>
  )
})
