/**
 * 휴대폰·태블릿(터치 화면) 감지와, 키보드 기준 안내 문구를 터치용으로 바꾸는 도우미.
 * 주소 끝에 ?touch 를 붙이면 컴퓨터에서도 터치 조작 화면을 미리 볼 수 있다.
 */
function detectTouch() {
  if (typeof window === 'undefined') return false
  try {
    if (new URLSearchParams(window.location.search).has('touch')) return true
    return window.matchMedia('(pointer: coarse)').matches
  } catch {
    return false
  }
}

export const IS_TOUCH_DEVICE = detectTouch()

const TOUCH_TEXT: [RegExp, string][] = [
  [/E 키나 방향키로/g, '행동 버튼이나 조이스틱으로'],
  [/\bE를/g, '행동 버튼을'],
  [/\bE로/g, '행동 버튼으로'],
  [/Space를/g, '점프 버튼을'],
  [/Space로/g, '점프 버튼으로'],
]

/** 터치 조작일 때 "E를 눌러" → "행동 버튼을 눌러" 처럼 안내 문구를 바꾼다 */
export function touchText(text: string, touch: boolean) {
  if (!touch) return text
  return TOUCH_TEXT.reduce((t, [re, s]) => t.replace(re, s), text)
}
