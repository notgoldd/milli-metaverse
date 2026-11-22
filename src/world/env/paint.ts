import * as THREE from 'three'
import { canvasTex, noiseFill, roundRect, seeded, txt, weather, type FontKey, type Painter } from '../../engine/textures'

/* ───────────────────────── 바닥/벽 텍스처 ───────────────────────── */

export const groundTex = {
  grass: () =>
    canvasTex(
      'grass',
      512,
      512,
      (ctx, w, h) => {
        noiseFill(ctx, w, h, '#9cc867', ['#8ab857', '#a9d374', '#7fae4f', '#b5d982'], 900, 4, 22, 11, 0.55)
        const r = seeded(5)
        ctx.globalAlpha = 0.35
        for (let i = 0; i < 1600; i++) {
          ctx.strokeStyle = r() > 0.5 ? '#6f9e43' : '#c3e290'
          ctx.lineWidth = 1
          const x = r() * w
          const y = r() * h
          ctx.beginPath()
          ctx.moveTo(x, y)
          ctx.lineTo(x + (r() - 0.5) * 3, y - 3 - r() * 4)
          ctx.stroke()
        }
        ctx.globalAlpha = 1
      },
      { repeat: [70, 70], aniso: 8 },
    ),
  sand: () =>
    canvasTex(
      'sand',
      512,
      512,
      (ctx, w, h) => {
        noiseFill(ctx, w, h, '#d8b97f', ['#c9a66a', '#e6cc98', '#bf9a5c', '#ecd6aa', '#cfae74'], 1800, 2, 16, 21, 0.6)
        const r = seeded(9)
        for (let i = 0; i < 2600; i++) {
          ctx.fillStyle = r() > 0.5 ? 'rgba(120,90,50,0.35)' : 'rgba(255,250,235,0.5)'
          ctx.fillRect(r() * w, r() * h, 1.5, 1.5)
        }
      },
      { repeat: [26, 18], aniso: 8 },
    ),
  playSand: () =>
    canvasTex(
      'playsand',
      256,
      256,
      (ctx, w, h) => {
        noiseFill(ctx, w, h, '#e6cd9c', ['#d8bc86', '#f0dcb2', '#cdb07a'], 600, 2, 10, 31, 0.55)
      },
      { repeat: [8, 14], aniso: 8 },
    ),
  asphalt: () =>
    canvasTex(
      'asphalt',
      512,
      512,
      (ctx, w, h) => {
        noiseFill(ctx, w, h, '#5d5f63', ['#55575b', '#686a6e', '#4c4e52', '#73757a'], 1200, 1, 9, 41, 0.6)
        const r = seeded(44)
        for (let i = 0; i < 3000; i++) {
          ctx.fillStyle = r() > 0.6 ? 'rgba(200,200,200,0.25)' : 'rgba(30,30,30,0.3)'
          ctx.fillRect(r() * w, r() * h, 1.2, 1.2)
        }
        // 균열
        ctx.strokeStyle = 'rgba(40,40,40,0.35)'
        ctx.lineWidth = 1.2
        for (let i = 0; i < 5; i++) {
          let x = r() * w,
            y = r() * h
          ctx.beginPath()
          ctx.moveTo(x, y)
          for (let k = 0; k < 6; k++) {
            x += (r() - 0.5) * 40
            y += (r() - 0.5) * 40
            ctx.lineTo(x, y)
          }
          ctx.stroke()
        }
      },
      { repeat: [40, 2.4], aniso: 8 },
    ),
  /** 붉은/회색 보도블럭 */
  sidewalk: () =>
    canvasTex(
      'sidewalk',
      512,
      512,
      (ctx, w, h) => {
        ctx.fillStyle = '#8e857c'
        ctx.fillRect(0, 0, w, h)
        const r = seeded(77)
        const bw = 64,
          bh = 32
        for (let row = 0; row < h / bh; row++) {
          const off = row % 2 ? bw / 2 : 0
          for (let col = -1; col < w / bw + 1; col++) {
            const x = col * bw + off
            const y = row * bh
            const pattern = (row + Math.floor((col + 20) / 2)) % 6 === 0
            const base = pattern ? [181, 96, 77] : r() > 0.5 ? [176, 168, 157] : [166, 158, 148]
            const v = (r() - 0.5) * 18
            ctx.fillStyle = `rgb(${base[0] + v},${base[1] + v},${base[2] + v})`
            ctx.fillRect(x + 1.5, y + 1.5, bw - 3, bh - 3)
            ctx.fillStyle = 'rgba(255,255,255,0.06)'
            ctx.fillRect(x + 2, y + 2, bw - 4, 3)
          }
        }
      },
      { repeat: [60, 2], aniso: 8 },
    ),
  concrete: () =>
    canvasTex(
      'concrete',
      256,
      256,
      (ctx, w, h) => {
        noiseFill(ctx, w, h, '#c9c4ba', ['#bdb7ac', '#d6d1c7', '#b3ada2'], 300, 3, 24, 51, 0.35)
        ctx.strokeStyle = 'rgba(90,85,75,0.25)'
        ctx.lineWidth = 2
        ctx.strokeRect(0, 0, w, h)
      },
      { repeat: [16, 2], aniso: 8 },
    ),
  terrazzo: () =>
    canvasTex(
      'terrazzo',
      256,
      256,
      (ctx, w, h) => {
        noiseFill(ctx, w, h, '#c8ccc4', ['#9aa39a', '#e8e6df', '#7d8a85', '#b9a990', '#5f6b66'], 900, 1, 4, 61, 0.7)
        ctx.strokeStyle = 'rgba(80,80,70,0.35)'
        ctx.lineWidth = 2
        ctx.strokeRect(1, 1, w - 2, h - 2)
      },
      { repeat: [32, 2], aniso: 8 },
    ),
  wood: () =>
    canvasTex(
      'woodfloor',
      512,
      512,
      (ctx, w, h) => {
        const r = seeded(88)
        const ph = 32
        for (let y = 0; y < h; y += ph) {
          let x = -r() * 200
          while (x < w) {
            const len = 120 + r() * 160
            const v = (r() - 0.5) * 26
            ctx.fillStyle = `rgb(${176 + v},${124 + v * 0.8},${78 + v * 0.6})`
            ctx.fillRect(x, y, len, ph)
            ctx.strokeStyle = 'rgba(70,40,20,0.35)'
            ctx.lineWidth = 2
            ctx.strokeRect(x, y, len, ph)
            ctx.globalAlpha = 0.12
            for (let k = 0; k < 4; k++) {
              ctx.strokeStyle = '#5a3418'
              ctx.beginPath()
              const yy = y + 5 + r() * (ph - 10)
              ctx.moveTo(x, yy)
              ctx.bezierCurveTo(x + len * 0.3, yy + 3, x + len * 0.6, yy - 3, x + len, yy)
              ctx.stroke()
            }
            ctx.globalAlpha = 1
            x += len
          }
        }
      },
      { repeat: [3, 3], aniso: 8 },
    ),
  turf: () =>
    canvasTex(
      'turf',
      256,
      256,
      (ctx, w, h) => {
        noiseFill(ctx, w, h, '#5fb85a', ['#57ad52', '#69c363', '#4fa24b'], 600, 1, 5, 71, 0.6)
        ctx.fillStyle = 'rgba(255,255,255,0.05)'
        ctx.fillRect(0, 0, w / 2, h)
      },
      { repeat: [6, 5], aniso: 8 },
    ),
}

