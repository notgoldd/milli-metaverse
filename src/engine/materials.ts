import * as THREE from 'three'

/** 병합 지오메트리(버텍스 컬러)용 공용 재질 */
export const MATS = {
  std: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.84, metalness: 0 }),
  flat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, flatShading: true }),
  metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.45 }),
  glossy: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0 }),
  glass: new THREE.MeshStandardMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.3,
    roughness: 0.06,
    metalness: 0.25,
    depthWrite: false,
  }),
  clearPlastic: new THREE.MeshStandardMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.22,
    roughness: 0.05,
    metalness: 0.1,
    depthWrite: false,
    side: THREE.DoubleSide,
  }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  cloth: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }),
  stone: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }),
}
export type MatKey = keyof typeof MATS

const texMatCache = new Map<string, THREE.Material>()

/** 텍스처 1장짜리 표준 재질 캐시 */
export function texMat(
  tex: THREE.Texture,
  opts: { rough?: number; transparent?: boolean; alphaTest?: number; emissive?: number; side?: THREE.Side; metal?: number; color?: string } = {},
) {
  const key = `${tex.uuid}|${JSON.stringify(opts)}`
  let m = texMatCache.get(key)
  if (!m) {
    const sm = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: opts.rough ?? 0.85,
      metalness: opts.metal ?? 0,
      transparent: opts.transparent ?? false,
      alphaTest: opts.alphaTest ?? 0,
      side: opts.side ?? THREE.FrontSide,
      color: opts.color ?? '#ffffff',
    })
    if (opts.emissive) {
      sm.emissive = new THREE.Color('#ffffff')
      sm.emissiveMap = tex
      sm.emissiveIntensity = opts.emissive
    }
    m = sm
    texMatCache.set(key, m)
  }
  return m
}

const colorMatCache = new Map<string, THREE.MeshStandardMaterial>()
export function colorMat(color: string, rough = 0.85, metal = 0) {
  const key = `${color}|${rough}|${metal}`
  let m = colorMatCache.get(key)
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal })
    colorMatCache.set(key, m)
  }
  return m
}
