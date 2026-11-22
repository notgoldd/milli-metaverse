import { useState } from 'react'
import { Modal, Wallet } from './Modals'
import { useGame } from '../../game/store'
import { ITEMS, LOTTERY_POOL, PRICES, pickWeighted } from '../../game/items'
import { sfx } from '../../game/sfx'
import { notEnough } from '../../game/actions'

const TINTS = ['#ffffff', '#ffd8e4', '#d8f0ff', '#e3ffd8', '#fff3c4']
/** 같은 세션 동안 뜯긴 종이 유지 */
const torn = new Map<number, string>()

export function LotteryModal() {
  const [, force] = useState(0)
  const [msg, setMsg] = useState<string>('뽑고 싶은 종이를 골라 뜯어보세요!')
  const pick = (i: number) => {
    if (torn.has(i)) return
    if (!useGame.getState().spend(PRICES.lottery)) {
      notEnough(PRICES.lottery)
      return
    }
    sfx.paper()
    const res = pickWeighted(LOTTERY_POOL)
    torn.set(i, res)
    force((v) => v + 1)
    if (res === 'miss') {
      setTimeout(() => sfx.fail(), 200)
      setMsg('😢 꽝! 다음 기회에…')
    } else {
      useGame.getState().addItem(res)
      setTimeout(() => (res === 'bigddakji' ? sfx.fanfare() : sfx.pop()), 200)
      setMsg(`🎉 ${ITEMS[res].emoji} ${ITEMS[res].name} 당첨! 책가방에 넣었어요.`)
    }
    if (torn.size >= 40) setTimeout(() => torn.clear(), 1500)
  }
  return (
    <Modal title="종이 뽑기판" sub="1장에 100원. 꽝일 수도 있어요!">
      <div className="lottery-prizes">
        {[
          ['1등', 'bigddakji'],
          ['2등', 'jwipo'],
          ['3등', 'starcandy'],
          ['4등', 'jjondeugi'],
        ].map(([rk, id]) => (
          <div key={rk} className="prize">
            <span className="rk">{rk}</span>
            <span className="pe">{ITEMS[id].emoji}</span>
            {ITEMS[id].name.replace(' (1등!)', '')}
          </div>
        ))}
      </div>
      <div className="lottery-board">
        {Array.from({ length: 40 }, (_, i) => {
          const r = torn.get(i)
          return (
            <button key={i} className={`ticket ${r ? 'open' : ''} ${r && r !== 'miss' ? 'win' : ''}`} style={{ ['--tc' as string]: TINTS[(i * 7) % TINTS.length] }} disabled={!!r} onClick={() => pick(i)}>
              {r ? (r === 'miss' ? '꽝' : ITEMS[r].emoji) : ''}
            </button>
          )
        })}
      </div>
      <div className="lottery-result">{msg}</div>
      <div style={{ display: 'flex', justifyContent: 'center', marginTop: 8 }}>
        <Wallet />
      </div>
    </Modal>
  )
}
