import * as THREE from 'three'

/**
 * 캔버스 기반 절차적 텍스처.
 * 한글 간판/가격표는 웹폰트(Jua, Do Hyeon, Black Han Sans, Nanum Pen Script)로 캔버스에 그린다.
 * 웹폰트는 글자 범위별로 나눠 로드되므로, 필요한 글자가 아직 없으면 로드 후 자동으로 다시 그린다.
 */
export type Painter = (ctx: CanvasRenderingContext2D, w: number, h: number) => void

interface Entry {
  tex: THREE.CanvasTexture
  canvas: HTMLCanvasElement
  paint: Painter
  usesText: boolean
}

const cache = new Map<string, Entry>()
let painting: Entry | null = null

export const FONTS = {
  jua: '"Jua"',
  dohyeon: '"Do Hyeon"',
  blackhan: '"Black Han Sans"',
  pen: '"Nanum Pen Script"',
  ui: '"Pretendard Variable", "Pretendard"',
} as const
export type FontKey = keyof typeof FONTS
const FALLBACK = '"Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif'

export interface TexOpts {
  repeat?: [number, number]
  aniso?: number
  nearest?: boolean
  noMips?: boolean
}

function repaint(e: Entry) {
  const ctx = e.canvas.getContext('2d')!
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, e.canvas.width, e.canvas.height)
  painting = e
  e.paint(ctx, e.canvas.width, e.canvas.height)
  painting = null
  e.tex.needsUpdate = true
}

export function canvasTex(key: string, w: number, h: number, paint: Painter, opts: TexOpts = {}): THREE.CanvasTexture {
  const hit = cache.get(key)
  if (hit) return hit.tex
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = opts.aniso ?? 4
  if (opts.repeat) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(opts.repeat[0], opts.repeat[1])
  }
  if (opts.nearest) {
    tex.magFilter = THREE.NearestFilter
  }
  if (opts.noMips) {
    tex.generateMipmaps = false
    tex.minFilter = THREE.LinearFilter
  }
  const e: Entry = { tex, canvas, paint, usesText: false }
  cache.set(key, e)
  repaint(e)
  return tex
}

/** 특정 텍스처(또는 전체 텍스트 텍스처)를 다시 그림 — 닉네임 반영 등 */
export function redrawTex(key?: string) {
  if (key) {
    const e = cache.get(key)
    if (e) repaint(e)
    return
  }
  cache.forEach((e) => e.usesText && repaint(e))
}

const requested = new Set<string>()
let redrawTimer: ReturnType<typeof setTimeout> | null = null
function scheduleRedraw() {
  if (redrawTimer) clearTimeout(redrawTimer)
  redrawTimer = setTimeout(() => {
    redrawTimer = null
    redrawTex()
  }, 80)
}

function ensureFont(spec: string, text: string) {
  try {
    if (document.fonts.check(spec, text)) return
  } catch {
    return
  }
  const k = spec + '|' + text
  if (requested.has(k)) return
  requested.add(k)
  document.fonts
    .load(spec, text)
    .then(() => scheduleRedraw())
    .catch(() => {})
}

export function fontSpec(font: FontKey, size: number, weight: string | number = 400) {
  return `${weight} ${Math.round(size)}px ${FONTS[font]}, ${FALLBACK}`
}

export interface TxtOpts {
  size: number
  font?: FontKey
  color?: string
  align?: CanvasTextAlign
  baseline?: CanvasTextBaseline
  maxW?: number
  weight?: string | number
  stroke?: string
  strokeW?: number
  shadow?: string
  shadowBlur?: number
  shadowOffset?: number
  rotate?: number
  letterSpacing?: number
  alpha?: number
}

