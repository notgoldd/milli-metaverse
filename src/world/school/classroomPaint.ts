import { roundRect, seeded, txt, vtxt, weather } from '../../engine/textures'
import type { ClassTheme } from '../../game/layout'
import { useGame } from '../../game/store'

export const THEME = {
  magic: { name: '마법천자문반', no: 1, accent: '#d6402f', accent2: '#f2b632', curtain: '#e8b44a', motto: '한 글자 한 글자가 마법이 된다', book: '마법천자문' },
  why: { name: 'Why?반', no: 2, accent: '#2f7de1', accent2: '#35c0a8', curtain: '#8fc3e8', motto: '궁금하면 물어보자, 왜?', book: 'Why?' },
  survival: { name: '살아남기반', no: 3, accent: '#e8792f', accent2: '#6a9c3a', curtain: '#c9b27a', motto: '어떤 상황에서도 살아남자!', book: '살아남기' },
} as const

const DAYS = ['일', '월', '화', '수', '목', '금', '토']

function nick() {
  return useGame.getState().profile.nickname || '동창'
}

function chalkBoard(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const g = ctx.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#2f5a44')
  g.addColorStop(1, '#294f3c')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
  // 지우개 자국
  const r = seeded(3)
  for (let i = 0; i < 14; i++) {
    ctx.globalAlpha = 0.05 + r() * 0.05
    ctx.fillStyle = '#e8efe8'
    ctx.beginPath()
    ctx.ellipse(r() * w, r() * h, 60 + r() * 120, 20 + r() * 30, r() * 0.4, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

const chalk = (c = '#f4f6f0') => ({ font: 'pen' as const, color: c })

export function paintBlackboard(theme: ClassTheme) {
  return (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    chalkBoard(ctx, w, h)
    const T = THEME[theme]
    const d = new Date()
    // 오른쪽 날짜/주번
    vtxt(ctx, `${d.getMonth() + 1}월 ${d.getDate()}일`, w - h * 0.12, h * 0.36, { size: h * 0.09, ...chalk(), gap: h * 0.085 })
    vtxt(ctx, `${DAYS[d.getDay()]}요일`, w - h * 0.24, h * 0.28, { size: h * 0.09, ...chalk(), gap: h * 0.085 })
    txt(ctx, '주번', w - h * 0.18, h * 0.72, { size: h * 0.08, ...chalk('#ffe27a') })
    txt(ctx, nick(), w - h * 0.18, h * 0.84, { size: h * 0.09, ...chalk('#ffe27a'), maxW: h * 0.3 })
    ctx.strokeStyle = 'rgba(240,240,230,0.5)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(w - h * 0.36, h * 0.08)
    ctx.lineTo(w - h * 0.36, h * 0.92)
    ctx.stroke()
    // 왼쪽 상단
    txt(ctx, `6학년 ${T.no}반 · ${T.name}`, h * 0.1, h * 0.12, { size: h * 0.085, ...chalk('#bfe6ff'), align: 'left' })
    const cx = (w - h * 0.36) / 2
    if (theme === 'magic') {
      txt(ctx, '오늘의 한자 마법', cx, h * 0.27, { size: h * 0.12, ...chalk('#ffe27a') })
      const hz: [string, string][] = [
        ['火', '불 화'],
        ['水', '물 수'],
        ['木', '나무 목'],
        ['風', '바람 풍'],
      ]
      hz.forEach(([c, m], i) => {
        const x = cx + (i - 1.5) * h * 0.55
        txt(ctx, c, x, h * 0.5, { size: h * 0.24, font: 'blackhan', color: ['#ff9b8a', '#9fd8ff', '#b7f0a0', '#e9e4ff'][i] })
        txt(ctx, m, x, h * 0.68, { size: h * 0.075, ...chalk() })
      })
      txt(ctx, '"한자는 외우는 게 아니라 외치는 것!"', cx, h * 0.84, { size: h * 0.08, ...chalk() })
    } else if (theme === 'why') {
      txt(ctx, '왜? 왜? 왜?', cx, h * 0.27, { size: h * 0.15, ...chalk('#ffe27a') })
      txt(ctx, 'Q. 하늘은 왜 파랄까?', cx - h * 0.25, h * 0.48, { size: h * 0.09, ...chalk(), align: 'center' })
      txt(ctx, 'Q. 공룡은 왜 사라졌을까?', cx - h * 0.25, h * 0.62, { size: h * 0.09, ...chalk(), align: 'center' })
      // 로켓 낙서
      ctx.strokeStyle = '#f4f6f0'
      ctx.lineWidth = 4
      const rx = cx + h * 0.75,
        ry = h * 0.55
      ctx.beginPath()
      ctx.moveTo(rx, ry - h * 0.18)
      ctx.quadraticCurveTo(rx + h * 0.08, ry - h * 0.05, rx + h * 0.06, ry + h * 0.1)
      ctx.lineTo(rx - h * 0.06, ry + h * 0.1)
      ctx.quadraticCurveTo(rx - h * 0.08, ry - h * 0.05, rx, ry - h * 0.18)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(rx, ry - h * 0.03, h * 0.025, 0, Math.PI * 2)
      ctx.stroke()
      ctx.strokeStyle = '#ffb27a'
      ctx.beginPath()
      ctx.moveTo(rx - h * 0.03, ry + h * 0.12)
      ctx.lineTo(rx, ry + h * 0.2)
      ctx.lineTo(rx + h * 0.03, ry + h * 0.12)
      ctx.stroke()
      txt(ctx, '궁금한 건 절대 못 참아!', cx, h * 0.84, { size: h * 0.08, ...chalk() })
    } else {
      txt(ctx, '살아남기 수칙', cx, h * 0.25, { size: h * 0.13, ...chalk('#ffe27a') })
      const rules = ['1. 당황하지 말고 침착하게', '2. 마실 물부터 확보!', '3. 구조 신호를 보내자 SOS']
      rules.forEach((t, i) => txt(ctx, t, cx - h * 0.3, h * (0.45 + i * 0.13), { size: h * 0.085, ...chalk(), align: 'center' }))
      // 야자수 낙서
      ctx.strokeStyle = '#b7f0a0'
      ctx.lineWidth = 4
      const px = cx + h * 0.8,
        py = h * 0.75
      ctx.beginPath()
      ctx.moveTo(px, py)
      ctx.quadraticCurveTo(px + h * 0.05, py - h * 0.2, px - h * 0.02, py - h * 0.38)
      ctx.stroke()
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i - 2) * 0.6
        ctx.beginPath()
        ctx.moveTo(px - h * 0.02, py - h * 0.38)
        ctx.quadraticCurveTo(px - h * 0.02 + Math.cos(a) * h * 0.12, py - h * 0.38 + Math.sin(a) * h * 0.08 - h * 0.04, px - h * 0.02 + Math.cos(a) * h * 0.2, py - h * 0.38 + Math.sin(a) * h * 0.12 + h * 0.06)
        ctx.stroke()
      }
      txt(ctx, '정글에서도 살아남을 수 있어!', cx, h * 0.88, { size: h * 0.075, ...chalk() })
    }
    txt(ctx, `♥ 15년 만의 동창회 ♥  어서 와, ${nick()}!`, h * 0.1, h * 0.93, { size: h * 0.065, ...chalk('#ffc6d9'), align: 'left' })
  }
}

export function paintTimetable(theme: ClassTheme) {
  return (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.fillStyle = '#fffaf0'
    ctx.fillRect(0, 0, w, h)
    const T = THEME[theme]
    ctx.fillStyle = T.accent
    ctx.fillRect(0, 0, w, h * 0.16)
    txt(ctx, '시 간 표', w / 2, h * 0.085, { size: h * 0.1, font: 'jua', color: '#fff' })
    const days = ['월', '화', '수', '목', '금']
    const subj: string[][] = [
      ['국어', '수학', '사회', '과학', '체육'],
      ['수학', '국어', '음악', '국어', '미술'],
      ['도덕', '과학', '수학', '체육', '미술'],
      ['체육', '영어', '국어', '실과', '수학'],
      [T.book, '사회', '창체', T.book, '국어'],
      ['과학', T.book, '', '음악', ''],
    ]
    const gx = w * 0.12,
      gy = h * 0.2,
      cw = (w - gx - w * 0.03) / 5,
      ch = (h - gy - h * 0.04) / 7
    ctx.strokeStyle = '#c8bfa8'
    ctx.lineWidth = 2
    days.forEach((d, i) => txt(ctx, d, gx + cw * (i + 0.5), gy + ch * 0.5, { size: ch * 0.55, font: 'jua', color: '#555' }))
    for (let r = 0; r < 6; r++) {
      txt(ctx, `${r + 1}`, gx * 0.55, gy + ch * (r + 1.5), { size: ch * 0.5, font: 'jua', color: '#777' })
      for (let c = 0; c < 5; c++) {
        const s = subj[r][c]
        const special = s === T.book
        if (special) {
          ctx.fillStyle = T.accent2 + '55'
          ctx.fillRect(gx + cw * c + 2, gy + ch * (r + 1) + 2, cw - 4, ch - 4)
        }
        ctx.strokeRect(gx + cw * c, gy + ch * (r + 1), cw, ch)
        if (s) txt(ctx, s, gx + cw * (c + 0.5), gy + ch * (r + 1.5), { size: ch * 0.48, font: 'pen', color: special ? '#b3261e' : '#333', maxW: cw * 0.9 })
      }
    }
    weather(ctx, w, h, 4, 0.3)
  }
}

export function paintBulletin(theme: ClassTheme) {
  return (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    // 코르크
    ctx.fillStyle = '#c79a62'
    ctx.fillRect(0, 0, w, h)
    const r = seeded(theme.length * 7)
    for (let i = 0; i < 3000; i++) {
      ctx.fillStyle = r() > 0.5 ? 'rgba(120,80,40,0.25)' : 'rgba(240,210,160,0.25)'
      ctx.fillRect(r() * w, r() * h, 2, 2)
    }
    // 테두리 (색종이)
    const T = THEME[theme]
    const bw = h * 0.06
    ctx.fillStyle = T.accent2
    ctx.fillRect(0, 0, w, bw)
    ctx.fillRect(0, h - bw, w, bw)
    ctx.fillRect(0, 0, bw, h)
    ctx.fillRect(w - bw, 0, bw, h)
    for (let x = 0; x < w; x += bw * 2) {
      ctx.fillStyle = T.accent
      ctx.beginPath()
      ctx.arc(x + bw, bw, bw * 0.5, 0, Math.PI)
      ctx.fill()
    }
    // 게시물들
    const card = (x: number, y: number, cw: number, chh: number, bg: string, rot: number, draw: (cx: number, cy: number) => void) => {
      ctx.save()
      ctx.translate(x + cw / 2, y + chh / 2)
      ctx.rotate(rot)
      ctx.fillStyle = 'rgba(0,0,0,0.18)'
      ctx.fillRect(-cw / 2 + 4, -chh / 2 + 5, cw, chh)
      ctx.fillStyle = bg
      ctx.fillRect(-cw / 2, -chh / 2, cw, chh)
      draw(0, 0)
      ctx.fillStyle = '#e33'
      ctx.beginPath()
      ctx.arc(0, -chh / 2 + 8, 6, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
    card(w * 0.03, h * 0.12, w * 0.22, h * 0.7, '#fffdf0', -0.02, () => {
      txt(ctx, '급 훈', 0, -h * 0.22, { size: h * 0.09, font: 'jua', color: T.accent })
      const words = T.motto.split(' ')
      const half = Math.ceil(words.length / 2)
      txt(ctx, words.slice(0, half).join(' '), 0, -h * 0.02, { size: h * 0.075, font: 'pen', color: '#333', maxW: w * 0.2 })
      txt(ctx, words.slice(half).join(' '), 0, h * 0.1, { size: h * 0.075, font: 'pen', color: '#333', maxW: w * 0.2 })
    })
    card(w * 0.28, h * 0.1, w * 0.2, h * 0.42, '#ffffff', 0.03, () => {
      txt(ctx, '이달의 독서왕', 0, -h * 0.12, { size: h * 0.06, font: 'jua', color: '#c0392b' })
      txt(ctx, '👑 ' + nick(), 0, h * 0.02, { size: h * 0.075, font: 'jua', color: '#333', maxW: w * 0.18 })
      txt(ctx, `${T.book} 전권 완독!`, 0, h * 0.13, { size: h * 0.045, font: 'pen', color: '#555', maxW: w * 0.18 })
    })
    card(w * 0.28, h * 0.56, w * 0.2, h * 0.32, '#e6f4ff', -0.04, () => {
      txt(ctx, '알림장', 0, -h * 0.08, { size: h * 0.055, font: 'jua', color: '#2563eb' })
      txt(ctx, '준비물: 추억 한 가득', 0, h * 0.04, { size: h * 0.045, font: 'pen', color: '#333', maxW: w * 0.18 })
    })
    // 그림들
    const pics = ['#ffe4e1', '#e8ffe1', '#fff7d6', '#e6e9ff']
    for (let i = 0; i < 4; i++) {
      const x = w * (0.51 + (i % 2) * 0.24)
      const y = h * (0.1 + Math.floor(i / 2) * 0.44)
      card(x, y, w * 0.21, h * 0.38, pics[i], (r() - 0.5) * 0.1, () => {
        ctx.lineWidth = 4
        if (theme === 'magic') {
          ctx.fillStyle = ['#e74c3c', '#3498db', '#27ae60', '#f39c12'][i]
          txt(ctx, ['火', '水', '木', '金'][i], 0, -h * 0.02, { size: h * 0.2, font: 'blackhan', color: ['#e74c3c', '#3498db', '#27ae60', '#d99a12'][i] })
        } else if (theme === 'why') {
          const c = ['#f39c12', '#3498db', '#e74c3c', '#9b59b6'][i]
          ctx.fillStyle = c
          ctx.beginPath()
          ctx.arc(0, -h * 0.02, h * 0.09, 0, Math.PI * 2)
          ctx.fill()
          if (i === 3) {
            ctx.strokeStyle = '#b07ad6'
            ctx.beginPath()
            ctx.ellipse(0, -h * 0.02, h * 0.15, h * 0.04, -0.2, 0, Math.PI * 2)
            ctx.stroke()
          }
        } else {
          ctx.fillStyle = ['#2e8b57', '#d2a050', '#3a86c8', '#e8792f'][i]
          ctx.beginPath()
          ctx.moveTo(-h * 0.1, h * 0.06)
          ctx.lineTo(0, -h * 0.1)
          ctx.lineTo(h * 0.1, h * 0.06)
          ctx.fill()
        }
        txt(ctx, ['민수', '지은', '현우', '수빈'][i] + '의 그림', 0, h * 0.13, { size: h * 0.045, font: 'pen', color: '#444' })
      })
    }
    weather(ctx, w, h, 12, 0.4)
  }
}

export function paintSpines(theme: ClassTheme, variant: number) {
  return (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.fillStyle = '#5a3d24'
    ctx.fillRect(0, 0, w, h)
    const T = THEME[theme]
    const r = seeded(variant * 13 + theme.length)
    const palettes: Record<ClassTheme, string[]> = {
      magic: ['#c0392b', '#d35400', '#e2a10f', '#8e2b1f', '#b0421d'],
      why: ['#2f7de1', '#1fa1a0', '#3f51b5', '#26a65b', '#1d6fa5'],
      survival: ['#e8792f', '#6a9c3a', '#c49a3a', '#3b7a57', '#d35b2f'],
    }
    let x = 2
    let vol = variant * 14 + 1
    while (x < w - 10) {
      const bw = w * (0.052 + r() * 0.012)
      const bh = h * (0.82 + r() * 0.14)
      const c = palettes[theme][Math.floor(r() * 5)]
      ctx.fillStyle = c
      roundRect(ctx, x, h - bh, bw - 2, bh, 3)
      ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,0.85)'
      ctx.fillRect(x + 2, h - bh + bh * 0.08, bw - 6, bh * 0.05)
      vtxt(ctx, T.book, x + bw / 2 - 1, h - bh + bh * 0.42, { size: bw * 0.5, font: 'dohyeon', color: '#fffaf0', gap: bw * 0.48 })
      txt(ctx, String(vol++), x + bw / 2 - 1, h - bh * 0.12, { size: bw * 0.42, font: 'jua', color: '#ffe27a' })
      x += bw
      if (r() > 0.85) x += bw * 0.4
    }
  }
}

export function paintHanjaRow(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.clearRect(0, 0, w, h)
  const chars = ['火', '水', '木', '金', '土', '風']
  const n = chars.length
  const s = Math.min(h * 0.92, (w / n) * 0.86)
  chars.forEach((c, i) => {
    const x = (w / n) * (i + 0.5)
    ctx.fillStyle = '#7a1f12'
    roundRect(ctx, x - s / 2, h / 2 - s / 2, s, s, s * 0.1)
    ctx.fill()
    ctx.strokeStyle = '#f2c14e'
    ctx.lineWidth = s * 0.06
    roundRect(ctx, x - s / 2 + s * 0.06, h / 2 - s / 2 + s * 0.06, s * 0.88, s * 0.88, s * 0.08)
    ctx.stroke()
    txt(ctx, c, x, h / 2 + s * 0.04, { size: s * 0.62, font: 'blackhan', color: '#f7d774' })
  })
}

export function paintWhyPoster(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#eaf6ff'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#2f7de1'
  ctx.fillRect(0, 0, w, h * 0.2)
  txt(ctx, '과학 탐구 노트', w / 2, h * 0.1, { size: h * 0.12, font: 'jua', color: '#fff' })
  ;['왜 하늘은 파랄까?', '왜 달은 모양이 바뀔까?', '왜 공룡은 사라졌을까?'].forEach((t, i) => {
    txt(ctx, '?', w * 0.1, h * (0.35 + i * 0.22), { size: h * 0.16, font: 'blackhan', color: ['#f39c12', '#e74c3c', '#27ae60'][i] })
    txt(ctx, t, w * 0.55, h * (0.35 + i * 0.22), { size: h * 0.1, font: 'pen', color: '#1f3a5f', maxW: w * 0.75 })
  })
}

export function paintMapPoster(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#efe0b9'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#8cc4dd'
  ctx.fillRect(w * 0.05, h * 0.15, w * 0.9, h * 0.78)
  ctx.fillStyle = '#e8cf8f'
  ctx.beginPath()
  ctx.ellipse(w * 0.48, h * 0.55, w * 0.28, h * 0.25, 0.3, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#5d9c48'
  ctx.beginPath()
  ctx.ellipse(w * 0.45, h * 0.52, w * 0.17, h * 0.14, 0.2, 0, Math.PI * 2)
  ctx.fill()
  txt(ctx, 'X', w * 0.6, h * 0.62, { size: h * 0.14, font: 'blackhan', color: '#c0392b' })
  ctx.setLineDash([8, 8])
  ctx.strokeStyle = '#c0392b'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(w * 0.2, h * 0.85)
  ctx.quadraticCurveTo(w * 0.3, h * 0.6, w * 0.58, h * 0.62)
  ctx.stroke()
  ctx.setLineDash([])
  txt(ctx, '무인도 탈출 지도', w / 2, h * 0.08, { size: h * 0.09, font: 'jua', color: '#5a3d24' })
  weather(ctx, w, h, 5, 1)
}

export function paintCleaning(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#fffef6'
  ctx.fillRect(0, 0, w, h)
  txt(ctx, '청소도구함', w / 2, h / 2 + 2, { size: h * 0.6, font: 'dohyeon', color: '#334', maxW: w * 0.92 })
}

export function paintMotto(theme: ClassTheme) {
  return (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.fillStyle = '#6b4a2b'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#fffaf0'
    ctx.fillRect(h * 0.08, h * 0.08, w - h * 0.16, h - h * 0.16)
    txt(ctx, THEME[theme].motto, w / 2, h / 2 + 2, { size: h * 0.36, font: 'dohyeon', color: '#222', maxW: w * 0.86 })
  }
}

export function paintClassSign(room: { theme?: ClassTheme; short: string }) {
  return (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const T = room.theme ? THEME[room.theme] : null
    ctx.fillStyle = '#fffdf6'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = T?.accent ?? '#7a6a55'
    ctx.fillRect(0, 0, h * 0.95, h)
    txt(ctx, T ? `6-${T.no}` : '★', h * 0.47, h / 2 + 2, { size: h * 0.42, font: 'jua', color: '#fff' })
    txt(ctx, room.short, h * 0.95 + (w - h * 0.95) / 2, h / 2 + 2, { size: h * 0.46, font: 'jua', color: '#2b2118', maxW: (w - h) * 0.9 })
  }
}

export function paintTvScreen(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const g = ctx.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#1d4f7a')
  g.addColorStop(1, '#0f2b44')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#ffd43b'
  ctx.fillRect(0, h * 0.72, w, h * 0.2)
  txt(ctx, '학습만화 동창회 생방송', w / 2, h * 0.82, { size: h * 0.1, font: 'jua', color: '#2b2118', maxW: w * 0.9 })
  txt(ctx, 'ON AIR', w * 0.18, h * 0.14, { size: h * 0.09, font: 'jua', color: '#ff5d5d' })
  txt(ctx, '밀리방송국', w / 2, h * 0.42, { size: h * 0.16, font: 'jua', color: '#ffffff' })
  for (let y = 0; y < h; y += 4) {
    ctx.fillStyle = 'rgba(0,0,0,0.12)'
    ctx.fillRect(0, y, w, 1.5)
  }
}
