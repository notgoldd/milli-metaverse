export type HairStyle = 'short' | 'spiky' | 'bob' | 'pigtails' | 'ponytail' | 'buzz' | 'neat' | 'bun' | 'perm'
export type BottomType = 'shorts' | 'pants' | 'skirt'

export interface Appearance {
  skin: string
  hair: string
  hairStyle: HairStyle
  shirt: string
  stripe?: string
  sleeve?: string
  bottom: string
  bottomType: BottomType
  shoes: string
  shoeAccent?: string
  bag?: string
  bagAccent?: string
  glasses?: boolean
  cap?: string
  apron?: string
  adult?: boolean
  statue?: boolean
  nametag?: boolean
}

export interface CharacterPreset {
  id: string
  title: string
  desc: string
  look: Appearance
}

const SKIN = '#f6d3b3'
const SKIN2 = '#efc49e'

export const CHARACTERS: CharacterPreset[] = [
  {
    id: 'minjun',
    title: '개구쟁이',
    desc: '쉬는 시간 종 치자마자 운동장으로!',
    look: { skin: SKIN, hair: '#2b2018', hairStyle: 'spiky', shirt: '#e84a3a', stripe: '#fff4e0', bottom: '#2f5fa8', bottomType: 'shorts', shoes: '#f4f4f4', shoeAccent: '#e84a3a', bag: '#ffcc33', bagAccent: '#2f5fa8', nametag: true },
  },
  {
    id: 'seoyeon',
    title: '단발머리',
    desc: '필통 속 스티커 컬렉션 1인자',
    look: { skin: SKIN, hair: '#3a2519', hairStyle: 'bob', shirt: '#ffa8c5', stripe: '#ffffff', bottom: '#5a6fb8', bottomType: 'skirt', shoes: '#ffffff', shoeAccent: '#ff7aa2', bag: '#ff5b6e', bagAccent: '#ffe066', nametag: true },
  },
  {
    id: 'jiho',
    title: '모범생',
    desc: '알림장은 항상 빈틈없이',
    look: { skin: SKIN2, hair: '#1f1a16', hairStyle: 'neat', shirt: '#f7f7f2', sleeve: '#f7f7f2', stripe: '#3d8a5a', bottom: '#2c3550', bottomType: 'pants', shoes: '#3a3a3a', shoeAccent: '#ffffff', bag: '#3b7dd8', bagAccent: '#ffffff', glasses: true, nametag: true },
  },
  {
    id: 'haeun',
    title: '양갈래',
    desc: '고무줄 놀이는 내가 대장',
    look: { skin: SKIN, hair: '#4a2c1c', hairStyle: 'pigtails', shirt: '#ffd84d', stripe: '#ff8a3d', bottom: '#8a5cc8', bottomType: 'skirt', shoes: '#ffffff', shoeAccent: '#8a5cc8', bag: '#4fc3a1', bagAccent: '#ffffff', nametag: true },
  },
  {
    id: 'doyun',
    title: '축구왕',
    desc: '점심시간 운동장 지배자',
    look: { skin: SKIN2, hair: '#1b1512', hairStyle: 'buzz', shirt: '#2f7de1', stripe: '#ffffff', bottom: '#1f2a44', bottomType: 'shorts', shoes: '#222222', shoeAccent: '#b6ff3b', bag: '#222a35', bagAccent: '#b6ff3b', cap: '#e8453c', nametag: true },
  },
  {
    id: 'jia',
    title: '포니테일',
    desc: '학습만화 책장 맨 앞자리 단골',
    look: { skin: SKIN, hair: '#5a3622', hairStyle: 'ponytail', shirt: '#8fd3c1', stripe: '#ffffff', bottom: '#e8eef5', bottomType: 'pants', shoes: '#ffffff', shoeAccent: '#ff8f5a', bag: '#ff8f5a', bagAccent: '#ffe7a3', nametag: true },
  },
]

export function getCharacter(id: string) {
  return CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0]
}

/** NPC 외형 랜덤 생성 */
const NPC_SHIRTS = ['#e85d4a', '#4a8fe8', '#5cc98a', '#f2b33d', '#b07ae8', '#ff9ec1', '#ffffff', '#3dbfd9', '#f07c3c', '#9ccf4a']
const NPC_BOTTOMS = ['#2f4f8a', '#3a3a48', '#6b4a3a', '#2a5f5a', '#7a5ac8', '#1f2a44']
const NPC_BAGS = ['#ffcc33', '#ff5b6e', '#3b7dd8', '#4fc3a1', '#ff8f5a', '#8a5cc8', '#222a35', '#e8e8e8']
const HAIRS = ['#1f1814', '#2b2018', '#3a2519', '#4a2c1c', '#20160f']

export function npcLook(seed: number, girl: boolean): Appearance {
  let s = seed * 9301 + 49297
  const r = () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)]
  const styles: HairStyle[] = girl ? ['bob', 'pigtails', 'ponytail', 'bob'] : ['short', 'spiky', 'buzz', 'neat']
  return {
    skin: r() > 0.5 ? SKIN : SKIN2,
    hair: pick(HAIRS),
    hairStyle: pick(styles),
    shirt: pick(NPC_SHIRTS),
    stripe: r() > 0.45 ? pick(['#ffffff', '#ffe9a8', '#1f2a44']) : undefined,
    bottom: pick(NPC_BOTTOMS),
    bottomType: girl ? (r() > 0.4 ? 'skirt' : 'pants') : r() > 0.5 ? 'shorts' : 'pants',
    shoes: pick(['#ffffff', '#f0f0f0', '#333333']),
    shoeAccent: pick(NPC_SHIRTS),
    bag: r() > 0.25 ? pick(NPC_BAGS) : undefined,
    bagAccent: pick(['#ffffff', '#ffe066', '#222222']),
    glasses: r() > 0.85,
    cap: !girl && r() > 0.8 ? pick(['#e8453c', '#2f7de1', '#222']) : undefined,
  }
}
