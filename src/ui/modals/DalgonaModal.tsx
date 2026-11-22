import { useState } from 'react'
import { Modal, Wallet } from './Modals'
import { useGame } from '../../game/store'
import { PRICES } from '../../game/items'
import { sfx } from '../../game/sfx'
import { notEnough } from '../../game/actions'

interface Shape {
  id: string
  name: string
  chance: number
  path: string
}
const SHAPES: Shape[] = [
  { id: 'circle', name: '동그라미', chance: 0.92, path: 'M75 25 a50 50 0 1 0 0.01 0 Z' },
  { id: 'triangle', name: '세모', chance: 0.85, path: 'M75 22 L128 118 L22 118 Z' },
  { id: 'heart', name: '하트', chance: 0.78, path: 'M75 122 C20 85 18 45 45 35 C62 29 72 40 75 50 C78 40 88 29 105 35 C132 45 130 85 75 122 Z' },
  { id: 'star', name: '별', chance: 0.72, path: 'M75 18 L89 58 L131 58 L97 82 L110 124 L75 99 L40 124 L53 82 L19 58 L61 58 Z' },
]
const POKES = 5

export function DalgonaModal() {
  const [shape, setShape] = useState<Shape | null>(null)
  const [hits, setHits] = useState<('ok' | 'bad')[]>([])
  const [done, setDone] = useState<'win' | 'lose' | null>(null)

  const start = () => {
    if (!useGame.getState().spend(PRICES.dalgona)) {
      notEnough(PRICES.dalgona)
      return
    }
    sfx.buy()
    setShape(SHAPES[Math.floor(Math.random() * SHAPES.length)])
    setHits([])
    setDone(null)
  }
  const poke = () => {
    if (!shape || done) return
    const ok = Math.random() < shape.chance
    const next = [...hits, ok ? ('ok' as const) : ('bad' as const)]
    setHits(next)
    if (!ok) {
      sfx.crack()
      setTimeout(() => sfx.fail(), 150)
      setDone('lose')
      useGame.getState().addItem('brokendalgona')
      return
    }
    sfx.click()
    if (next.length >= POKES) {
      setDone('win')
      sfx.fanfare()
      useGame.getState().addItem('dalgona', 2)
    }
  }
  const progress = hits.filter((h) => h === 'ok').length / POKES
  return (
    <Modal title="달고나 뽑기" sub="바늘로 콕콕! 모양대로 떼어내면 달고나 하나 더!">
      <div className="dalgona-wrap">
        <div className={`dalgona ${done === 'lose' ? 'broken' : ''}`}>
          {shape ? (
            <svg viewBox="0 0 150 150">
              <path d={shape.path} fill="none" stroke="rgba(110,55,10,0.55)" strokeWidth="4" />
              <path d={shape.path} fill="none" stroke="#fff3c4" strokeWidth="4" strokeDasharray="600" strokeDashoffset={600 - 600 * progress} style={{ transition: 'stroke-dashoffset 0.3s' }} />
              {done === 'lose' && <path d="M20 40 L60 70 L52 92 L95 110 L130 140" fill="none" stroke="#5a2a08" strokeWidth="3" />}
            </svg>
          ) : (
            <span style={{ fontFamily: 'var(--font-display)', fontSize: 20, color: '#7a3e0a' }}>달고나 아저씨</span>
          )}
        </div>
        {shape && (
          <div className="needle-row">
            {Array.from({ length: POKES }, (_, i) => (
              <span key={i} className={`needle-dot ${hits[i] ?? ''}`} />
            ))}
          </div>
        )}
      </div>
      <div style={{ textAlign: 'center', fontFamily: 'var(--font-display)', fontSize: 19, minHeight: 28 }}>
        {!shape && '300원을 내면 모양 찍힌 달고나를 받아요.'}
        {shape && !done && `${shape.name} 모양! 조심조심 ${POKES - hits.length}번 더 콕!`}
        {done === 'win' && '🎉 성공! 모양 그대로! 달고나 하나 더 받았어요 (×2)'}
        {done === 'lose' && '앗… 부서졌다! 부서진 달고나라도 맛있게 먹자.'}
      </div>
      <div className="row-actions">
        {(!shape || done) && (
          <button className="btn-primary" onClick={start} style={{ fontSize: 18, padding: '12px 22px' }}>
            {shape ? '한 판 더 (300원)' : '300원 내고 받기'}
          </button>
        )}
        {shape && !done && (
          <button className="btn-primary" onClick={poke} style={{ fontSize: 18, padding: '12px 26px' }}>
            📍 콕!
          </button>
        )}
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', marginTop: 12 }}>
        <Wallet />
      </div>
    </Modal>
  )
}