/** 단색이 아닌 벽/면용: 미세한 얼룩 */
export const wallTex = {
  beige: () =>
    canvasTex(
      'wall-beige',
      256,
      256,
      (ctx, w, h) => {
        noiseFill(ctx, w, h, '#f1e2c4', ['#e8d6b3', '#f6ead2', '#e2cfa9'], 220, 6, 40, 81, 0.25)
      },
      { repeat: [8, 3] },
    ),
}

/* ───────────────────────── 간판 페인터 ───────────────────────── */

export interface SignboardOpts {
  text: string
  sub?: string
  bg: string
  fg: string
  font?: FontKey
  subFont?: FontKey
  border?: string
  borderW?: number
  stroke?: string
  accent?: string
  seed?: number
  weatherAmt?: number
  align?: 'center' | 'left'
  icon?: (ctx: CanvasRenderingContext2D, x: number, y: number, s: number) => void
  textScale?: number
  letterSpacing?: number
  subColor?: string
  gradient?: [string, string]
}

/** 옛날 상가 간판 */
export function signboard(o: SignboardOpts): Painter {
  return (ctx, w, h) => {
    if (o.gradient) {
      const g = ctx.createLinearGradient(0, 0, 0, h)
      g.addColorStop(0, o.gradient[0])
      g.addColorStop(1, o.gradient[1])
      ctx.fillStyle = g
    } else ctx.fillStyle = o.bg
    ctx.fillRect(0, 0, w, h)
    if (o.accent) {
      ctx.fillStyle = o.accent
      ctx.fillRect(0, h * 0.86, w, h * 0.14)
      ctx.fillRect(0, 0, w, h * 0.06)
    }
    if (o.border) {
      ctx.strokeStyle = o.border
      ctx.lineWidth = o.borderW ?? h * 0.06
      ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, w - ctx.lineWidth, h - ctx.lineWidth)
    }
    const hasSub = !!o.sub
    const mainY = hasSub ? h * 0.42 : h * 0.52
    const iconW = o.icon ? h * 0.9 : 0
    const cx = o.align === 'left' ? h * 0.3 + iconW : w / 2 + iconW / 2
    if (o.icon) o.icon(ctx, o.align === 'left' ? h * 0.25 : w / 2 - (Math.min(w * 0.75, w) / 2) * 0.9, mainY, h * 0.62)
    txt(ctx, o.text, cx, mainY, {
      size: h * (hasSub ? 0.56 : 0.68) * (o.textScale ?? 1),
      font: o.font ?? 'blackhan',
      color: o.fg,
      maxW: w * 0.86 - iconW,
      align: o.align === 'left' ? 'left' : 'center',
      stroke: o.stroke,
      strokeW: h * 0.05,
      letterSpacing: o.letterSpacing,
    })
    if (o.sub)
      txt(ctx, o.sub, o.align === 'left' ? cx : w / 2, h * 0.8, {
        size: h * 0.2,
        font: o.subFont ?? 'dohyeon',
        color: o.subColor ?? o.fg,
        maxW: w * 0.9,
        align: o.align === 'left' ? 'left' : 'center',
      })
    weather(ctx, w, h, o.seed ?? 3, o.weatherAmt ?? 1)
  }
}

