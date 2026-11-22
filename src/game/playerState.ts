import { Object3D, Vector3 } from 'three'
import { SPAWN } from './layout'

export type Pose = 'stand' | 'sit' | 'hang' | 'climb' | 'swing' | 'slide' | 'read' | 'eat' | 'cheer' | 'bounce'

export interface ScriptStep {
  to: Vector3
  dur: number
  pose?: Pose
  /** 이동 중 바라볼 방향(없으면 진행 방향) */
  yaw?: number
}

/**
 * 매 프레임 바뀌는 플레이어 상태 (React state 가 아닌 가변 객체 → 성능)
 */
export const player = {
  pos: new Vector3(SPAWN.x, 0.12, SPAWN.z),
  vel: new Vector3(),
  yaw: SPAWN.yaw,
  grounded: true,
  speed: 0,
  running: false,
  mode: 'free' as 'free' | 'attached' | 'scripted',
  pose: 'stand' as Pose,
  anchor: null as Object3D | null,
  anchorOffset: new Vector3(),
  anchorYaw: 0,
  exitPoint: null as Vector3 | null,
  onDetach: null as null | (() => void),
  attachedAt: 0,
  script: [] as ScriptStep[],
  scriptT: 0,
  scriptFrom: new Vector3(),
  onScriptDone: null as null | (() => void),
  interior: null as string | null,
  zoneName: '',
  lastGroundBouncy: 0,
  bouncePower: 0,
  /** 걷기 애니메이션용 */
  animTime: 0,
  airTime: 0,
  jumpHeld: false,
}

export function teleport(x: number, y: number, z: number, yaw?: number) {
  player.pos.set(x, y, z)
  player.vel.set(0, 0, 0)
  if (yaw !== undefined) player.yaw = yaw
}

export function attachTo(anchor: Object3D, pose: Pose, opts: { exit?: Vector3; yaw?: number; onDetach?: () => void } = {}) {
  player.mode = 'attached'
  player.anchor = anchor
  player.pose = pose
  player.anchorYaw = opts.yaw ?? 0
  player.exitPoint = opts.exit ?? null
  player.onDetach = opts.onDetach ?? null
  player.attachedAt = performance.now()
  player.vel.set(0, 0, 0)
}

export function detach() {
  if (player.mode !== 'attached') return
  const cb = player.onDetach
  player.mode = 'free'
  player.anchor = null
  player.pose = 'stand'
  if (player.exitPoint) player.pos.copy(player.exitPoint)
  player.exitPoint = null
  player.onDetach = null
  player.vel.set(0, 0, 0)
  cb?.()
}

export function runScript(steps: ScriptStep[], onDone?: () => void) {
  if (player.mode === 'attached') detach()
  player.mode = 'scripted'
  player.script = steps
  player.scriptT = 0
  player.scriptFrom.copy(player.pos)
  player.onScriptDone = onDone ?? null
  player.vel.set(0, 0, 0)
}

/** 카메라 상태 */
export const cam = {
  yaw: 0.15,
  pitch: 0.42,
  dist: 9.5,
  targetDist: 9.5,
  curDist: 9.5,
  dragging: false,
  /** 타이틀 → 플레이 전환 블렌드 0~1 */
  blend: 0,
}

/** 이름 붙은 앵커(그네 좌석, 시소 끝 등) — NPC 와 플레이어가 공용으로 사용 */
export const anchors = new Map<string, Object3D>()
