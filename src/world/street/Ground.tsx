import { useMemo } from 'react'
import * as THREE from 'three'
import { Merged } from '../../engine/Merged'
import { box, type Prim } from '../../engine/geo'
import { Col } from '../../engine/place'
import { Sign } from '../../engine/Sign'
import { texMat } from '../../engine/materials'
import { txt } from '../../engine/textures'
import { groundTex } from '../env/paint'
import { CROSSWALK, PLAYGROUND, ROAD, SCHOOL, SIDEWALK_N, SIDEWALK_S, YARD } from '../../game/layout'

function GroundPlane({ tex, x0, x1, z0, z1, y, rough = 0.95, repeat }: { tex: THREE.Texture; x0: number; x1: number; z0: number; z1: number; y: number; rough?: number; repeat?: [number, number] }) {
  const t = useMemo(() => {
    if (!repeat) return tex
    const c = tex.clone()
    c.wrapS = c.wrapT = THREE.RepeatWrapping
    c.repeat.set(repeat[0], repeat[1])
    c.needsUpdate = true
    return c
  }, [tex, repeat?.[0], repeat?.[1]])
  const mat = useMemo(() => texMat(t, { rough }), [t, rough])
  return (
    <mesh rotation-x={-Math.PI / 2} position={[(x0 + x1) / 2, y, (z0 + z1) / 2]} material={mat} receiveShadow>
      <planeGeometry args={[x1 - x0, z1 - z0]} />
    </mesh>
  )
}

const ROAD_X = 160

