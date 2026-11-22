import { useState } from 'react'
import { useGame } from '../game/store'
import { ITEMS, RARITY_COLOR, RARITY_LABEL } from '../game/items'
import { eat } from '../game/actions'

export function InventoryPanel() {
  const inventory = useGame((s) => s.inventory)
  const [sel, setSel] = useState<string | null>(null)
  const entries = Object.entries(inventory).filter(([id, n]) => n > 0 && ITEMS[id])
  const def = sel && inventory[sel] ? ITEMS[sel] : null
  return (
    <div className="inventory">
      <div className="inv-head">
        <h3>🎒 내 책가방</h3>
        <button className="modal-close" onClick={() => useGame.getState().setInventoryOpen(false)}>
          ✕
        </button>
      </div>
      <div className="inv-grid">
        {entries.length === 0 && (
          <div className="inv-empty">
            아직 텅 비어 있어요.
            <br />
            문방구 캡슐뽑기나 분식집에 들러볼까요?
          </div>
        )}
        {entries.map(([id, n]) => {
          const it = ITEMS[id]
          return (
            <button key={id} className={`inv-slot ${sel === id ? 'on' : ''}`} onClick={() => setSel(id)} style={{ background: it.color + '22' }}>
              <span className="ie">{it.emoji}</span>
              <span className="in">{it.name}</span>
              {n > 1 && <span className="ic">×{n}</span>}
            </button>
          )
        })}
      </div>
      {def && (
        <div className="inv-detail">
          <span className="de">{def.emoji}</span>
          <div style={{ flex: 1 }}>
            <b>{def.name}</b>
            {def.rarity && (
              <span className="pill" style={{ marginLeft: 6, background: RARITY_COLOR[def.rarity], color: '#fff' }}>
                {RARITY_LABEL[def.rarity]}
              </span>
            )}
            <p>{def.desc}</p>
          </div>
          {def.kind === 'food' && (
            <button className="btn-small yellow" onClick={() => eat(def.id)}>
              먹기
            </button>
          )}
        </div>
      )}
    </div>
  )
}
