import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { LocalBox, V3 } from './place'

/**
 * "Prim" = 위치/크기/회전/색을 가진 기본 도형.
 * 수많은 소품을 Prim 배열로 기술하고 하나의 지오메트리(버텍스 컬러)로 병합해서
 * 드로우콜을 최소화한다 → 맥북 브라우저에서도 가볍게.
 */
const baseCache = new Map<string, THREE.BufferGeometry>()
function cached(key: string, make: () => THREE.BufferGeometry) {
  let g = baseCache.get(key)
  if (!g) {
    g = make()
    baseCache.set(key, g)
  }
  return g
}

export const G = {
  box: () => cached('box', () => new THREE.BoxGeometry(1, 1, 1)),
  cyl: (seg = 12, top = 0.5, bottom = 0.5) =>
    cached(`cyl${seg}_${top}_${bottom}`, () => new THREE.CylinderGeometry(top, bottom, 1, seg)),
  sph: (w = 14, h = 10) => cached(`sph${w}_${h}`, () => new THREE.SphereGeometry(0.5, w, h)),
  hemi: (w = 14, h = 7) => cached(`hemi${w}_${h}`, () => new THREE.SphereGeometry(0.5, w, h, 0, Math.PI * 2, 0, Math.PI / 2)),
  cap: (w: number, h: number, thetaLen: number) =>
    cached(`cap${w}_${h}_${thetaLen}`, () => new THREE.SphereGeometry(0.5, w, h, 0, Math.PI * 2, 0, thetaLen)),
  cone: (seg = 10) => cached(`cone${seg}`, () => new THREE.ConeGeometry(0.5, 1, seg)),
  ico: (detail = 0) => cached(`ico${detail}`, () => new THREE.IcosahedronGeometry(0.5, detail)),
  dodeca: () => cached('dodeca', () => new THREE.DodecahedronGeometry(0.5, 0)),
  torus: (tube = 0.2, rs = 8, ts = 18, arc = Math.PI * 2) =>
    cached(`torus${tube}_${rs}_${ts}_${arc}`, () => new THREE.TorusGeometry(0.5, tube, rs, ts, arc)),
  capsule: (rad = 0.5, len = 1, cs = 4, rs = 10) =>
    cached(`capsule${rad}_${len}_${cs}_${rs}`, () => new THREE.CapsuleGeometry(rad, len, cs, rs)),
  plane: () => cached('plane', () => new THREE.PlaneGeometry(1, 1)),
  wedge: () =>
    cached('wedge', () => {
      // 삼각기둥 (x 방향으로 경사) — 경사로/지붕
      const s = new THREE.Shape()
      s.moveTo(-0.5, -0.5)
      s.lineTo(0.5, -0.5)
      s.lineTo(-0.5, 0.5)
      s.lineTo(-0.5, -0.5)
      const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false })
      g.translate(0, 0, -0.5)
      return g
    }),
  tri: () => cached('tri', () => new THREE.CylinderGeometry(0.5, 0.5, 1, 3)),
}

export interface ColOpts extends Omit<LocalBox, 'min' | 'max'> {
  /** 시각 크기와 다른 충돌 높이를 쓰고 싶을 때 */
  minY?: number
  maxY?: number
  grow?: number
}

export interface Prim {
  geo: THREE.BufferGeometry
  p: V3
  s: V3
  r?: V3
  c: string
  col?: boolean | ColOpts
  /** 색상 흔들기 (0~0.2) */
  j?: number
}

type PO = Partial<Omit<Prim, 'geo' | 'p' | 's' | 'c'>>

export const box = (p: V3, s: V3, c: string, o: PO = {}): Prim => ({ geo: G.box(), p, s, c, ...o })
/** d = 지름 */
export const cyl = (p: V3, d: number, h: number, c: string, o: PO & { seg?: number; taper?: number } = {}): Prim => {
  const { seg, taper, ...rest } = o
  return { geo: taper !== undefined ? G.cyl(seg ?? 12, 0.5 * taper, 0.5) : G.cyl(seg ?? 12), p, s: [d, h, d], c, ...rest }
}
export const sph = (p: V3, s: number | V3, c: string, o: PO & { w?: number; h?: number } = {}): Prim => {
  const { w, h, ...rest } = o
  return { geo: G.sph(w ?? 12, h ?? 8), p, s: typeof s === 'number' ? [s, s, s] : s, c, ...rest }
}
export const cone = (p: V3, d: number, h: number, c: string, o: PO & { seg?: number } = {}): Prim => {
  const { seg, ...rest } = o
  return { geo: G.cone(seg ?? 10), p, s: [d, h, d], c, ...rest }
}
export const ico = (p: V3, s: number | V3, c: string, o: PO & { detail?: number } = {}): Prim => {
  const { detail, ...rest } = o
  return { geo: G.ico(detail ?? 0), p, s: typeof s === 'number' ? [s, s, s] : s, c, ...rest }
}
export const custom = (geo: THREE.BufferGeometry, p: V3, s: V3, c: string, o: PO = {}): Prim => ({ geo, p, s, c, ...o })