export function Ground() {
  const grass = groundTex.grass()
  const sand = groundTex.sand()
  const asphalt = groundTex.asphalt()
  const sidewalk = groundTex.sidewalk()
  const concrete = groundTex.concrete()
  const playSand = groundTex.playSand()

  const prims = useMemo(() => {
    const p: Prim[] = []
    // 인도 몸체 + 연석
    for (const sw of [SIDEWALK_N, SIDEWALK_S]) {
      p.push(box([0, -0.1, (sw.minZ + sw.maxZ) / 2], [ROAD_X * 2, 0.4, sw.maxZ - sw.minZ], '#9c958b'))
    }
    p.push(box([0, 0.065, ROAD.minZ - 0.12], [ROAD_X * 2, 0.15, 0.26], '#c9c6bf'))
    p.push(box([0, 0.065, ROAD.maxZ + 0.12], [ROAD_X * 2, 0.15, 0.26], '#c9c6bf'))
    // 횡단보도 (도로 방향으로 긴 흰 띠)
    for (let z = ROAD.minZ + 0.8; z < ROAD.maxZ - 0.3; z += 1.0) {
      p.push(box([0, 0.032, z], [CROSSWALK.maxX - CROSSWALK.minX, 0.02, 0.5], '#f4f2ea', { j: 0.03 }))
    }
    // 중앙선 (노란 겹선)
    for (const side of [-1, 1]) {
      const x0 = side < 0 ? -ROAD_X : 4.5
      const x1 = side < 0 ? -4.5 : ROAD_X
      p.push(box([(x0 + x1) / 2, 0.03, 5.86], [x1 - x0, 0.02, 0.14], '#f2c230'))
      p.push(box([(x0 + x1) / 2, 0.03, 6.14], [x1 - x0, 0.02, 0.14], '#f2c230'))
      // 차선 가장자리 흰 선
      p.push(box([(x0 + x1) / 2, 0.03, 0.4], [x1 - x0, 0.02, 0.12], '#efeee8'))
      p.push(box([(x0 + x1) / 2, 0.03, 11.6], [x1 - x0, 0.02, 0.12], '#efeee8'))
      // 정지선
      p.push(box([side * 4.0, 0.031, side < 0 ? 9 : 3], [0.4, 0.02, 5.6], '#f4f2ea'))
    }
    // 어린이 보호구역 붉은 포장
    p.push(box([-15, 0.024, 6], [20, 0.02, 11.4], '#b8483d'))
    p.push(box([15, 0.024, 6], [20, 0.02, 11.4], '#b8483d'))
    // 학교 본관 앞 콘크리트 포장
    p.push(box([0, 0.02, SCHOOL.frontZ + 1.6], [70, 0.03, 3.2], '#cbc6bb'))
    return p
  }, [])

  return (
    <group>
      <GroundPlane tex={grass} x0={-300} x1={300} z0={-300} z1={300} y={0} />
      {/* 운동장 모래 */}
      <GroundPlane tex={sand} x0={YARD.minX} x1={YARD.maxX} z0={SCHOOL.frontZ} z1={YARD.maxZ} y={0.02} />
      {/* 놀이터 고운 모래 */}
      <GroundPlane tex={playSand} x0={PLAYGROUND.minX} x1={PLAYGROUND.maxX} z0={PLAYGROUND.minZ} z1={PLAYGROUND.maxZ} y={0.035} />
      {/* 도로 */}
      <GroundPlane tex={asphalt} x0={-ROAD_X} x1={ROAD_X} z0={ROAD.minZ} z1={ROAD.maxZ} y={0.02} rough={0.9} />
      {/* 인도 (보도블럭) */}
      <GroundPlane tex={sidewalk} x0={-ROAD_X} x1={ROAD_X} z0={SIDEWALK_N.minZ} z1={SIDEWALK_N.maxZ - 0.25} y={0.12} repeat={[ROAD_X / 2.2, 2.6]} />
      <GroundPlane tex={sidewalk} x0={-ROAD_X} x1={ROAD_X} z0={SIDEWALK_S.minZ + 0.25} z1={SIDEWALK_S.maxZ} y={0.12} repeat={[ROAD_X / 2.2, 3.4]} />
      {/* 상가 뒤 골목 콘크리트 */}
      <GroundPlane tex={concrete} x0={-80} x1={80} z0={SIDEWALK_S.maxZ} z1={50} y={0.1} repeat={[24, 6]} />
      <Merged prims={prims} cast={false} />

      {/* 도로 문구: 어린이 보호구역 */}
      <Sign id="road-school-zone" p={[-15.5, 0.045, 8.8]} r={[-Math.PI / 2, 0, -Math.PI / 2]} w={4.6} h={6.2} ppm={60} transparent paint={roadText} />
      <Sign id="road-school-zone" p={[15.5, 0.045, 3.2]} r={[-Math.PI / 2, 0, Math.PI / 2]} w={4.6} h={6.2} ppm={60} transparent paint={roadText} />
      <Sign id="road-slow" p={[-9, 0.045, 8.8]} r={[-Math.PI / 2, 0, -Math.PI / 2]} w={4.2} h={2.4} ppm={60} transparent paint={slowText} />
      <Sign id="road-slow" p={[9, 0.045, 3.2]} r={[-Math.PI / 2, 0, Math.PI / 2]} w={4.2} h={2.4} ppm={60} transparent paint={slowText} />

      {/* 인도 충돌체 (밟을 수 있는 턱) */}
      <Col p={[0, -0.44, (SIDEWALK_N.minZ + SIDEWALK_N.maxZ) / 2]} s={[ROAD_X * 2, 1.12, SIDEWALK_N.maxZ - SIDEWALK_N.minZ]} camera={false} />
      <Col p={[0, -0.44, (SIDEWALK_S.minZ + SIDEWALK_S.maxZ) / 2]} s={[ROAD_X * 2, 1.12, SIDEWALK_S.maxZ - SIDEWALK_S.minZ]} camera={false} />
      <Col p={[0, -0.45, 35]} s={[ROAD_X, 1.1, 30]} camera={false} />
    </group>
  )
}

function roadText(ctx: CanvasRenderingContext2D, w: number, h: number) {
  txt(ctx, '보호구역', w / 2, h * 0.28, { size: h * 0.3, font: 'blackhan', color: 'rgba(250,248,240,0.92)', maxW: w * 0.95 })
  txt(ctx, '어린이', w / 2, h * 0.72, { size: h * 0.34, font: 'blackhan', color: 'rgba(250,248,240,0.92)', maxW: w * 0.95 })
}
function slowText(ctx: CanvasRenderingContext2D, w: number, h: number) {
  txt(ctx, '천천히', w / 2, h / 2, { size: h * 0.7, font: 'blackhan', color: 'rgba(250,248,240,0.9)', maxW: w * 0.95 })
}
