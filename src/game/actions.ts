import { ITEMS } from './items'
import { sfx } from './sfx'
import { useGame } from './store'
import { campaignApi } from '../services/campaignApi'

const g = () => useGame.getState()

export function won(n: number) {
  return `${n.toLocaleString('ko-KR')}원`
}

export function notEnough(price: number) {
  sfx.fail()
  g().toast(`용돈이 ${won(price - g().money)} 부족해요! 교실 출석체크나 떨어진 동전을 찾아보세요.`, 'warn', '🪙')
}

/** 구매: 성공 시 아이템 획득 팝업 */
export function buy(itemId: string, price: number, opts: { silent?: boolean } = {}) {
  if (!g().spend(price)) {
    notEnough(price)
    return false
  }
  g().addItem(itemId)
  sfx.buy()
  if (!opts.silent) g().setItemGet({ id: itemId })
  return true
}

export function eat(itemId: string) {
  const def = ITEMS[itemId]
  if (!def || def.kind !== 'food') return false
  if (!g().removeItem(itemId)) return false
  sfx.eat()
  g().toast(`${def.name} — ${def.eat ?? '냠냠!'}`, 'good', def.emoji)
  return true
}

/** 소지품 중 먹을 것 하나 */
export function firstFood(): string | null {
  const inv = g().inventory
  const order = ['cupbokki', 'donkatsu', 'twigim', 'eomuk', 'coolpis', 'dalgona', 'brokendalgona', 'jjondeugi', 'jwipo', 'starcandy']
  for (const id of order) if ((inv[id] ?? 0) > 0) return id
  return null
}

/** 학습만화반 출석체크: 처음이면 용돈 지급 */
export function attend(classId: string, title: string) {
  if (g().markAttendance(classId)) {
    sfx.stamp()
    g().earn(500)
    g().toast(`${title} 출석 완료! 출석 도장 쾅 · 용돈 +500원`, 'stamp', '💮')
    void campaignApi.checkIn({ nickname: g().profile.nickname, classId, at: Date.now() })
    const n = Object.keys(g().attendance).length
    if (n === 3) {
      setTimeout(() => {
        sfx.fanfare()
        g().addItem('goldbadge')
        g().setItemGet({ id: 'goldbadge', note: '세 반 모두 출석! 개근상 선물' })
      }, 1600)
    }
  } else {
    g().toast(`${title}에 다시 왔어요. 반가워!`, 'info', '📚')
  }
}

export function comingSoon(feature: string) {
  sfx.click()
  g().toast(`${feature} 기능은 다음 동창회 업데이트에서 열려요!`, 'info', '🔒')
}

/** 받침에 맞는 조사: josa('컵볶이', '을', '를') → '컵볶이를' */
export function josa(word: string, withBatchim: string, without: string) {
  const c = word.charCodeAt(word.length - 1)
  if (c < 0xac00 || c > 0xd7a3) return word + without
  return word + ((c - 0xac00) % 28 ? withBatchim : without)
}
