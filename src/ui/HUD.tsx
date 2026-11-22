import { useEffect, useRef, useState } from 'react'
import { useGame } from '../game/store'
import { sfx } from '../game/sfx'
import { won } from '../game/actions'
import { BookMark } from './icons'
import { Minimap } from './Minimap'
import { InventoryPanel } from './InventoryPanel'
import { TouchControls } from './TouchControls'

const CLASSES = [
  { id: 'class1', short: '1' },
  { id: 'class2', short: '2' },
  { id: 'class3', short: '3' },
]

export function HUD() {
  const location = useGame((s) => s.location)
  const money = useGame((s) => s.money)
  const moneyFx = useGame((s) => s.moneyFx)
  const invCount = useGame((s) => Object.values(s.inventory).reduce((a, b) => a + b, 0))
  const attendance = useGame((s) => s.attendance)
  const muted = useGame((s) => s.muted)
  const invOpen = useGame((s) => s.inventoryOpen)
  const touch = useGame((s) => s.touchUI)
  const [bump, setBump] = useState(false)
  const prev = useRef(invCount)
  useEffect(() => {
    if (invCount > prev.current) {
      setBump(true)
      const t = setTimeout(() => setBump(false), 450)
      prev.current = invCount
      return () => clearTimeout(t)
    }
    prev.current = invCount
  }, [invCount])

  return (
    <div className={`hud ${touch ? 'touch' : ''}`}>
      <div className="hud-school">
        <div className="emblem">
          <BookMark size={26} />
        </div>
        <div>
          <b>밀리초등학교</b>
          <div className="loc">
            <span className="dot" />
            <span className="loc-text">{location}</span>
          </div>
        </div>
        <div className="stamps" title="학습만화반 출석 도장">
          {CLASSES.map((c) => (
            <span key={c.id} className={`stamp ${attendance[c.id] ? 'on' : ''}`}>
              {attendance[c.id] ? '출석' : c.short}
            </span>
          ))}
        </div>
      </div>

      <div className="hud-right">
        <div className="money" title="가상 재화 (실제 결제 아님)">
          <span className="coin-icon">₩</span>
          {won(money)}
          <small>용돈</small>
          {moneyFx.map((f) => (
            <span key={f.id} className={`money-fx ${f.amount > 0 ? 'plus' : 'minus'}`}>
              {f.amount > 0 ? '+' : ''}
              {f.amount.toLocaleString('ko-KR')}원
            </span>
          ))}
        </div>
        <button
          className="icon-btn bag"
          title="소지품 (I)"
          onClick={() => {
            sfx.click()
            useGame.getState().setInventoryOpen(!invOpen)
          }}
        >
          🎒{invCount > 0 && <span className={`badge ${bump ? 'bump' : ''}`}>{invCount}</span>}
        </button>
        <button className="icon-btn" title={muted ? '소리 켜기' : '소리 끄기'} onClick={() => useGame.getState().toggleMute()}>
          {muted ? '🔇' : '🔊'}
        </button>
        <button
          className="icon-btn"
          title="도움말"
          onClick={() => {
            sfx.click()
            useGame.getState().openModal({ type: 'help' })
          }}
        >
          ❔
        </button>
      </div>

      {invOpen && <InventoryPanel />}

      {touch ? (
        <TouchControls />
      ) : (
        <div className="keyguide">
          <span>
            <kbd>W</kbd>
            <kbd>A</kbd>
            <kbd>S</kbd>
            <kbd>D</kbd> 이동
          </span>
          <span className="sep" />
          <span>
            <kbd>Shift</kbd> 달리기
          </span>
          <span className="sep" />
          <span>
            <kbd>Space</kbd> 점프
          </span>
          <span className="sep" />
          <span>
            <kbd>E</kbd> 상호작용
          </span>
          <span className="sep" />
          <span>🖱 드래그 시점 · 휠 확대</span>
        </div>
      )}
      <Minimap />
    </div>
  )
}
