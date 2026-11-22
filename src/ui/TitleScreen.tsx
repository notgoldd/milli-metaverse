import { useGame } from '../game/store'
import { sfx, unlockAudio } from '../game/sfx'
import { BookMark } from './icons'

export function TitleScreen() {
  const hasSave = useGame((s) => s.hasSave && !!s.profile.nickname)
  const nickname = useGame((s) => s.profile.nickname)
  const go = () => {
    unlockAudio()
    sfx.click()
    useGame.getState().setPhase('setup')
  }
  return (
    <>
      <div className="title-screen">
        <div className="title-card">
          <div className="title-sticker">
            오늘의 준비물:
            <br />
            <b>추억 한 가득</b>
          </div>
          <div className="brand-row">
            <span className="brand-mark">
              <BookMark size={18} />
            </span>
            밀리의 서재 <span className="x">× 학습만화 동창회</span>
          </div>
          <div className="eyebrow">졸업 15주년 · 학습만화 동창회 초대장</div>
          <h1>
            우리, 15년 만에
            <br />
            <mark>다시 등교</mark>할래?
          </h1>
          <p className="sub">같은 책을 읽고 자란 우리들의 학습만화 동창회</p>
          <div className="title-actions">
            <button className="btn-primary" onClick={go}>
              다시 등교하기 <span aria-hidden>→</span>
            </button>
            {hasSave && <span style={{ fontSize: 14, color: 'var(--ink-2)', fontWeight: 700 }}>{nickname} 동창, 또 왔구나!</span>}
          </div>
          <div className="book-chips">
            {[
              ['🔥 마법천자문반', '-2deg'],
              ['❓ Why?반', '1.5deg'],
              ['🌴 살아남기반', '-1deg'],
            ].map(([t, r]) => (
              <span key={t} className="book-chip" style={{ ['--r' as string]: r }}>
                {t}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="title-notice">밀리의 서재 산학협력 캠페인 프로토타입 · 게임 속 금액은 실제 결제가 아닌 가상 재화입니다</div>
    </>
  )
}
