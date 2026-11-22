import { useEffect, type ReactNode } from 'react'
import { useGame } from '../../game/store'
import { ITEMS, RARITY_COLOR, RARITY_LABEL } from '../../game/items'
import { clearKeys } from '../../game/input'
import { GachaModal } from './GachaModal'
import { LotteryModal } from './LotteryModal'
import { DalgonaModal } from './DalgonaModal'
import { ShopModal } from './ShopModal'
import { BookshelfModal } from './BookshelfModal'
import { MemoryBoardModal, TimeCapsuleModal, InvitationModal } from './FeatureModals'
import { HelpModal } from './HelpModal'
import { won } from '../../game/actions'

export function Modals() {
  const modal = useGame((s) => s.modal)
  const itemGet = useGame((s) => s.itemGet)
  useEffect(() => {
    if (modal) clearKeys()
  }, [modal])
  return (
    <>
      {modal?.type === 'gacha' && <GachaModal machine={modal.machine} />}
      {modal?.type === 'lottery' && <LotteryModal />}
      {modal?.type === 'dalgona' && <DalgonaModal />}
      {modal?.type === 'shop' && <ShopModal shop={modal.shop} />}
      {modal?.type === 'bookshelf' && <BookshelfModal theme={modal.theme} />}
      {modal?.type === 'memoryBoard' && <MemoryBoardModal />}
      {modal?.type === 'timecapsule' && <TimeCapsuleModal />}
      {modal?.type === 'invitation' && <InvitationModal />}
      {modal?.type === 'help' && <HelpModal />}
      {itemGet && !modal && <ItemGet id={itemGet.id} note={itemGet.note} />}
    </>
  )
}

export function Modal({ title, sub, children, wide, onClose }: { title: ReactNode; sub?: ReactNode; children: ReactNode; wide?: boolean; onClose?: () => void }) {
  const close = onClose ?? (() => useGame.getState().closeModal())
  return (
    <div className="modal-backdrop" onPointerDown={(e) => e.target === e.currentTarget && close()}>
      <div className={`modal ${wide ? 'wide' : ''}`}>
        <div className="modal-head">
          <div>
            <h3>{title}</h3>
            {sub && <p>{sub}</p>}
          </div>
          <button className="modal-close" onClick={close} aria-label="닫기">
            ✕
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  )
}

export function Wallet() {
  const money = useGame((s) => s.money)
  return (
    <div className="wallet-line">
      <span className="coin-icon" style={{ width: 22, height: 22, fontSize: 9 }}>
        ₩
      </span>
      내 용돈 {won(money)}
    </div>
  )
}

function ItemGet({ id, note }: { id: string; note?: string }) {
  const def = ITEMS[id]
  useEffect(() => {
    const t = setTimeout(() => useGame.getState().setItemGet(null), 3200)
    return () => clearTimeout(t)
  }, [id])
  if (!def) return null
  const rc = def.rarity ? RARITY_COLOR[def.rarity] : '#ffd43b'
  return (
    <div className="itemget-backdrop" onPointerDown={() => useGame.getState().setItemGet(null)}>
      <div className="itemget">
        <div className="reveal" style={{ ['--rc' as string]: rc }}>
          <span className="emoji">{def.emoji}</span>
          {def.rarity && <span className="rar">{RARITY_LABEL[def.rarity]}</span>}
          <h4>{def.name}</h4>
          <p>{note ?? def.desc}</p>
          <p style={{ marginTop: 10, fontWeight: 700, color: 'var(--ink)' }}>🎒 책가방에 넣었어요!</p>
        </div>
      </div>
    </div>
  )
}
