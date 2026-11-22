import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { ClassTheme } from './layout'
import { IS_TOUCH_DEVICE, touchText } from './device'

export type Phase = 'loading' | 'title' | 'setup' | 'playing'
export type Favorite = ClassTheme | 'all' | null

export interface Profile {
  nickname: string
  characterId: string
  favorite: Favorite
}

export type ModalState =
  | { type: 'gacha'; machine: number }
  | { type: 'shop'; shop: 'snack' | 'stationery' }
  | { type: 'lottery' }
  | { type: 'dalgona' }
  | { type: 'bookshelf'; theme: ClassTheme }
  | { type: 'memoryBoard' }
  | { type: 'timecapsule' }
  | { type: 'invitation' }
  | { type: 'help' }

export interface Toast {
  id: number
  text: string
  kind: 'info' | 'good' | 'warn' | 'stamp'
  icon?: string
}

export interface MoneyFx {
  id: number
  amount: number
}

export interface PromptInfo {
  id: string
  label: string
}

export interface Speech {
  id: string
  text: string
  until: number
}

interface GameState {
  phase: Phase
  profile: Profile
  money: number
  inventory: Record<string, number>
  attendance: Record<string, number>
  doorsOpen: Record<string, boolean>
  visited: Record<string, boolean>
  location: string
  prompt: PromptInfo | null
  modal: ModalState | null
  toasts: Toast[]
  moneyFx: MoneyFx[]
  itemGet: { id: string; note?: string } | null
  inventoryOpen: boolean
  muted: boolean
  speech: Speech | null
  hasSave: boolean
  /** 휴대폰·태블릿 터치 조작 화면 사용 여부 (저장하지 않음) */
  touchUI: boolean

  setPhase: (p: Phase) => void
  setProfile: (p: Partial<Profile>) => void
  spend: (amount: number) => boolean
  earn: (amount: number) => void
  addItem: (id: string, n?: number) => void
  removeItem: (id: string, n?: number) => boolean
  toast: (text: string, kind?: Toast['kind'], icon?: string) => void
  dismissToast: (id: number) => void
  openModal: (m: ModalState) => void
  closeModal: () => void
  setPrompt: (p: PromptInfo | null) => void
  setLocation: (l: string) => void
  setItemGet: (v: { id: string; note?: string } | null) => void
  setInventoryOpen: (v: boolean) => void
  toggleMute: () => void
  openDoor: (id: string) => void
  markAttendance: (classId: string) => boolean
  markVisited: (id: string) => boolean
  say: (id: string, text: string, ms?: number) => void
  setTouchUI: (v: boolean) => void
  resetProgress: () => void
}

let toastSeq = 1
let fxSeq = 1

export const START_MONEY = 1000

export const useGame = create<GameState>()(
  persist(
    (set, get) => ({
      phase: 'loading',
      profile: { nickname: '', characterId: 'minjun', favorite: null },
      money: START_MONEY,
      inventory: {},
      attendance: {},
      doorsOpen: {},
      visited: {},
      location: '학교 앞 거리',
      prompt: null,
      modal: null,
      toasts: [],
      moneyFx: [],
      itemGet: null,
      inventoryOpen: false,
      muted: false,
      speech: null,
      hasSave: false,
      touchUI: IS_TOUCH_DEVICE,

      setPhase: (phase) => set({ phase }),
      setProfile: (p) => set({ profile: { ...get().profile, ...p }, hasSave: true }),
      spend: (amount) => {
        const m = get().money
        if (m < amount) return false
        const id = fxSeq++
        set({ money: m - amount, moneyFx: [...get().moneyFx, { id, amount: -amount }] })
        setTimeout(() => set({ moneyFx: get().moneyFx.filter((f) => f.id !== id) }), 1400)
        return true
      },
      earn: (amount) => {
        const id = fxSeq++
        set({ money: get().money + amount, moneyFx: [...get().moneyFx, { id, amount }] })
        setTimeout(() => set({ moneyFx: get().moneyFx.filter((f) => f.id !== id) }), 1400)
      },
      addItem: (id, n = 1) => set({ inventory: { ...get().inventory, [id]: (get().inventory[id] ?? 0) + n } }),
      removeItem: (id, n = 1) => {
        const cur = get().inventory[id] ?? 0
        if (cur < n) return false
        const inv = { ...get().inventory }
        if (cur - n <= 0) delete inv[id]
        else inv[id] = cur - n
        set({ inventory: inv })
        return true
      },
      toast: (raw, kind = 'info', icon) => {
        const id = toastSeq++
        const text = touchText(raw, get().touchUI)
        set({ toasts: [...get().toasts.slice(-3), { id, text, kind, icon }] })
        setTimeout(() => get().dismissToast(id), kind === 'stamp' ? 4200 : 3400)
      },
      dismissToast: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
      openModal: (modal) => set({ modal, prompt: null }),
      closeModal: () => set({ modal: null }),
      setPrompt: (prompt) => set({ prompt }),
      setLocation: (location) => set({ location }),
      setItemGet: (itemGet) => set({ itemGet }),
      setInventoryOpen: (inventoryOpen) => set({ inventoryOpen }),
      toggleMute: () => set({ muted: !get().muted }),
      openDoor: (id) => set({ doorsOpen: { ...get().doorsOpen, [id]: true } }),
      markAttendance: (classId) => {
        if (get().attendance[classId]) return false
        set({ attendance: { ...get().attendance, [classId]: Date.now() } })
        return true
      },
      markVisited: (id) => {
        if (get().visited[id]) return false
        set({ visited: { ...get().visited, [id]: true } })
        return true
      },
      say: (id, text, ms = 4200) => set({ speech: { id, text: touchText(text, get().touchUI), until: performance.now() + ms } }),
      setTouchUI: (touchUI) => set({ touchUI }),
      resetProgress: () =>
        set({
          money: START_MONEY,
          inventory: {},
          attendance: {},
          visited: {},
          doorsOpen: {},
        }),
    }),
    {
      name: 'milli-reunion-v1',
      storage: createJSONStorage(() => {
        try {
          return localStorage
        } catch {
          return sessionStorage
        }
      }),
      partialize: (s) => ({
        profile: s.profile,
        money: s.money,
        inventory: s.inventory,
        attendance: s.attendance,
        muted: s.muted,
        hasSave: s.hasSave,
      }),
    },
  ),
)
