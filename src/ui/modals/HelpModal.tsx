import { Modal } from './Modals'
import { CAMPAIGN_FEATURES } from '../../features/registry'
import { useGame } from '../../game/store'
import { touchText } from '../../game/device'

const KEYS: [string, string][] = [
  ['W A S D', '이동 (방향키도 OK)'],
  ['Shift', '달리기'],
  ['Space', '점프 · 방방 더 높이'],
  ['E', '상호작용 · 내리기'],
  ['드래그', '시점 회전'],
  ['휠', '확대 / 축소'],
  ['I', '소지품 열기'],
  ['Esc', '창 닫기'],
]
const TOUCH_KEYS: [string, string][] = [
  ['조이스틱', '왼쪽 아래를 누른 채 밀어서 이동 (끝까지 밀면 달리기)'],
  ['점프', '점프 · 방방장에서 길게 누르면 더 높이'],
  ['노란 버튼', '상호작용 · 내리기 (말풍선을 눌러도 OK)'],
  ['밀기', '빈 화면을 한 손가락으로 밀어 시점 회전'],
  ['벌리기', '두 손가락을 벌리거나 오므려 확대 / 축소'],
  ['🎒', '소지품 열기'],
]
const PLACES: [string, string][] = [
  ['🏫 밀리초등학교', '중앙현관 → 1층 복도 → 학습만화반 교실 (첫 입장 시 출석 도장 + 용돈 500원)'],
  ['🎰 밀리문방구', '캡슐뽑기 200원 · 종이 뽑기 100원 · 얼린 쿨피스 300원 · 학용품'],
  ['🍢 엄마손분식', '컵볶이 · 캐릭터 돈까스 · 튀김 · 어묵, 의자에 앉아서 먹기'],
  ['🤸 신나는 방방장', '트램펄린 3개, 착지할 때 Space로 더 높이'],
  ['🛝 놀이터', '정글짐 · 미끄럼틀 · 그네 · 시소 · 철봉'],
  ['🪙 숨은 동전', '곳곳에 떨어진 100원 동전을 주워 용돈을 모아요'],
]

export function HelpModal() {
  const touch = useGame((s) => s.touchUI)
  const reset = () => {
    if (confirm('용돈과 소지품, 출석 기록을 처음 상태로 되돌릴까요?')) {
      useGame.getState().resetProgress()
      useGame.getState().closeModal()
      useGame.getState().toast('처음 상태로 돌아왔어요. 용돈 1,000원!', 'info', '🔄')
    }
  }
  return (
    <Modal title="학습만화 동창회 안내" sub="밀리의 서재 × 15년 만의 등교 — 웹 3D 메타버스 프로토타입" wide>
      <div className="section-title" style={{ marginTop: 0 }}>
        조작 방법
      </div>
      <div className="help-grid">
        {(touch ? TOUCH_KEYS : KEYS).map(([k, d]) => (
          <div key={k} className="help-item">
            <kbd>{k}</kbd>
            {d}
          </div>
        ))}
      </div>
      <div className="section-title">둘러볼 곳</div>
      <div className="roadmap">
        {PLACES.map(([p, d]) => (
          <div key={p}>
            <b style={{ minWidth: 120 }}>{p}</b>
            <span style={{ color: 'var(--ink-2)' }}>{touchText(d, touch)}</span>
          </div>
        ))}
      </div>
      <div className="section-title">다음 업데이트에 열릴 캠페인 기능</div>
      <div className="roadmap">
        {CAMPAIGN_FEATURES.map((f) => (
          <div key={f.id}>
            <span className={`pill ${f.status}`}>{f.status === 'prototype' ? '프로토타입' : '준비중'}</span>
            <b>{f.name}</b>
            <span style={{ color: 'var(--ink-3)', fontSize: 12.5 }}>· {f.entry}</span>
          </div>
        ))}
      </div>
      <p className="proto-note">
        이름표에 <b>NPC</b> 배지가 붙은 친구들은 실제 접속자가 아닌 NPC예요. 게임 속 금액은 실제 결제가 아닌 가상 재화입니다.
      </p>
      <div className="row-actions" style={{ justifyContent: 'flex-end' }}>
        <button className="btn-ghost" onClick={reset}>
          진행 상황 초기화
        </button>
      </div>
    </Modal>
  )
}
