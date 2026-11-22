import { useMemo } from 'react'
import * as THREE from 'three'
import { Merged } from '../../engine/Merged'
import { box, type Prim } from '../../engine/geo'
import { useColliders, type LocalBox } from '../../engine/place'
import { canvasTex } from '../../engine/textures'
import { texMat } from '../../engine/materials'

export interface FenceSeg {
  a: [number, number]
  b: [number, number]
}

function barTexture(color: string, key: string) {
  return canvasTex(
    key,
    128,
    256,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = color
      const n = 4
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * (w / n)
        ctx.fillRect(x - 3, h * 0.08, 6, h * 0.92)
        // 창살 끝 장식
        ctx.beginPath()
        ctx.moveTo(x - 7, h * 0.09)
        ctx.lineTo(x, 0)
        ctx.lineTo(x + 7, h * 0.09)
        ctx.closePath()
        ctx.fill()
      }
      ctx.fillStyle = 'rgba(255,255,255,0.18)'
      for (let i = 0; i < n; i++) ctx.fillRect((i + 0.5) * (w / n) - 2, h * 0.1, 1.5, h * 0.9)
    },
    { repeat: [1, 1] },
  )
}

/** 철제 울타리 (창살은 알파 텍스처, 기둥/난간은 병합 메쉬) */
export function IronFence({ segs, height = 1.9, color = '#2f5a46', postColor = '#2a4f3e', colliderH = 2.6 }: { segs: FenceSeg[]; height?: number; color?: string; postColor?: string; colliderH?: number }) {
  const { prims, planes, boxes } = useMemo(() => {
    const prims: Prim[] = []
    const planes: { pos: THREE.Vector3; rotY: number; len: number }[] = []
    const boxes: LocalBox[] = []
    for (const s of segs) {
      const dx = s.b[0] - s.a[0]
      const dz = s.b[1] - s.a[1]
      const len = Math.hypot(dx, dz)
      const rotY = -Math.atan2(dz, dx)
      const n = Math.max(1, Math.round(len / 2.5))
      for (let i = 0; i <= n; i++) {
        const t = i / n
        prims.push(box([s.a[0] + dx * t, height / 2 + 0.05, s.a[1] + dz * t], [0.12, height + 0.1, 0.12], postColor))
        prims.push(box([s.a[0] + dx * t, height + 0.14, s.a[1] + dz * t], [0.17, 0.08, 0.17], postColor))
      }
      const mx = (s.a[0] + s.b[0]) / 2
      const mz = (s.a[1] + s.b[1]) / 2
      prims.push(box([mx, height * 0.92, mz], [len, 0.06, 0.06], postColor, { r: [0, rotY, 0] }))
      prims.push(box([mx, 0.18, mz], [len, 0.06, 0.06], postColor, { r: [0, rotY, 0] }))
      prims.push(box([mx, 0.06, mz], [len, 0.12, 0.18], '#b9b3a6', { r: [0, rotY, 0] }))
      planes.push({ pos: new THREE.Vector3(mx, height / 2 + 0.03, mz), rotY, len })
      const minX = Math.min(s.a[0], s.b[0]) - 0.1
      const maxX = Math.max(s.a[0], s.b[0]) + 0.1
      const minZ = Math.min(s.a[1], s.b[1]) - 0.1
      const maxZ = Math.max(s.a[1], s.b[1]) + 0.1
      boxes.push({ min: [minX, -0.5, minZ], max: [maxX, colliderH, maxZ], camera: false })
    }
    return { prims, planes, boxes }
  }, [segs, height, postColor, colliderH])
  useColliders(boxes)
  const tex = barTexture(color, `fencebars-${color}`)
  return (
    <>
      <Merged prims={prims} mat="metal" />
      {planes.map((pl, i) => (
        <FencePlane key={i} tex={tex} pos={pl.pos} rotY={pl.rotY} len={pl.len} h={height} />
      ))}
    </>
  )
}

function FencePlane({ tex, pos, rotY, len, h }: { tex: THREE.Texture; pos: THREE.Vector3; rotY: number; len: number; h: number }) {
  const mat = useMemo(() => {
    const t = tex.clone()
    t.wrapS = THREE.RepeatWrapping
    t.repeat.set(len / 0.6, 1)
    t.needsUpdate = true
    return texMat(t, { transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, metal: 0.3, rough: 0.5 })
  }, [tex, len])
  return (
    <mesh position={pos} rotation-y={rotY} material={mat} castShadow>
      <planeGeometry args={[len, h]} />
    </mesh>
  )
}

/** 그물망 텍스처 (방방장/축구 골대) */
export function netTexture(color = 'rgba(30,30,30,0.85)', key = 'net', cell = 16) {
  return canvasTex(key, 128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h)
    ctx.strokeStyle = color
    ctx.lineWidth = 2
    for (let i = 0; i <= w; i += cell) {
      ctx.beginPath()
      ctx.moveTo(i, 0)
      ctx.lineTo(i, h)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(0, i)
      ctx.lineTo(w, i)
      ctx.stroke()
    }
  })
}

export function NetPanel({ p, rotY = 0, w, h, color, cell = 0.12, keyName }: { p: [number, number, number]; rotY?: number; w: number; h: number; color?: string; cell?: number; keyName?: string }) {
  const mat = useMemo(() => {
    const t = netTexture(color, keyName ?? `net-${color}`).clone()
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(w / (cell * 8), h / (cell * 8))
    t.needsUpdate = true
    return texMat(t, { transparent: true, alphaTest: 0.3, side: THREE.DoubleSide })
  }, [w, h, color, cell, keyName])
  return (
    <mesh position={p} rotation-y={rotY} material={mat}>
      <planeGeometry args={[w, h]} />
    </mesh>
  )
}
