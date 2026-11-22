import { useGame } from '../game/store'

export function Toasts() {
  const toasts = useGame((s) => s.toasts)
  return (
    <div className="toasts">
      {toasts.map((t) => (
        <div key={t.id} className={`toast k-${t.kind}`}>
          {t.icon && <span className="ti">{t.icon}</span>}
          <span>{t.text}</span>
        </div>
      ))}
    </div>
  )
}
