/**
 * 추후 확장할 캠페인 기능 목록.
 * 각 기능은 월드 안에 "진입점"(오브젝트)이 이미 배치되어 있고,
 * 실제 기능은 src/features/<id>/ 모듈 + services/campaignApi.ts 구현으로 붙이면 된다.
 */
export type FeatureStatus = 'live' | 'prototype' | 'planned'

export interface CampaignFeature {
  id: string
  name: string
  status: FeatureStatus
  /** 월드 내 진입점 */
  entry: string
  description: string
}

export const CAMPAIGN_FEATURES: CampaignFeature[] = [
  {
    id: 'class-assignment',
    name: '학습만화반 선택 및 반 배정',
    status: 'prototype',
    entry: '등교 시 "제일 좋아했던 학습만화" 선택 → 교실 입장 시 반영',
    description: '좋아했던 학습만화로 반을 배정하고 같은 반 동창끼리 모이게 한다.',
  },
  {
    id: 'attendance',
    name: '동창회 출석체크',
    status: 'prototype',
    entry: '각 학습만화반 교실 첫 입장 시 출석 도장 + 용돈',
    description: '출석 기록을 서버에 저장해 출석률/개근 이벤트로 확장.',
  },
  {
    id: 'memories',
    name: '어린 시절 추억 공유',
    status: 'planned',
    entry: '중앙현관 맞은편 "추억 게시판"',
    description: '책과 관련된 추억을 쪽지로 남기고 다른 동창의 쪽지를 열람.',
  },
  {
    id: 'time-capsule',
    name: '타임캡슐 작성 및 열람',
    status: 'planned',
    entry: '1층 복도 끝 "타임캡슐 보관실"',
    description: '지금의 나에게/미래의 나에게 편지를 묻고 정해진 날 열람.',
  },
  {
    id: 'invitation',
    name: '학습만화 동창회 초대장 발급',
    status: 'planned',
    entry: '교문 앞 빨간 우체통',
    description: '초대 코드가 담긴 초대장을 발급해 친구를 동창회에 초대.',
  },
  {
    id: 'milli-moim',
    name: '밀리모임 참여 유도',
    status: 'planned',
    entry: '교실 책장 "밀리의 서재에서 다시 읽기"',
    description: '같은 책을 읽은 동창들과 실제 밀리모임으로 연결.',
  },
  {
    id: 'seollal',
    name: '설 연휴 귀성·귀경길 캠페인',
    status: 'planned',
    entry: '학교 앞 거리 (시즌 이벤트 슬롯)',
    description: '설 연휴 기간 한정 이벤트/아이템으로 월드 꾸미기.',
  },
]
