export type Rarity = 'common' | 'rare' | 'epic' | 'legend'
export type ItemKind = 'toy' | 'food' | 'stationery' | 'badge'

export interface ItemDef {
  id: string
  name: string
  emoji: string
  kind: ItemKind
  color: string
  desc: string
  rarity?: Rarity
  /** 먹었을 때 메시지 */
  eat?: string
}

export const ITEMS: Record<string, ItemDef> = {
  // ── 캡슐뽑기 (200원) ──
  bouncyball: { id: 'bouncyball', name: '무지개 탱탱볼', emoji: '🥎', kind: 'toy', color: '#ff7a59', rarity: 'common', desc: '운동장 바닥에 던지면 3층까지 튀어 오른다는 전설의 그 공.' },
  glowband: { id: 'glowband', name: '야광 팔찌', emoji: '💫', kind: 'toy', color: '#a3e635', rarity: 'common', desc: '이불 속에서 몰래 빛나는 걸 확인하던 그 팔찌.' },
  fruiteraser: { id: 'fruiteraser', name: '과일 향 지우개', emoji: '🍓', kind: 'toy', color: '#fb7185', rarity: 'common', desc: '지우라고 산 건데 냄새만 맡다가 닳아버렸다.' },
  stickyhand: { id: 'stickyhand', name: '끈끈이 손', emoji: '🖐️', kind: 'toy', color: '#22c55e', rarity: 'common', desc: '창문에 던지면 철썩! 먼지가 묻으면 끝이다.' },
  sticker: { id: 'sticker', name: '반짝이 스티커', emoji: '⭐', kind: 'toy', color: '#facc15', rarity: 'common', desc: '필통 안쪽에 몰래 붙여두던 홀로그램 스티커.' },
  yoyo: { id: 'yoyo', name: '불빛 요요', emoji: '🪀', kind: 'toy', color: '#38bdf8', rarity: 'rare', desc: '돌리면 불이 번쩍! 쉬는 시간의 스타.' },
  spintop: { id: 'spintop', name: '미니 팽이', emoji: '🌀', kind: 'toy', color: '#818cf8', rarity: 'rare', desc: '책상 위 팽이 배틀, 지는 사람이 우유 당번.' },
  ring: { id: 'ring', name: '보석 반지 장난감', emoji: '💍', kind: 'toy', color: '#f472b6', rarity: 'rare', desc: '짝꿍에게 몰래 건네던 플라스틱 보석 반지.' },
  minicar: { id: 'minicar', name: '태엽 미니카', emoji: '🏎️', kind: 'toy', color: '#ef4444', rarity: 'epic', desc: '복도에서 굴리다 선생님께 압수당한 바로 그 차.' },
  slime: { id: 'slime', name: '말랑 슬라임', emoji: '🟢', kind: 'toy', color: '#4ade80', rarity: 'epic', desc: '통에서 꺼낼 때 나는 소리가 제일 재밌었다.' },
  goldbadge: { id: 'goldbadge', name: '황금 동창회 배지', emoji: '🏅', kind: 'badge', color: '#f59e0b', rarity: 'legend', desc: '학습만화 동창회 한정! 15년 만에 등교한 동창에게만 주어지는 배지.' },

  // ── 문방구 ──
  coolpis: { id: 'coolpis', name: '얼린 쿨피스', emoji: '🧃', kind: 'food', color: '#f9a8d4', desc: '냉동고에서 꽝꽝 언 쿨피스를 숟가락으로 긁어 먹던 맛.', eat: '사각사각… 머리가 띵할 만큼 시원해요!' },
  pencil: { id: 'pencil', name: 'HB 연필', emoji: '✏️', kind: 'stationery', color: '#facc15', desc: '연필깎이에 넣고 돌리던 소리가 그립다.' },
  eraser: { id: 'eraser', name: '점보 지우개', emoji: '🧽', kind: 'stationery', color: '#e5e7eb', desc: '지우개 따먹기의 최강자.' },
  notebook: { id: 'notebook', name: '줄 공책', emoji: '📒', kind: 'stationery', color: '#86efac', desc: '맨 뒷장은 항상 낙서장이었다.' },
  ddakji: { id: 'ddakji', name: '딱지 한 묶음', emoji: '🎴', kind: 'toy', color: '#60a5fa', desc: '쉬는 시간마다 운동장 구석에서 벌어지던 딱지치기.' },
  marbles: { id: 'marbles', name: '유리구슬 10개', emoji: '🔮', kind: 'toy', color: '#93c5fd', desc: '구슬치기용 왕구슬은 따로 아껴뒀다.' },
  rubberband: { id: 'rubberband', name: '고무줄', emoji: '➰', kind: 'toy', color: '#fcd34d', desc: '"월남 가신 삼촌~" 고무줄 놀이의 필수품.' },
  dalgona: { id: 'dalgona', name: '달고나', emoji: '🍪', kind: 'food', color: '#d97706', desc: '바늘로 콕콕, 모양 그대로 떼어내면 하나 더!', eat: '달콤 쌉싸름한 설탕 맛! 혀가 살짝 데었어요.' },
  brokendalgona: { id: 'brokendalgona', name: '부서진 달고나', emoji: '🥮', kind: 'food', color: '#b45309', desc: '아깝게 부서졌지만 맛은 똑같다.', eat: '부서져도 맛은 그대로! 오도독.' },

  // ── 종이 뽑기 ──
  jjondeugi: { id: 'jjondeugi', name: '쫀드기', emoji: '🍬', kind: 'food', color: '#f97316', desc: '연탄불… 아니 라이터에 살짝 구워 먹던 쫀득한 맛.', eat: '쫀득쫀득! 이 사이에 다 낀다.' },
  starcandy: { id: 'starcandy', name: '별사탕', emoji: '✨', kind: 'food', color: '#fde68a', desc: '건빵 봉지에서 별사탕만 골라 먹던 기억.', eat: '오독오독, 별이 입안에서 굴러가요.' },
  jwipo: { id: 'jwipo', name: '쥐포', emoji: '🐟', kind: 'food', color: '#a16207', desc: '구우면 동그랗게 말리던 짭짤한 간식.', eat: '짭조름~ 계속 씹게 되는 맛.' },
  bigddakji: { id: 'bigddakji', name: '대왕 딱지 (1등!)', emoji: '🏆', kind: 'toy', color: '#dc2626', rarity: 'epic', desc: '종이 뽑기 1등 상품. 진짜로 1등이 있었다!' },

  // ── 분식집 ──
  cupbokki: { id: 'cupbokki', name: '컵볶이', emoji: '🌶️', kind: 'food', color: '#ef4444', desc: '종이컵에 담아 이쑤시개로 콕 찍어 먹던 학교 앞 떡볶이.', eat: '매콤달콤! 국물까지 후루룩 마셨어요.' },
  donkatsu: { id: 'donkatsu', name: '추억의 캐릭터 돈까스', emoji: '⚡', kind: 'food', color: '#f59e0b', desc: '귀가 뾰족한 노란 캐릭터 모양 돈까스. 케첩은 볼에 콕!', eat: '바삭! 케첩 듬뿍 찍어 귀부터 먹었어요.' },
  twigim: { id: 'twigim', name: '모듬 튀김', emoji: '🍤', kind: 'food', color: '#eab308', desc: '김말이, 고구마, 오징어 튀김을 떡볶이 국물에 콕.', eat: '떡볶이 국물에 찍어 먹으니 최고!' },
  eomuk: { id: 'eomuk', name: '어묵 꼬치', emoji: '🍢', kind: 'food', color: '#fbbf24', desc: '종이컵에 국물 한 컵은 무조건 서비스.', eat: '뜨끈한 국물까지 호로록~' },
}

