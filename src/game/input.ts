/**
 * 키보드 입력. e.code 기준이라 한글 입력기 상태(ㅈㅁㄴㅇ)에서도 WASD/E 가 동작한다.
 */
const down = new Set<string>()
type Handler = (code: string) => void
const pressHandlers = new Set<Handler>()

function isTyping(e: KeyboardEvent) {
  const t = e.target as HTMLElement | null
  if (!t) return false
  const tag = t.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || t.isContentEditable
}

const GAME_KEYS = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])

if (typeof window !== 'undefined') {
  window.addEventListener('keydown', (e) => {
    if (isTyping(e)) return
    if (GAME_KEYS.has(e.code)) e.preventDefault()
    if (!down.has(e.code)) {
      down.add(e.code)
      pressHandlers.forEach((h) => h(e.code))
    }
  })
  window.addEventListener('keyup', (e) => {
    down.delete(e.code)
  })
  window.addEventListener('blur', () => {
    down.clear()
    virtual.x = 0
    virtual.y = 0
  })
}

export function isDown(...codes: string[]) {
  for (const c of codes) if (down.has(c)) return true
  return false
}

export function onPress(h: Handler) {
  pressHandlers.add(h)
  return () => {
    pressHandlers.delete(h)
  }
}

export function clearKeys() {
  down.clear()
}

/** 터치 조이스틱 입력: x 오른쪽 +, y 앞쪽 + (각각 -1 ~ 1) */
export const virtual = { x: 0, y: 0 }
/** 조이스틱을 이만큼(0~1) 이상 밀면 달리기 */
export const RUN_STICK = 0.92

/** 터치 버튼으로 키를 누른 것처럼 처리 (점프=Space, 행동=KeyE) */
export function pressVirtual(code: string) {
  if (down.has(code)) return
  down.add(code)
  pressHandlers.forEach((h) => h(code))
}

export function releaseVirtual(code: string) {
  down.delete(code)
}
