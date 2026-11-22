/**
 * 캠페인 데이터 API 인터페이스.
 *
 * 현재 단계에서는 서버 없이 브라우저 localStorage 에 저장하는 Mock 구현을 쓴다.
 * 추후 실제 서버(예: Supabase, Firebase, 자체 API)를 붙일 때 이 인터페이스를 구현한
 * 클래스로 교체하면 게임 코드는 그대로 동작한다.
 */
export interface CheckIn {
  nickname: string
  classId: string
  at: number
}
export interface Memory {
  id: string
  author: string
  book: string
  text: string
  at: number
}
export interface TimeCapsule {
  id: string
  author: string
  message: string
  openAt: number
  createdAt: number
}
export interface Invitation {
  code: string
  from: string
  classId: string
  createdAt: number
}

export interface CampaignApi {
  /** 동창회 출석체크 */
  checkIn(c: CheckIn): Promise<void>
  listCheckIns(): Promise<CheckIn[]>
  /** 어린 시절 추억 공유 */
  postMemory(m: Omit<Memory, 'id' | 'at'>): Promise<Memory>
  listMemories(): Promise<Memory[]>
  /** 타임캡슐 작성/열람 */
  saveTimeCapsule(t: Omit<TimeCapsule, 'id' | 'createdAt'>): Promise<TimeCapsule>
  listTimeCapsules(author: string): Promise<TimeCapsule[]>
  /** 동창회 초대장 발급 */
  createInvitation(from: string, classId: string): Promise<Invitation>
}

const KEY = 'milli-reunion-data-v1'

interface Db {
  checkIns: CheckIn[]
  memories: Memory[]
  capsules: TimeCapsule[]
  invitations: Invitation[]
}

function load(): Db {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as Db
  } catch {
    /* 저장소 사용 불가 */
  }
  return { checkIns: [], memories: [], capsules: [], invitations: [] }
}
function save(db: Db) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db))
  } catch {
    /* 무시 */
  }
}
const uid = () => Math.random().toString(36).slice(2, 10)

class LocalCampaignApi implements CampaignApi {
  async checkIn(c: CheckIn) {
    const db = load()
    db.checkIns.push(c)
    save(db)
  }
  async listCheckIns() {
    return load().checkIns
  }
  async postMemory(m: Omit<Memory, 'id' | 'at'>) {
    const db = load()
    const mem = { ...m, id: uid(), at: Date.now() }
    db.memories.push(mem)
    save(db)
    return mem
  }
  async listMemories() {
    return load().memories
  }
  async saveTimeCapsule(t: Omit<TimeCapsule, 'id' | 'createdAt'>) {
    const db = load()
    const cap = { ...t, id: uid(), createdAt: Date.now() }
    db.capsules.push(cap)
    save(db)
    return cap
  }
  async listTimeCapsules(author: string) {
    return load().capsules.filter((c) => c.author === author)
  }
  async createInvitation(from: string, classId: string) {
    const db = load()
    const inv = { code: uid().toUpperCase(), from, classId, createdAt: Date.now() }
    db.invitations.push(inv)
    save(db)
    return inv
  }
}

export const campaignApi: CampaignApi = new LocalCampaignApi()