/** 한글 텍스트 그리기 (폰트 자동 로드 + 최대 폭 맞춤) */
export function txt(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, o: TxtOpts) {
  if (painting) painting.usesText = true
  const font = o.font ?? 'jua'
  let size = o.size
  ctx.save()
  ctx.font = fontSpec(font, size, o.weight)
  ensureFont(fontSpec(font, 40, o.weight), text)
  const ls = o.letterSpacing ?? 0
  if (o.maxW) {
    let wMeasured = ctx.measureText(text).width + ls * Math.max(0, text.length - 1)
    while (wMeasured > o.maxW && size > 6) {
      size *= 0.94
      ctx.font = fontSpec(font, size, o.weight)
      wMeasured = ctx.measureText(text).width + ls * Math.max(0, text.length - 1)
    }
  }
  ctx.textAlign = o.align ?? 'center'
  ctx.textBaseline = o.baseline ?? 'middle'
  if (o.alpha !== undefined) ctx.globalAlpha = o.alpha
  ctx.translate(x, y)
  if (o.rotate) ctx.rotate(o.rotate)
  if (o.shadow) {
    ctx.shadowColor = o.shadow
    ctx.shadowBlur = o.shadowBlur ?? 0
    ctx.shadowOffsetX = o.shadowOffset ?? 0
    ctx.shadowOffsetY = o.shadowOffset ?? 0
  }
  const draw = (fn: (t: string, x: number, y: number) => void) => {
    if (!ls) {
      fn(text, 0, 0)
      return
    }
    // 자간 수동 처리
    const chars = [...text]
    const widths = chars.map((c) => ctx.measureText(c).width)
    const total = widths.reduce((a, b) => a + b, 0) + ls * (chars.length - 1)
    let cx = ctx.textAlign === 'center' ? -total / 2 : ctx.textAlign === 'right' || ctx.textAlign === 'end' ? -total : 0
    const prevAlign = ctx.textAlign
    ctx.textAlign = 'left'
    chars.forEach((c, i) => {
      fn(c, cx, 0)
      cx += widths[i] + ls
    })
    ctx.textAlign = prevAlign
  }
  if (o.stroke) {
    ctx.lineJoin = 'round'
    ctx.strokeStyle = o.stroke
    ctx.lineWidth = o.strokeW ?? size * 0.12
    draw((t, x2, y2) => ctx.strokeText(t, x2, y2))
    ctx.shadowColor = 'transparent'
  }
  ctx.fillStyle = o.color ?? '#222'
  draw((t, x2, y2) => ctx.fillText(t, x2, y2))
  ctx.restore()
}

/** 세로쓰기 */
export function vtxt(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, o: TxtOpts & { gap?: number }) {
  const chars = [...text]
  const gap = o.gap ?? o.size * 1.05
  const start = y - ((chars.length - 1) * gap) / 2
  chars.forEach((c, i) => txt(ctx, c, x, start + i * gap, o))
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

/** 오래된 간판 느낌: 얼룩/바램/긁힘 */
export function weather(ctx: CanvasRenderingContext2D, w: number, h: number, seed = 1, amount = 1) {
  let s = seed
  const r = () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
  ctx.save()
  for (let i = 0; i < 40 * amount; i++) {
    ctx.globalAlpha = 0.03 + r() * 0.05
    ctx.fillStyle = r() > 0.5 ? '#5a4630' : '#ffffff'
    const rr = (10 + r() * 60) * (w / 512)
    ctx.beginPath()
    ctx.ellipse(r() * w, r() * h, rr, rr * (0.4 + r()), r() * 3, 0, Math.PI * 2)
    ctx.fill()
  }
  // 아래로 흐른 녹물 자국
  for (let i = 0; i < 6 * amount; i++) {
    ctx.globalAlpha = 0.05 + r() * 0.06
    ctx.fillStyle = '#7a5a3a'
    const x = r() * w
    ctx.fillRect(x, h * (0.5 + r() * 0.3), 1 + r() * 3, h)
  }
  ctx.restore()
}

export function noiseFill(ctx: CanvasRenderingContext2D, w: number, h: number, base: string, colors: string[], count: number, sizeMin: number, sizeMax: number, seed: number, alpha = 0.5) {
  let s = seed
  const r = () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
  ctx.fillStyle = base
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < count; i++) {
    ctx.globalAlpha = alpha * (0.3 + r() * 0.7)
    ctx.fillStyle = colors[Math.floor(r() * colors.length)]
    const x = r() * w
    const y = r() * h
    const sz = sizeMin + r() * (sizeMax - sizeMin)
    ctx.beginPath()
    ctx.ellipse(x, y, sz, sz * (0.5 + r() * 0.5), r() * Math.PI, 0, Math.PI * 2)
    ctx.fill()
    // 타일링 이음새 보정
    if (x < sizeMax || y < sizeMax || x > w - sizeMax || y > h - sizeMax) {
      for (const [ox, oy] of [
        [w, 0],
        [-w, 0],
        [0, h],
        [0, -h],
      ]) {
        ctx.beginPath()
        ctx.ellipse(x + ox, y + oy, sz, sz * 0.7, 0, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }
  ctx.globalAlpha = 1
}

export function seeded(seed: number) {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}
