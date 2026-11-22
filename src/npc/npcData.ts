import type { V3 } from '../engine/place'
import type { Pose } from '../game/playerState'
import { ROOMS } from '../game/layout'
import { classSeat } from '../world/school/Classroom'
import { trampolineWorld } from '../world/street/TrampolinePark'
import type { Appearance } from '../player/characters'

export type NpcBehavior =
  | { type: 'wander'; area: [number, number, number, number]; y: number; speed?: number }
  | { type: 'idle'; p: V3; yaw: number; pose?: Pose }
  | { type: 'anchor'; anchor: string; pose: Pose }
  | { type: 'bounce'; p: [number, number]; phase: number; y: number }

export interface NpcDef {
  id: string
  name: string
  girl?: boolean
  seed: number
  look?: Appearance
  behavior: NpcBehavior
  lines: string[]
  /** 대화 대신 다른 상호작용(가게)이 있는 NPC */
  silent?: boolean
}

const seat = (i: number, row: number, pair: number, side: -1 | 1) => {
  const s = classSeat(ROOMS.filter((r) => r.theme)[i], row, pair, side)
  return { p: s.p, yaw: s.yaw }
}
const T0 = trampolineWorld(0)
const T1 = trampolineWorld(1)

export const NPCS: NpcDef[] = [
  {
    id: 'minsu',
    name: '민수',
    seed: 3,
    behavior: { type: 'wander', area: [-40, 14, -48, -22], y: 0, speed: 1.7 },
    lines: ['체육시간에 피구하던 거 기억나? 나 맨날 제일 먼저 아웃됐잖아 ㅋㅋ', '점심시간 종 치면 축구공 들고 여기로 뛰어왔었지!', '운동장 모래에 이름 쓰고 다녔던 거 기억나?'],
  },
  {
    id: 'jieun',
    name: '지은',
    girl: true,
    seed: 8,
    behavior: { type: 'wander', area: [-40, 14, -48, -22], y: 0, speed: 1.5 },
    lines: ['어머, 너도 왔구나! 15년 만이다~', '우리 반 학급문고에 마법천자문 몇 권까지 있었더라?', '이따 문방구 가서 캡슐뽑기 하자. 200원 있지?'],
  },
  {
    id: 'hyunwoo',
    name: '현우',
    seed: 15,
    behavior: { type: 'wander', area: [-25, 25, -19, -12], y: 0, speed: 1.6 },
    lines: ['하교할 때 교문 앞에서 맨날 기다렸었는데…', '방방장 30분 500원이었던 거 실화냐?', '학교 끝나면 분식집 → 문방구 → 방방장 코스였지!'],
  },
  {
    id: 'subin',
    name: '수빈',
    girl: true,
    seed: 22,
    behavior: { type: 'idle', p: [-0.6, 0.12, 17.9], yaw: 0 },
    lines: ['200원 넣고 손잡이 돌리는 그 두근거림 알지?', '나 저번에 황금 배지 나왔다? …거짓말이야 ㅎㅎ', '탱탱볼 나오면 운동장에서 같이 던지자!'],
  },
  {
    id: 'donghyun',
    name: '동현',
    seed: 27,
    behavior: { type: 'idle', p: [-8.1, 0.12, 17.3], yaw: -0.65 },
    lines: ['얼린 쿨피스는 숟가락으로 긁어 먹어야 제맛이지!', '냉동고 문 열 때 나오는 찬바람이 그렇게 좋았는데', '쿨피스 복숭아맛 vs 파인애플맛, 넌 뭐 골랐어?'],
  },
  {
    id: 'yerin',
    name: '예린',
    girl: true,
    seed: 31,
    behavior: { type: 'anchor', anchor: 'snack-stool-2', pose: 'eat' },
    lines: ['컵볶이엔 이쑤시개지! 포크는 반칙이야', '캐릭터 돈까스는 귀부터 먹는 게 국룰', '이모~ 국물 더 주세요!'],
  },
  {
    id: 'junho',
    name: '준호',
    seed: 36,
    behavior: { type: 'anchor', anchor: 'snack-stool-3', pose: 'eat' },
    lines: ['튀김은 떡볶이 국물에 찍어 먹어야지', '용돈 500원으로 컵볶이냐 돈까스냐… 인생 최대의 고민', '여기 어묵 국물은 무한리필이었는데!'],
  },
  {
    id: 'haneul',
    name: '하늘',
    girl: true,
    seed: 41,
    behavior: { type: 'bounce', p: [T0[0] - 1.2, T0[1] + 0.8], phase: 0.2, y: 0 },
    lines: ['누가 더 높이 뛰나 내기할래?', '방방 30분 금방 간다~', 'Space를 착지할 때 눌러봐! 엄청 높이 올라가!'],
  },
  {
    id: 'taemin',
    name: '태민',
    seed: 47,
    behavior: { type: 'bounce', p: [T1[0] + 0.6, T1[1] + 0.3], phase: 0.55, y: 0 },
    lines: ['으아아 하늘까지 닿을 것 같아!', '신발 벗고 타는 거 잊지 마~', '방방 타다가 양말 구멍 났었지 ㅋㅋ'],
  },
  {
    id: 'soyeon',
    name: '소연',
    girl: true,
    seed: 52,
    behavior: { type: 'anchor', anchor: 'swing-2', pose: 'swing' },
    lines: ['그네 누가 더 높이 타나 해보자!', '그네 타면서 신발 멀리 날리기 기억나?', '옆 그네 비었어! 같이 타자~'],
  },
  {
    id: 'sungmin',
    name: '성민',
    seed: 58,
    behavior: { type: 'idle', p: [48.5, 2.45, -44.5], yaw: 0, pose: 'sit' },
    lines: ['정글짐 꼭대기는 내 자리야!', '여기서 보면 운동장이 한눈에 보여', '정글짐에서 술래잡기하다가 무릎 까졌었지…'],
  },
  {
    id: 'yujin',
    name: '유진',
    girl: true,
    seed: 63,
    behavior: { type: 'anchor', anchor: 'seesaw-1-b', pose: 'sit' },
    lines: ['시소 같이 탈래? 반대편에 앉아봐!', '갑자기 내리면 안 돼! 엉덩방아 찧는다구!', '쿵덕쿵덕~ 시소 타는 소리 좋다'],
  },
  {
    id: 'jaewon',
    name: '재원',
    seed: 69,
    behavior: { type: 'wander', area: [-26, 26, -75.9, -74.3], y: 0.12, speed: 1.4 },
    lines: ['복도에서 뛰면 안 돼~ 선생님 오신다!', '실내화 갈아 신었어?', '교실마다 학습만화 책장이 있대. 구경 가자!'],
  },
  {
    id: 'daeun',
    name: '다은',
    girl: true,
    seed: 74,
    behavior: { type: 'idle', ...seat(0, 1, 2, 1), pose: 'read' },
    lines: ['"불 화(火)!" 하면서 손 뻗던 거 기억나?', '마법천자문 덕분에 한자 시험 100점 받았었어', '책장에 내가 좋아하던 권이 아직 있네!'],
  },
  {
    id: 'seunghyun',
    name: '승현',
    seed: 80,
    behavior: { type: 'idle', ...seat(1, 1, 2, 1), pose: 'read' },
    lines: ['Why? 시리즈로 과학 다 배운 것 같아', '"왜?"라고 묻는 습관은 이 책 덕분이야', '공룡 편이 제일 재밌었지 않아?'],
  },
  {
    id: 'nayeon',
    name: '나연',
    girl: true,
    seed: 86,
    behavior: { type: 'idle', ...seat(2, 1, 2, 1), pose: 'read' },
    lines: ['살아남기 읽고 정글 가면 살아남을 수 있을 줄 알았지', '무인도에 갇히면 제일 먼저 물부터 찾아야 해!', '나 아직도 살아남기 시리즈 다 외워'],
  },
  {
    id: 'woojin',
    name: '우진',
    seed: 91,
    behavior: { type: 'wander', area: [-12, 30, 13.6, 15.4], y: 0.12, speed: 1.5 },
    lines: ['하굣길엔 역시 문방구 구경이지', '전봇대에 붙은 학원 전단지, 아직도 있네 ㅋㅋ', '우리 이따 밀리모임에서 또 보자!'],
  },
  {
    id: 'grandma',
    name: '문방구 할머니',
    seed: 100,
    silent: true,
    look: { skin: '#f0cdb0', hair: '#dcdcdc', hairStyle: 'bun', shirt: '#9b6bc4', sleeve: '#9b6bc4', bottom: '#5a4a3a', bottomType: 'pants', shoes: '#333333', adult: true, glasses: true },
    behavior: { type: 'idle', p: [-13.2, 0.16, 24.3], yaw: Math.PI / 2 },
    lines: [],
  },
  {
    id: 'imo',
    name: '분식집 이모',
    girl: true,
    seed: 101,
    silent: true,
    look: { skin: '#f3d0b2', hair: '#3a2519', hairStyle: 'perm', shirt: '#ff8fa3', sleeve: '#ff8fa3', bottom: '#3a3a48', bottomType: 'pants', shoes: '#ffffff', adult: true, apron: '#f8f9fa' },
    behavior: { type: 'idle', p: [14.6, 0.16, 20.8], yaw: Math.PI },
    lines: [],
  },
  {
    id: 'bangboss',
    name: '방방장 사장님',
    seed: 102,
    look: { skin: '#e9be98', hair: '#1f1814', hairStyle: 'short', shirt: '#2f9e44', sleeve: '#2f9e44', bottom: '#3a3a48', bottomType: 'pants', shoes: '#333333', adult: true, cap: '#ffd43b' },
    behavior: { type: 'idle', p: [-42.05, 0.14, 22.6], yaw: Math.PI },
    lines: ['어서 와라~ 오늘은 동창회라 공짜다!', '신발은 신발장에! 안경은 벗고 타야 한다~', '너무 높이 뛰면 아저씨 심장 떨어진다!'],
  },
]
