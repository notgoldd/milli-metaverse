import { useGame } from './store'

/**
 * 외부 음원 없이 WebAudio 로 합성하는 효과음.
 * (첫 클릭 이후에만 재생 가능 — 브라우저 자동재생 정책)
 */
let ctx: AudioContext | null = null
let master: GainNode | null = null

export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    ctx = new AC()
    master = ctx.createGain()
    master.gain.value = 0.55
    master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') ctx.resume()
}

function ready() {
  if (!ctx || !master) return null
  if (useGame.getState().muted) return null
  return ctx
}

function tone(freq: number, start: number, dur: number, opts: { type?: OscillatorType; vol?: number; slideTo?: number; attack?: number } = {}) {
  const c = ready()
  if (!c || !master) return
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = opts.type ?? 'sine'
  const t0 = c.currentTime + start
  o.frequency.setValueAtTime(freq, t0)
  if (opts.slideTo) o.frequency.exponentialRampToValueAtTime(opts.slideTo, t0 + dur)
  const v = opts.vol ?? 0.2
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(v, t0 + (opts.attack ?? 0.008))
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  o.connect(g)
  g.connect(master)
  o.start(t0)
  o.stop(t0 + dur + 0.05)
}

function noise(start: number, dur: number, vol = 0.15, filterFreq = 2000) {
  const c = ready()
  if (!c || !master) return
  const len = Math.floor(c.sampleRate * dur)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len)
  const src = c.createBufferSource()
  src.buffer = buf
  const f = c.createBiquadFilter()
  f.type = 'bandpass'
  f.frequency.value = filterFreq
  const g = c.createGain()
  g.gain.value = vol
  src.connect(f)
  f.connect(g)
  g.connect(master)
  src.start(c.currentTime + start)
}

function bell(freq: number, start: number, dur = 1.6, vol = 0.16) {
  tone(freq, start, dur, { vol, attack: 0.005 })
  tone(freq * 2.01, start, dur * 0.6, { vol: vol * 0.35, attack: 0.005 })
  tone(freq * 3.0, start, dur * 0.3, { vol: vol * 0.12, attack: 0.005 })
}

export const sfx = {
  /** 학교 종소리 (딩동댕동~) */
  chime() {
    const E5 = 659.25,
      C5 = 523.25,
      D5 = 587.33,
      G4 = 392.0
    const seq = [E5, C5, D5, G4, G4, D5, E5, C5]
    seq.forEach((f, i) => bell(f, i * 0.42 + (i >= 4 ? 0.3 : 0), 1.4, 0.13))
  },
  coin() {
    tone(988, 0, 0.08, { type: 'square', vol: 0.07 })
    tone(1319, 0.07, 0.22, { type: 'square', vol: 0.07 })
  },
  buy() {
    tone(1568, 0, 0.12, { type: 'triangle', vol: 0.15 })
    tone(2093, 0.09, 0.35, { type: 'triangle', vol: 0.12 })
    noise(0, 0.08, 0.05, 4000)
  },
  click() {
    tone(1200, 0, 0.04, { type: 'square', vol: 0.05 })
  },
  crank() {
    for (let i = 0; i < 6; i++) {
      noise(i * 0.09, 0.05, 0.18, 1800 + i * 120)
      tone(220 + i * 15, i * 0.09, 0.05, { type: 'square', vol: 0.04 })
    }
  },
  drop() {
    tone(500, 0, 0.12, { type: 'sine', vol: 0.18, slideTo: 180 })
    noise(0.1, 0.1, 0.12, 900)
    tone(300, 0.22, 0.1, { type: 'sine', vol: 0.1, slideTo: 150 })
  },
  pop() {
    tone(380, 0, 0.12, { type: 'sine', vol: 0.22, slideTo: 1400 })
    noise(0, 0.06, 0.12, 3000)
  },
  fanfare() {
    ;[523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.35, { type: 'triangle', vol: 0.12 }))
  },
  fail() {
    tone(330, 0, 0.18, { type: 'triangle', vol: 0.14, slideTo: 250 })
    tone(247, 0.18, 0.3, { type: 'triangle', vol: 0.14, slideTo: 180 })
  },
  jump() {
    tone(320, 0, 0.14, { type: 'sine', vol: 0.08, slideTo: 620 })
  },
  boing(power = 1) {
    const base = 140 + power * 40
    tone(base, 0, 0.32, { type: 'sine', vol: 0.2, slideTo: base * 3.2 })
    tone(base * 1.5, 0.02, 0.25, { type: 'triangle', vol: 0.05, slideTo: base * 4 })
  },
  door() {
    noise(0, 0.45, 0.12, 600)
    tone(140, 0, 0.3, { type: 'triangle', vol: 0.05 })
  },
  stamp() {
    noise(0, 0.07, 0.3, 500)
    tone(120, 0, 0.12, { type: 'sine', vol: 0.25, slideTo: 60 })
  },
  eat() {
    for (let i = 0; i < 3; i++) noise(i * 0.12, 0.07, 0.15, 2500 - i * 300)
  },
  paper() {
    noise(0, 0.18, 0.18, 5000)
  },
  crack() {
    noise(0, 0.05, 0.35, 3500)
    tone(900, 0, 0.05, { type: 'square', vol: 0.05 })
  },
  talk() {
    tone(660, 0, 0.06, { type: 'triangle', vol: 0.06 })
    tone(880, 0.06, 0.08, { type: 'triangle', vol: 0.05 })
  },
}
