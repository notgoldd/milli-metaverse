import { useEffect, useState } from 'react'
import { Modal } from './Modals'
import { useGame } from '../../game/store'
import { campaignApi, type Invitation, type Memory, type TimeCapsule } from '../../services/campaignApi'
import { sfx } from '../../game/sfx'

const SAMPLE: Omit<Memory, 'id' | 'at'>[] = [
  { author: '지은', book: '마법천자문', text: '빗자루 들고 "바람 풍(風)!" 외치다 혼났던 사람 나야 나' },
  { author: '승현', book: 'Why?', text: '공룡 편만 20번 읽었다. 아직도 티라노 학명 외움' },
  { author: '나연', book: '살아남기', text: '무인도 편 읽고 가방에 손전등 넣고 다녔음 ㅋㅋ' },
  { author: '민수', book: '학교 앞', text: '컵볶이 300원 하던 시절… 이쑤시개 두 개는 국룰' },
]
const NOTE_COLORS = ['#fff59d', '#b3e5fc', '#ffccbc', '#c8e6c9', '#f8bbd0', '#e1bee7']

/** 추억 게시판 (로컬 저장 프로토타입) */
export function MemoryBoardModal() {
  const nickname = useGame((s) => s.profile.nickname)
  const [mine, setMine] = useState<Memory[]>([])
  const [text, setText] = useState('')
  useEffect(() => {
    campaignApi.listMemories().then(setMine)
  }, [])
  const post = async () => {
    const t = text.trim()
    if (!t) return
    const m = await campaignApi.postMemory({ author: nickname || '동창', book: '추억', text: t.slice(0, 60) })
    setMine((v) => [...v, m])
    setText('')
    sfx.paper()
  }
  const all = [...SAMPLE.map((s, i) => ({ ...s, id: 's' + i, at: 0 })), ...mine]
  return (
    <Modal title="추억 게시판" sub="같은 책을 읽고 자란 동창들의 한 줄 추억. (준비중 기능 미리보기)" wide>
      <div className="write-row">
        <input
          value={text}
          maxLength={60}
          placeholder="학습만화와 관련된 나의 추억 한 줄을 남겨주세요"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && post()}
        />
        <button className="btn-small yellow" onClick={post} disabled={!text.trim()}>
          붙이기
        </button>
      </div>
      <div className="notes">
        {all
          .slice()
          .reverse()
          .map((m, i) => (
            <div key={m.id} className="note" style={{ ['--nc' as string]: NOTE_COLORS[i % NOTE_COLORS.length], ['--r' as string]: `${((i * 37) % 7) - 3}deg` }}>
              {m.text}
              <small>
                — {m.author} · {m.book}
              </small>
            </div>
          ))}
      </div>
      <div className="proto-note">프로토타입: 지금은 이 브라우저에만 저장돼요. 서버 연동 시 모든 동창과 공유됩니다.</div>
    </Modal>
  )
}

/** 타임캡슐 (로컬 저장 프로토타입) */
export function TimeCapsuleModal() {
  const nickname = useGame((s) => s.profile.nickname) || '동창'
  const [list, setList] = useState<TimeCapsule[]>([])
  const [text, setText] = useState('')
  const [sealed, setSealed] = useState<TimeCapsule | null>(null)
  useEffect(() => {
    campaignApi.listTimeCapsules(nickname).then(setList)
  }, [nickname])
  const seal = async () => {
    const t = text.trim()
    if (!t) return
    const openAt = new Date()
    openAt.setFullYear(openAt.getFullYear() + 15)
    const c = await campaignApi.saveTimeCapsule({ author: nickname, message: t, openAt: openAt.getTime() })
    setSealed(c)
    setList((v) => [...v, c])
    setText('')
    sfx.stamp()
  }
  return (
    <Modal title="타임캡슐 보관실" sub="15년 후의 나에게 편지를 묻어 두세요. (준비중 기능 미리보기)">
      {sealed ? (
        <div className="sealed">
          <div className="big">🔒</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 22 }}>타임캡슐 봉인 완료!</div>
          <p style={{ color: 'var(--ink-2)', fontSize: 14 }}>
            {new Date(sealed.openAt).getFullYear()}년 {new Date(sealed.openAt).getMonth() + 1}월에 열 수 있어요.
            <br />
            보관 번호 <b>{sealed.id.toUpperCase()}</b>
          </p>
          <button className="btn-small" onClick={() => setSealed(null)}>
            하나 더 쓰기
          </button>
        </div>
      ) : (
        <>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 17, marginBottom: 8 }}>15년 후의 {nickname}에게</div>
          <textarea className="capsule-text" value={text} maxLength={200} onChange={(e) => setText(e.target.value)} placeholder="그때도 책 읽고 있니? …" />
          <div className="row-actions" style={{ justifyContent: 'space-between' }}>
            <span style={{ fontSize: 13, color: 'var(--ink-3)' }}>내가 묻은 캡슐 {list.length}개</span>
            <button className="btn-small yellow" onClick={seal} disabled={!text.trim()}>
              🔒 타임캡슐 봉인하기
            </button>
          </div>
        </>
      )}
      <div className="proto-note">프로토타입: 지금은 이 브라우저에만 저장돼요. 실제 열람 알림은 서버 연동 후 제공됩니다.</div>
    </Modal>
  )
}

/** 동창회 초대장 (로컬 생성 프로토타입) */
export function InvitationModal() {
  const nickname = useGame((s) => s.profile.nickname) || '동창'
  const fav = useGame((s) => s.profile.favorite)
  const [inv, setInv] = useState<Invitation | null>(null)
  const [copied, setCopied] = useState(false)
  const make = async () => {
    const i = await campaignApi.createInvitation(nickname, fav ?? 'all')
    setInv(i)
    sfx.buy()
  }
  const copy = async () => {
    if (!inv) return
    const text = `[밀리의 서재 학습만화 동창회] ${nickname} 동창이 초대했어요! 초대코드 ${inv.code} · ${location.origin}`
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }
  return (
    <Modal title="동창회 초대장 우체통" sub="같은 책을 읽던 친구에게 초대장을 보내요. (준비중 기능 미리보기)">
      <div className="invite-card">
        <div style={{ fontSize: 40 }}>💌</div>
        <h4>학습만화 동창회 초대장</h4>
        <div style={{ fontSize: 14.5, color: 'var(--ink-2)', lineHeight: 1.6 }}>
          “우리, 15년 만에 다시 등교할래?”
          <br />
          보내는 사람: <b>{nickname}</b>
        </div>
        {inv && <div className="code">{inv.code}</div>}
      </div>
      <div className="row-actions">
        {!inv ? (
          <button className="btn-small yellow" onClick={make}>
            초대장 발급하기
          </button>
        ) : (
          <button className="btn-small yellow" onClick={copy}>
            {copied ? '복사 완료!' : '초대 문구 복사'}
          </button>
        )}
      </div>
      <div className="proto-note">실제 초대 링크 발송·밀리모임 연동은 다음 단계에서 진행됩니다.</div>
    </Modal>
  )
}
