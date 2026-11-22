import { useEffect, useState } from 'react'
import { GameCanvas } from './GameCanvas'
import { useGame } from './game/store'
import { TitleScreen } from './ui/TitleScreen'
import { SetupScreen } from './ui/SetupScreen'
import { HUD } from './ui/HUD'
import { Toasts } from './ui/Toasts'
import { Modals } from './ui/modals/Modals'
import { LoadingScreen } from './ui/LoadingScreen'

const PRELOAD = [
  ['Jua', '우리, 15년 만에 다시 등교할래? 같은 책을 읽고 자란 우리들의 학습만화 동창회 밀리초등학교 문방구 분식집 방방장 놀이터'],
  ['Black Han Sans', '밀리문방구 엄마손분식 신나는 방방 캡슐뽑기 1회 200원 밀리초등학교 어린이 보호구역 천천히 행복슈퍼 꿈나무서점'],
  ['Do Hyeon', '문구 완구 학용품 팬시 추억의 과자 떡볶이 튀김 순대 어묵 캐릭터돈까스 바르게 슬기롭게 튼튼하게 중앙현관'],
  ['Nanum Pen Script', '얼린 쿨피스 300원 숟가락 공짜 컵볶이 500원 딱지 100원 구슬 고무줄 200원 공책 연필 쫀드기 아폴로 쥐포 50원 시간표 국어 수학'],
]

async function preloadFonts() {
  try {
    await Promise.race([
      Promise.all(PRELOAD.map(([f, t]) => document.fonts.load(`40px "${f}"`, t))),
      new Promise((r) => setTimeout(r, 4000)),
    ])
  } catch {
    /* 시스템 폰트로 대체 */
  }
}

export default function App() {
  const phase = useGame((s) => s.phase)
  const touch = useGame((s) => s.touchUI)
  const [worldReady, setWorldReady] = useState(false)

  useEffect(() => {
    preloadFonts().then(() => {
      if (useGame.getState().phase === 'loading') useGame.getState().setPhase('title')
    })
    const onReady = () => setTimeout(() => setWorldReady(true), 350)
    window.addEventListener('world-ready', onReady)
    // 터치스크린 노트북 등: 화면을 손가락으로 처음 만지면 터치 조작 화면을 켠다
    const onTouch = (e: PointerEvent) => {
      if (e.pointerType === 'touch' && !useGame.getState().touchUI) useGame.getState().setTouchUI(true)
    }
    window.addEventListener('pointerdown', onTouch, { capture: true })
    return () => {
      window.removeEventListener('world-ready', onReady)
      window.removeEventListener('pointerdown', onTouch, { capture: true })
    }
  }, [])

  return (
    <div className={`app ${touch ? 'touch-ui' : ''}`}>
      {phase !== 'loading' && <GameCanvas />}
      {worldReady && phase === 'title' && <TitleScreen />}
      {phase === 'setup' && <SetupScreen />}
      {phase === 'playing' && <HUD />}
      <Toasts />
      <Modals />
      <LoadingScreen hide={worldReady} />
    </div>
  )
}
