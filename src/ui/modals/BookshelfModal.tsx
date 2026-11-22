import { useState } from 'react'
import { Modal } from './Modals'
import { useGame } from '../../game/store'
import type { ClassTheme } from '../../game/layout'
import { THEME } from '../../world/school/classroomPaint'
import { comingSoon } from '../../game/actions'
import { sfx } from '../../game/sfx'

const ICON: Record<ClassTheme, string> = { magic: '🔥', why: '❓', survival: '🌴' }
const COLORS: Record<ClassTheme, string[]> = {
  magic: ['#c0392b', '#d35400', '#b0421d', '#8e2b1f', '#e2a10f'],
  why: ['#2f7de1', '#1fa1a0', '#3f51b5', '#26a65b', '#1d6fa5'],
  survival: ['#e8792f', '#6a9c3a', '#c49a3a', '#3b7a57', '#d35b2f'],
}
const MEMORIES: Record<ClassTheme, string[]> = {
  magic: [
    '쉬는 시간마다 친구랑 "불 화(火)!" 하고 한자 마법 대결을 했었지.',
    '새 권이 나오는 날이면 서점 앞에 줄을 섰던 기억.',
    '한자 급수 시험, 사실 이 책 덕분에 붙었다.',
    '학급문고에서 이 책은 늘 대출 중이었어.',
  ],
  why: [
    '"왜?"라는 질문 하나로 시작해 우주 끝까지 가던 책.',
    '공룡 편을 몇 번이나 다시 읽었는지 몰라.',
    '과학 시간에 선생님보다 먼저 정답을 외쳤던 그날.',
    '우리 몸 편 읽고 한동안 의사가 꿈이었지.',
  ],
  survival: [
    '이 책 읽고 비상 가방을 진짜로 싸 놨었다.',
    '정글, 사막, 무인도… 매번 주인공이 살아남을지 조마조마했지.',
    '친구랑 "나라면 이렇게 탈출한다" 토론하던 쉬는 시간.',
    '수련회 가서 써먹을 줄 알았던 생존 지식들.',
  ],
}

export function BookshelfModal({ theme }: { theme: ClassTheme }) {
  const T = THEME[theme]
  const [sel, setSel] = useState<number | null>(null)
  const nickname = useGame((s) => s.profile.nickname)
  const books = Array.from({ length: 10 }, (_, i) => i + 1)
  return (
    <Modal title={`6-${T.no}반 학급문고 · ${T.book}`} sub="실제 표지 대신 프로토타입용 임시 표지예요. 책을 골라 그 시절을 떠올려 봐요." wide>
      <div className="shelf">
        {books.map((v, i) => (
          <button
            key={v}
            className={`book ${sel === i ? 'on' : ''}`}
            style={{ ['--bc' as string]: COLORS[theme][i % 5] }}
            onClick={() => {
              sfx.paper()
              setSel(i)
            }}
          >
            <span>{T.book}</span>
            <span className="bi">{ICON[theme]}</span>
            <span className="vol">{v}권</span>
          </button>
        ))}
      </div>
      {sel !== null ? (
        <div className="book-detail">
          <h4>
            {ICON[theme]} {T.book} {sel + 1}권
          </h4>
          <p>
            “{MEMORIES[theme][sel % MEMORIES[theme].length]}”
            <br />— {nickname || '동창'}의 기억 속 한 장면
          </p>
          <div className="row-actions" style={{ justifyContent: 'flex-start' }}>
            <button className="btn-small yellow" onClick={() => comingSoon('밀리의 서재에서 다시 읽기')}>
              📖 밀리의 서재에서 다시 읽기
            </button>
            <button className="btn-small" onClick={() => comingSoon('밀리모임 참여')}>
              👥 같은 책 읽은 동창 모임
            </button>
          </div>
          <div className="proto-note">※ 실제 서비스 연동은 다음 단계에서 진행됩니다.</div>
        </div>
      ) : (
        <div className="book-detail">
          <p>책등을 눌러 보세요. 그 시절 우리가 읽던 {T.book} 시리즈가 꽂혀 있어요.</p>
        </div>
      )}
    </Modal>
  )
}
