import { useMemo, useState } from 'react'
import { Modal, Wallet } from './Modals'
import { useGame } from '../../game/store'
import { GACHA_POOL, ITEMS, PRICES, RARITY_COLOR, RARITY_LABEL, pickWeighted } from '../../game/items'
import { sfx } from '../../game/sfx'
import { notEnough } from '../../game/actions'
import { GACHA_COLORS, GACHA_NAMES } from '../../world/street/StationeryShop'

type Step = 'ready' | 'inserted' | 'turning' | 'dropped' | 'opened'
const CAP_COLORS = ['#ff5a5a', '#ffd23f', '#3fa7ff', '#5ad16b', '#ff8ad8', '#b07cff', '#ff9a3c']

export function GachaModal({ machine }: { machine: number }) {
  const [step, setStep] = useState<Step>('ready')
  const [result, setResult] = useState<string | null>(null)
  const [capColor, setCapColor] = useState(CAP_COLORS[0])
  const [round, setRound] = useState(0)
  const money = useGame((s) => s.money)
  const mc = GACHA_COLORS[machine] ?? '#e8453c'
  const capsules = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => ({
        x: 4 + ((i * 29) % 6) * 28 + (Math.floor(i / 6) % 2) * 12,
        y: 128 - Math.floor(i / 6) * 26 + ((i * 7) % 5),
        c: CAP_COLORS[i % CAP_COLORS.length],
        r: (i * 47) % 360,
      })),
    [round],
  )

  const insert = () => {
    if (!useGame.getState().spend(PRICES.gacha)) {
      notEnough(PRICES.gacha)
      return
    }
    sfx.coin()
    setStep('inserted')
  }
  const turn = () => {
    setStep('turning')
    sfx.crank()
    const id = pickWeighted(GACHA_POOL)
    setResult(id)
    setCapColor(CAP_COLORS[Math.floor(Math.random() * CAP_COLORS.length)])
    setTimeout(() => {
      sfx.drop()
      setStep('dropped')
    }, 1050)
  }
  const open = () => {
    if (!result) return
    const def = ITEMS[result]
    useGame.getState().addItem(result)
    if (def.rarity === 'epic' || def.rarity === 'legend') sfx.fanfare()
    else sfx.pop()
    setStep('opened')
  }
  const again = () => {
    setResult(null)
    setRound((r) => r + 1)
    setStep('ready')
  }

  const def = result ? ITEMS[result] : null
  const rc = def?.rarity ? RARITY_COLOR[def.rarity] : '#ddd'
  return (
    <Modal title={`캡슐뽑기 · ${GACHA_NAMES[machine] ?? ''}`} sub="1회 200원! 무엇이 나올지는 아무도 몰라요." wide>
      <div className="gacha-stage">
        <div className={`gacha-machine ${step === 'turning' ? 'shake' : ''}`} style={{ ['--mc' as string]: mc }}>
          <div className="gm-head">★ {GACHA_NAMES[machine]} ★</div>
          <div className="gm-dome">
            {capsules.map((c, i) => (
              <span key={i} className="capsule" style={{ left: c.x, top: c.y, ['--c' as string]: c.c, transform: `rotate(${c.r}deg)` }} />
            ))}
          </div>
          <div className="gm-body">
            <div className="gm-panel">
              <div className={`gm-dial ${step === 'turning' || step === 'dropped' || step === 'opened' ? 'turn' : ''}`} onClick={() => step === 'inserted' && turn()} style={{ cursor: step === 'inserted' ? 'pointer' : 'default' }} />
              <div className="gm-slot" />
              {step === 'inserted' && <div className="gm-coin" />}
              <div className="gm-price">1회 200원</div>
            </div>
            <div className="gm-outlet">{step === 'dropped' && <div className="gm-out-capsule" style={{ ['--c' as string]: capColor }} onClick={open} />}</div>
          </div>
        </div>
        <div className="gacha-side">
          {step === 'ready' && (
            <>
              <div className="gacha-step">
                ① 동전 넣기
                <small>200원짜리 동전을 동전 구멍에 쏙!</small>
              </div>
              <Wallet />
              <button className="btn-primary" onClick={insert} disabled={money < PRICES.gacha}>
                🪙 200원 넣기
              </button>
              {money < PRICES.gacha && <small style={{ color: 'var(--red)', fontWeight: 700 }}>용돈이 부족해요. 출석체크나 떨어진 동전을 찾아보세요!</small>}
            </>
          )}
          {step === 'inserted' && (
            <>
              <div className="gacha-step">
                ② 손잡이 돌리기
                <small>드르륵 드르륵… 손잡이를 한 바퀴 돌려요.</small>
              </div>
              <button className="btn-primary" onClick={turn}>
                🔄 손잡이 돌리기
              </button>
            </>
          )}
          {step === 'turning' && (
            <div className="gacha-step">
              드르륵… 드르륵…
              <small>두근두근, 뭐가 나올까?</small>
            </div>
          )}
          {step === 'dropped' && (
            <>
              <div className="gacha-step">
                ③ 캡슐이 나왔다!
                <small>아래 나온 캡슐을 눌러서 열어보세요.</small>
              </div>
              <button className="btn-primary" onClick={open}>
                ✨ 캡슐 열기
              </button>
            </>
          )}
          {step === 'opened' && def && (
            <>
              <div className="reveal" style={{ ['--rc' as string]: rc }}>
                <span className="emoji">{def.emoji}</span>
                {def.rarity && <span className="rar">{RARITY_LABEL[def.rarity]}</span>}
                <h4>{def.name}</h4>
                <p>{def.desc}</p>
              </div>
              <div className="row-actions">
                <button className="btn-small yellow" onClick={again}>
                  한 번 더! (200원)
                </button>
                <button className="btn-small" onClick={() => useGame.getState().closeModal()}>
                  책가방에 넣고 닫기
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </Modal>
  )
}
