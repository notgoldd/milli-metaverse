import { useEffect, useRef, type ReactNode, type PointerEvent as RPointerEvent } from 'react'
import { useGame } from '../game/store'
import { RUN_STICK, pressVirtual, releaseVirtual, virtual } from '../game/input'

/** 조이스틱 손잡이가 움직일 수 있는 반경(px) */
const R = 50
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

/** 휴대폰·태블릿용 화면 조작: 왼쪽 조이스틱 + 오른쪽 점프·행동 버튼 */
export function TouchControls() {
  return (
    <>
      <Joystick />
      <ActionButtons />
    </>
  )
}

/** 왼쪽 아래 영역 어디를 눌러도 그 자리에 조이스틱이 생긴다 */
function Joystick() {
  const zone = useRef<HTMLDivElement>(null)
  const base = useRef<HTMLDivElement>(null)
  const knob = useRef<HTMLDivElement>(null)
  const st = useRef({ id: -1, ox: 0, oy: 0 })
  const blocked = useGame((s) => !!s.modal || !!s.itemGet)

  const setKnob = (dx: number, dy: number) => {
    if (knob.current) knob.current.style.transform = `translate(${dx}px, ${dy}px)`
  }
  const reset = () => {
    st.current.id = -1
    virtual.x = 0
    virtual.y = 0
    setKnob(0, 0)
    const b = base.current
    if (b) {
      b.style.left = ''
      b.style.top = ''
      b.classList.remove('active', 'run')
    }
  }
  useEffect(() => reset, [])
  useEffect(() => {
    if (blocked) reset()
  }, [blocked])

  const move = (e: RPointerEvent) => {
    if (e.pointerId !== st.current.id) return
    let dx = e.clientX - st.current.ox
    let dy = e.clientY - st.current.oy
    const len = Math.hypot(dx, dy)
    if (len > R) {
      dx *= R / len
      dy *= R / len
    }
    setKnob(dx, dy)
    virtual.x = dx / R
    virtual.y = -dy / R
    base.current?.classList.toggle('run', len >= R * RUN_STICK)
  }
  const down = (e: RPointerEvent) => {
    if (st.current.id !== -1 || blocked) return
    const z = zone.current
    const b = base.current
    if (!z || !b) return
    e.preventDefault()
    const r = z.getBoundingClientRect()
    const pad = R + 16
    const ox = clamp(e.clientX - r.left, pad, r.width - pad)
    const oy = clamp(e.clientY - r.top, pad, r.height - pad)
    st.current = { id: e.pointerId, ox: r.left + ox, oy: r.top + oy }
    try {
      z.setPointerCapture(e.pointerId)
    } catch {
      /* noop */
    }
    b.style.left = `${ox}px`
    b.style.top = `${oy}px`
    b.classList.add('active')
    move(e)
  }
  const up = (e: RPointerEvent) => {
    if (e.pointerId === st.current.id) reset()
  }

  return (
    <div ref={zone} className="tc-joyzone" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <div ref={base} className="tc-joy">
        <div ref={knob} className="tc-knob" />
        <span className="tc-run">달리기</span>
      </div>
    </div>
  )
}

function ActionButtons() {
  const prompt = useGame((s) => s.prompt)
  const blocked = useGame((s) => !!s.modal || !!s.itemGet)
  const label = prompt && !blocked ? prompt.label.replace(/^\[\w+\]\s*/, '') : null
  return (
    <div className="tc-buttons">
      {label && (
        <HoldButton key={prompt!.id} code="KeyE" className="tc-action" title={label}>
          <span className="tc-action-ic" aria-hidden>
            👆
          </span>
          <span className="tc-action-label">{label}</span>
        </HoldButton>
      )}
      <HoldButton code="Space" className="tc-jump" title="점프">
        <svg viewBox="0 0 24 24" aria-hidden>
          <path d="M12 4l7 8h-4.5v7h-5v-7H5z" fill="currentColor" />
        </svg>
        <small>점프</small>
      </HoldButton>
    </div>
  )
}

/** 누르고 있는 동안 키를 누른 것처럼 동작하는 버튼 (방방장에서 점프 길게 누르기 등) */
function HoldButton({ code, className, title, children }: { code: string; className: string; title: string; children: ReactNode }) {
  const pid = useRef(-1)
  useEffect(
    () => () => {
      if (pid.current !== -1) releaseVirtual(code)
    },
    [code],
  )
  const end = (e: RPointerEvent<HTMLButtonElement>) => {
    if (e.pointerId !== pid.current) return
    pid.current = -1
    e.currentTarget.classList.remove('down')
    releaseVirtual(code)
  }
  return (
    <button
      type="button"
      className={className}
      aria-label={title}
      onPointerDown={(e) => {
        e.preventDefault()
        if (pid.current !== -1) return
        pid.current = e.pointerId
        try {
          e.currentTarget.setPointerCapture(e.pointerId)
        } catch {
          /* noop */
        }
        e.currentTarget.classList.add('down')
        pressVirtual(code)
      }}
      onPointerUp={end}
      onPointerCancel={end}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </button>
  )
}
