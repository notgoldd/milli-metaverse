import { box, type Prim } from '../../engine/geo'
import type { LocalBox } from '../../engine/place'

export interface Hole {
  a: number
  b: number
  y0: number
  y1: number
  /** 문이면 충돌체에서 제외 */
  door?: boolean
  kind?: 'window' | 'door' | 'none'
}

/**
 * 구멍(창문/문)이 뚫린 벽을 박스 조각들로 생성.
 * axis='x' → x 방향으로 뻗은 벽 (z 고정), axis='z' → z 방향 벽 (x 고정)
 */
export function wallWithHoles(opts: {
  axis: 'x' | 'z'
  at: number
  from: number
  to: number
  thick: number
  y0: number
  y1: number
  holes: Hole[]
  color: string
}): Prim[] {
  const { axis, at, from, to, thick, y0, y1, holes, color } = opts
  const xs = new Set<number>([from, to])
  holes.forEach((h) => {
    xs.add(Math.max(from, Math.min(to, h.a)))
    xs.add(Math.max(from, Math.min(to, h.b)))
  })
  const cuts = [...xs].sort((a, b) => a - b)
  const out: Prim[] = []
  for (let i = 0; i < cuts.length - 1; i++) {
    const a = cuts[i]
    const b = cuts[i + 1]
    if (b - a < 1e-4) continue
    const mid = (a + b) / 2
    const here = holes.filter((h) => h.a <= mid && h.b >= mid).sort((p, q) => p.y0 - q.y0)
    let y = y0
    const spans: [number, number][] = []
    for (const h of here) {
      if (h.y0 > y) spans.push([y, h.y0])
      y = Math.max(y, h.y1)
    }
    if (y < y1) spans.push([y, y1])
    for (const [sa, sb] of spans) {
      if (sb - sa < 1e-4) continue
      const len = b - a
      const cy = (sa + sb) / 2
      const hy = sb - sa
      if (axis === 'x') out.push(box([mid, cy, at], [len, hy, thick], color))
      else out.push(box([at, cy, mid], [thick, hy, len], color))
    }
  }
  return out
}

/** 벽 충돌체: 문 구멍만 비우고 나머지는 막음 */
export function wallColliders(opts: { axis: 'x' | 'z'; at: number; from: number; to: number; thick: number; y0: number; y1: number; holes: Hole[]; camera?: boolean; hideWith?: string }): LocalBox[] {
  const { axis, at, from, to, thick, y0, y1 } = opts
  const doors = opts.holes.filter((h) => h.door).sort((p, q) => p.a - q.a)
  const out: LocalBox[] = []
  let cur = from
  const push = (a: number, b: number, ya: number, yb: number) => {
    if (b - a < 1e-3) return
    if (axis === 'x') out.push({ min: [a, ya, at - thick / 2], max: [b, yb, at + thick / 2], camera: opts.camera ?? true, hideWith: opts.hideWith })
    else out.push({ min: [at - thick / 2, ya, a], max: [at + thick / 2, yb, b], camera: opts.camera ?? true, hideWith: opts.hideWith })
  }
  for (const d of doors) {
    push(cur, d.a, y0, y1)
    // 문 위 상인방
    push(d.a, d.b, d.y1, y1)
    cur = d.b
  }
  push(cur, to, y0, y1)
  return out
}

/** 알루미늄 창틀 + 유리 */
export function windowPrims(opts: {
  axis: 'x' | 'z'
  at: number
  a: number
  b: number
  y0: number
  y1: number
  frame?: string
  glass?: string
  panes?: number
  depth?: number
}): { frame: Prim[]; glass: Prim[] } {
  const { axis, at, a, b, y0, y1 } = opts
  const fc = opts.frame ?? '#d9dcda'
  const gc = opts.glass ?? '#a9d3dc'
  const panes = opts.panes ?? 2
  const t = 0.07
  const d = opts.depth ?? 0.12
  const frame: Prim[] = []
  const glass: Prim[] = []
  const w = b - a
  const h = y1 - y0
  const cx = (a + b) / 2
  const cy = (y0 + y1) / 2
  const B = (u: number, y: number, su: number, sy: number, sd: number, c: string, list: Prim[], off = 0) => {
    if (axis === 'x') list.push(box([u, y, at + off], [su, sy, sd], c))
    else list.push(box([at + off, y, u], [sd, sy, su], c))
  }
  B(cx, y1 - t / 2, w, t, d, fc, frame)
  B(cx, y0 + t / 2, w, t, d + 0.06, fc, frame)
  B(a + t / 2, cy, t, h, d, fc, frame)
  B(b - t / 2, cy, t, h, d, fc, frame)
  // 미서기 창 (앞뒤로 살짝 엇갈린 창짝)
  for (let i = 0; i < panes; i++) {
    const pa = a + (w / panes) * i
    const pb = pa + w / panes
    const off = (i % 2 ? 1 : -1) * 0.025
    B((pa + pb) / 2, cy, w / panes + 0.04, h - t * 2, 0.012, gc, glass, off)
    if (i > 0) B(pa, cy, 0.05, h - t * 2, 0.05, fc, frame, off)
  }
  // 중간 가로살
  B(cx, y0 + h * 0.62, w, 0.04, 0.05, fc, frame)
  return { frame, glass }
}
