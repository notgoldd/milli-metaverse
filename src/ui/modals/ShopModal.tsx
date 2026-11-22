import { Modal, Wallet } from './Modals'
import { useGame } from '../../game/store'
import { ITEMS, SHOPS } from '../../game/items'
import { buy, josa, won } from '../../game/actions'

export function ShopModal({ shop }: { shop: 'snack' | 'stationery' }) {
  const s = SHOPS[shop]
  const money = useGame((st) => st.money)
  const inventory = useGame((st) => st.inventory)
  return (
    <Modal title={s.title} sub={shop === 'snack' ? '손글씨 메뉴판 그대로! 골라서 사 먹어요.' : '학교 준비물부터 놀잇감까지 다 있어요.'}>
      <div className="shop-greet">
        <span className="shop-avatar">{shop === 'snack' ? '👩‍🍳' : '👵'}</span>
        <div className="bubble">
          <b>{s.owner}</b> · {s.greeting}
        </div>
      </div>
      <div className="menu-list">
        {s.products.map((p) => {
          const it = ITEMS[p.item]
          return (
            <div key={p.item} className="menu-item">
              <span className="me" style={{ background: it.color + '33' }}>
                {it.emoji}
              </span>
              <div>
                <b>{p.label ?? it.name}</b>
                <span className="price">{won(p.price)}</span>
                <p>{it.desc}</p>
              </div>
              <div>
                <button
                  className="btn-small yellow"
                  disabled={money < p.price}
                  onClick={() => {
                    if (buy(p.item, p.price, { silent: true })) useGame.getState().toast(`${josa(it.name, '을', '를')} 샀어요! ${it.kind === 'food' ? '가게 앞 의자에 앉거나 소지품에서 먹을 수 있어요.' : '책가방에 넣었어요.'}`, 'good', it.emoji)
                  }}
                >
                  사기
                </button>
                {(inventory[p.item] ?? 0) > 0 && <div className="owned">보유 {inventory[p.item]}</div>}
              </div>
            </div>
          )
        })}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 }}>
        <Wallet />
        {shop === 'snack' && <span style={{ fontSize: 12.5, color: 'var(--ink-3)' }}>💡 가게 앞 플라스틱 의자에 앉으면 바로 먹어요</span>}
      </div>
    </Modal>
  )
}