/** 두 점 사이를 잇는 막대(원기둥) — 철봉/정글짐/전선 등 */
export function rod(a: V3, b: V3, d: number, c: string, seg = 6): Prim {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const dz = b[2] - a[2]
  const len = Math.sqrt(dx * dx + dy * dy + dz * dz)
  const dir = new THREE.Vector3(dx, dy, dz).normalize()
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)
  const e = new THREE.Euler().setFromQuaternion(q)
  return {
    geo: G.cyl(seg),
    p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
    s: [d, len, d],
    r: [e.x, e.y, e.z],
    c,
  }
}

/** 처진 전선 (현수선 근사) */
export function sagWire(a: V3, b: V3, sag: number, d: number, c: string, segs = 8): Prim[] {
  const pts: V3[] = []
  for (let i = 0; i <= segs; i++) {
    const t = i / segs
    pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t])
  }
  const out: Prim[] = []
  for (let i = 0; i < segs; i++) out.push(rod(pts[i], pts[i + 1], d, c, 4))
  return out
}

const _m = new THREE.Matrix4()
const _q = new THREE.Quaternion()
const _e = new THREE.Euler()
const _v = new THREE.Vector3()
const _s = new THREE.Vector3()
const _c = new THREE.Color()

export function primMatrix(pr: Prim, out = _m) {
  _e.set(pr.r?.[0] ?? 0, pr.r?.[1] ?? 0, pr.r?.[2] ?? 0)
  _q.setFromEuler(_e)
  return out.compose(_v.set(pr.p[0], pr.p[1], pr.p[2]), _q, _s.set(pr.s[0], pr.s[1], pr.s[2]))
}

function hashStr(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

const ATTRS = ['position', 'normal', 'uv']
export function mergePrims(prims: Prim[]): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  let seed = 1
  for (const pr of prims) {
    const g = pr.geo.index ? pr.geo.toNonIndexed() : pr.geo.clone()
    for (const k of Object.keys(g.attributes)) if (!ATTRS.includes(k)) g.deleteAttribute(k)
    const n = g.attributes.position.count
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2))
    if (!g.attributes.normal) g.computeVertexNormals()
    g.applyMatrix4(primMatrix(pr))
    _c.set(pr.c)
    if (pr.j) {
      seed = (hashStr(pr.c) + Math.floor(pr.p[0] * 131 + pr.p[2] * 71 + pr.p[1] * 17)) >>> 0
      const rnd = ((seed % 1000) / 1000 - 0.5) * 2 * pr.j
      _c.offsetHSL(0, 0, rnd * 0.5)
      _c.r = Math.max(0, _c.r * (1 + rnd))
      _c.g = Math.max(0, _c.g * (1 + rnd))
      _c.b = Math.max(0, _c.b * (1 + rnd))
    }
    const arr = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      arr[i * 3] = _c.r
      arr[i * 3 + 1] = _c.g
      arr[i * 3 + 2] = _c.b
    }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3))
    parts.push(g)
  }
  if (parts.length === 0) return new THREE.BufferGeometry()
  const merged = mergeGeometries(parts, false)!
  parts.forEach((p) => p.dispose())
  merged.computeBoundingSphere()
  merged.computeBoundingBox()
  return merged
}

const corners: V3[] = []
for (const x of [-0.5, 0.5]) for (const y of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) corners.push([x, y, z])

/** Prim → 로컬 AABB (회전 포함 보수적) */
export function primLocalBox(pr: Prim): LocalBox {
  const m = primMatrix(pr, new THREE.Matrix4())
  const bb = pr.geo.boundingBox ?? (pr.geo.computeBoundingBox(), pr.geo.boundingBox!)
  const min: V3 = [Infinity, Infinity, Infinity]
  const max: V3 = [-Infinity, -Infinity, -Infinity]
  for (const c of corners) {
    _v.set(c[0] < 0 ? bb.min.x : bb.max.x, c[1] < 0 ? bb.min.y : bb.max.y, c[2] < 0 ? bb.min.z : bb.max.z).applyMatrix4(m)
    min[0] = Math.min(min[0], _v.x)
    min[1] = Math.min(min[1], _v.y)
    min[2] = Math.min(min[2], _v.z)
    max[0] = Math.max(max[0], _v.x)
    max[1] = Math.max(max[1], _v.y)
    max[2] = Math.max(max[2], _v.z)
  }
  const o: ColOpts = typeof pr.col === 'object' ? pr.col : {}
  const grow = o.grow ?? 0
  const { minY, maxY, grow: _g, ...flags } = o
  return {
    min: [min[0] - grow, minY ?? min[1], min[2] - grow],
    max: [max[0] + grow, maxY ?? max[1], max[2] + grow],
    ...flags,
  }
}

/** 시드 고정 난수 */
export function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
