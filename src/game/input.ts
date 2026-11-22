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
  window.addEventListener('blur', () => down.clear())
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

/** 모바일/터치용 가상 입력 (추후 확장) */
export const virtual = { x: 0, y: 0, run: false }