export interface WeightedEntry {
  id: string
  w: number
}

/** 캡슐뽑기 확률표 */
export const GACHA_POOL: WeightedEntry[] = [
  { id: 'bouncyball', w: 15 },
  { id: 'glowband', w: 14 },
  { id: 'fruiteraser', w: 14 },
  { id: 'stickyhand', w: 13 },
  { id: 'sticker', w: 13 },
  { id: 'yoyo', w: 8 },
  { id: 'spintop', w: 8 },
  { id: 'ring', w: 7 },
  { id: 'minicar', w: 3.5 },
  { id: 'slime', w: 3.5 },
  { id: 'goldbadge', w: 1 },
]

/** 종이 뽑기 */
export const LOTTERY_POOL: WeightedEntry[] = [
  { id: 'miss', w: 46 },
  { id: 'jjondeugi', w: 20 },
  { id: 'starcandy', w: 16 },
  { id: 'jwipo', w: 12 },
  { id: 'bigddakji', w: 6 },
]

export function pickWeighted(pool: WeightedEntry[]): string {
  const total = pool.reduce((a, b) => a + b.w, 0)
  let r = Math.random() * total
  for (const e of pool) {
    r -= e.w
    if (r <= 0) return e.id
  }
  return pool[pool.length - 1].id
}

export const RARITY_LABEL: Record<Rarity, string> = {
  common: '흔함',
  rare: '희귀',
  epic: '레어',
  legend: '전설',
}
export const RARITY_COLOR: Record<Rarity, string> = {
  common: '#9ca3af',
  rare: '#38bdf8',
  epic: '#a855f7',
  legend: '#f59e0b',
}

export interface Product {
  item: string
  price: number
  label?: string
}
export const SHOPS: Record<string, { title: string; owner: string; greeting: string; products: Product[]; paper: string }> = {
  snack: {
    title: '엄마손분식',
    owner: '분식집 이모',
    greeting: '어서 와~ 오늘도 컵볶이? 국물은 서비스야!',
    paper: '#fff7e6',
    products: [
      { item: 'cupbokki', price: 500, label: '컵볶이' },
      { item: 'donkatsu', price: 500, label: '캐릭터 돈까스' },
      { item: 'twigim', price: 300, label: '튀김 1개' },
      { item: 'eomuk', price: 200, label: '어묵 1개' },
    ],
  },
  stationery: {
    title: '밀리문방구',
    owner: '문방구 할머니',
    greeting: '아이고 많이 컸네~ 준비물 사러 왔니?',
    paper: '#f4f9ff',
    products: [
      { item: 'pencil', price: 100 },
      { item: 'eraser', price: 100 },
      { item: 'notebook', price: 300 },
      { item: 'ddakji', price: 100 },
      { item: 'marbles', price: 100 },
      { item: 'rubberband', price: 200 },
    ],
  },
}

export const PRICES = {
  gacha: 200,
  lottery: 100,
  dalgona: 300,
  coolpis: 300,
}
