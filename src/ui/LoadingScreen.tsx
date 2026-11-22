import { useEffect, useState } from 'react'

const TIPS = ['책가방 챙기는 중…', '실내화 주머니 찾는 중…', '알림장 확인하는 중…', '운동장 모래 고르는 중…', '문방구 셔터 올리는 중…']

export function LoadingScreen({ hide }: { hide: boolean }) {
  const [i, setI] = useState(0)
  const [gone, setGone] = useState(false)
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % TIPS.length), 900)
    return () => clearInterval(t)
  }, [])
  useEffect(() => {
    if (!hide) return
    const t = setTimeout(() => setGone(true), 700)
    return () => clearTimeout(t)
  }, [hide])
  if (gone) return null
  return (
    <div className={`loading ${hide ? 'hide' : ''}`}>
      <div className="loading-inner">
        <div className="loading-bag" />
        <div className="loading-text">등교 준비 중</div>
        <div className="loading-sub">{TIPS[i]}</div>
      </div>
    </div>
  )
}
