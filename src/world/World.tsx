import { Ground } from './street/Ground'
import { SchoolBuilding } from './school/SchoolBuilding'
import { SchoolInterior } from './school/SchoolInterior'
import { Classroom } from './school/Classroom'
import { Schoolyard } from './school/Schoolyard'
import { Playground } from './school/Playground'
import { StationeryShop } from './street/StationeryShop'
import { SnackBar } from './street/SnackBar'
import { TrampolinePark } from './street/TrampolinePark'
import { StreetProps, ShopBuilding, STREET_BUILDINGS } from './street/StreetProps'
import { DalgonaStand } from './street/DalgonaStand'
import { Backdrop } from './env/Backdrop'
import { Coins } from './Coins'
import { ROOMS } from '../game/layout'

/** 하나로 이어진 월드: 학교 + 운동장 + 놀이터 + 학교 앞 거리 */
export function World() {
  return (
    <group>
      <Ground />
      <SchoolBuilding />
      <SchoolInterior />
      {ROOMS.filter((r) => r.theme).map((r) => (
        <Classroom key={r.id} room={r} />
      ))}
      <Schoolyard />
      <Playground />
      <StreetProps />
      <StationeryShop />
      <SnackBar />
      <TrampolinePark />
      <DalgonaStand />
      {STREET_BUILDINGS.map((b) => (
        <ShopBuilding key={b.ground.text} def={b} />
      ))}
      <Backdrop />
      <Coins />
    </group>
  )
}