/** 손글씨 가격표 (흰 종이 + 매직) */
export function priceTag(lines: { t: string; c?: string; s?: number }[], opts: { bg?: string; tape?: boolean; border?: string; seed?: number } = {}): Painter {
  return (ctx, w, h) => {
    ctx.fillStyle = opts.bg ?? '#fffdf4'
    ctx.fillRect(0, 0, w, h)
    if (opts.border) {
      ctx.strokeStyle = opts.border
      ctx.lineWidth = Math.max(3, w * 0.02)
      ctx.strokeRect(4, 4, w - 8, h - 8)
    }
    const total = lines.reduce((a, l) => a + (l.s ?? 1), 0)
    let y = h * 0.08
    const unit = (h * 0.84) / total
    lines.forEach((l, i) => {
      const lh = unit * (l.s ?? 1)
      txt(ctx, l.t, w / 2, y + lh / 2, { size: lh * 0.82, font: 'pen', color: l.c ?? (i === 0 ? '#1d3fbf' : '#d42222'), maxW: w * 0.9 })
      y += lh
    })
    if (opts.tape) {
      ctx.fillStyle = 'rgba(255,240,180,0.7)'
      ctx.fillRect(w * 0.35, 0, w * 0.3, h * 0.1)
    }
    weather(ctx, w, h, opts.seed ?? 7, 0.4)
  }
}

