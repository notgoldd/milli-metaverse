import { createRoot } from 'react-dom/client'
import '@fontsource/jua'
import '@fontsource/do-hyeon'
import '@fontsource/black-han-sans'
import '@fontsource/nanum-pen-script'
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css'
import './styles/global.css'
import App from './App'
import { cam, player } from './game/playerState'
import { useGame } from './game/store'

// 개발 모드 전용 디버그 핸들 (배포 빌드에는 포함되지 않음)
if (import.meta.env.DEV) {
  ;(window as unknown as Record<string, unknown>).__milli = { player, cam, useGame }
}

createRoot(document.getElementById('root')!).render(<App />)