/* ───────────────────────── 태극기 ───────────────────────── */
export function paintTaegukgi(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#fbfbf8'
  ctx.fillRect(0, 0, w, h)
  const cx = w / 2,
    cy = h / 2
  const R = h * 0.25
  ctx.save()
  ctx.translate(cx, cy)
  const ang = Math.atan2(2, 3)
  ctx.rotate(ang)
  // 태극 (위 빨강, 아래 파랑)
  ctx.fillStyle = '#cd2e3a'
  ctx.beginPath()
  ctx.arc(0, 0, R, Math.PI, 0)
  ctx.fill()
  ctx.fillStyle = '#0047a0'
  ctx.beginPath()
  ctx.arc(0, 0, R, 0, Math.PI)
  ctx.fill()
  ctx.fillStyle = '#cd2e3a'
  ctx.beginPath()
  ctx.arc(-R / 2, 0, R / 2, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#0047a0'
  ctx.beginPath()
  ctx.arc(R / 2, 0, R / 2, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
  // 4괘 (건곤감리)
  const bar = (x: number, y: number, rot: number, pattern: number[][]) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.fillStyle = '#111'
    const bw = h * 0.25,
      bh = h * 0.0417,
      gap = h * 0.0208
    pattern.forEach((row, i) => {
      const yy = (i - 1) * (bh + gap) - bh / 2
      if (row.length === 1) ctx.fillRect(-bw / 2, yy, bw, bh)
      else {
        const half = (bw - gap) / 2
        ctx.fillRect(-bw / 2, yy, half, bh)
        ctx.fillRect(gap / 2, yy, half, bh)
      }
    })
    ctx.restore()
  }
  const d = h * 0.25 + h * 0.25 * 0.5 + h * 0.125
  const ux = Math.cos(ang),
    uy = Math.sin(ang)
  bar(cx - ux * d, cy - uy * d, ang + Math.PI / 2, [[1], [1], [1]]) // 건
  bar(cx + ux * d, cy + uy * d, ang + Math.PI / 2, [[1, 1], [1, 1], [1, 1]]) // 곤
  bar(cx + uy * d, cy - ux * d, -ang + Math.PI / 2 + Math.PI, [[1, 1], [1], [1, 1]]) // 감
  bar(cx - uy * d, cy + ux * d, -ang + Math.PI / 2 + Math.PI, [[1], [1, 1], [1]]) // 리
}

/* ───────────────────────── 기타 공용 페인터 ───────────────────────── */

export function paintClockFace(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const cx = w / 2,
    cy = h / 2,
    R = w * 0.48
  ctx.fillStyle = '#fbfaf5'
  ctx.beginPath()
  ctx.arc(cx, cy, R, 0, Math.PI * 2)
  ctx.fill()
  ctx.lineWidth = w * 0.035
  ctx.strokeStyle = '#2b2b2b'
  ctx.stroke()
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2
    const big = i % 5 === 0
    ctx.strokeStyle = '#333'
    ctx.lineWidth = big ? w * 0.014 : w * 0.006
    ctx.beginPath()
    ctx.moveTo(cx + Math.sin(a) * R * (big ? 0.8 : 0.87), cy - Math.cos(a) * R * (big ? 0.8 : 0.87))
    ctx.lineTo(cx + Math.sin(a) * R * 0.92, cy - Math.cos(a) * R * 0.92)
    ctx.stroke()
  }
  for (let i = 1; i <= 12; i++) {
    const a = (i / 12) * Math.PI * 2
    txt(ctx, String(i), cx + Math.sin(a) * R * 0.66, cy - Math.cos(a) * R * 0.66 + w * 0.01, { size: w * 0.11, font: 'dohyeon', color: '#222' })
  }
  txt(ctx, '밀리시계', cx, cy + R * 0.38, { size: w * 0.05, font: 'dohyeon', color: '#9a8f7a' })
}

export function setRepeat(tex: THREE.Texture, x: number, y: number) {
  const t = tex.clone()
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(x, y)
  t.needsUpdate = true
  return t
}

/** 책 아이콘 (밀리 엠블럼) */
export function bookIcon(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color = '#2b2118', bg = '#ffd43b') {
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = bg
  ctx.beginPath()
  ctx.arc(0, 0, s / 2, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = color
  const b = s * 0.26
  roundRect(ctx, -b * 1.05, -b * 0.75, b, b * 1.5, b * 0.12)
  ctx.fill()
  ctx.globalAlpha = 0.75
  roundRect(ctx, b * 0.05, -b * 0.75, b, b * 1.5, b * 0.12)
  ctx.fill()
  ctx.restore()
}
