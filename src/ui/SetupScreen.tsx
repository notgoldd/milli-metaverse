import { useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CHARACTERS, getCharacter } from '../player/characters'
import { CharacterModel, type Motion } from '../player/CharacterModel'
import { useGame, type Favorite } from '../game/store'
import { sfx, unlockAudio } from '../game/sfx'
import { cam, player, teleport } from '../game/playerState'
import { SPAWN } from '../game/layout'
import { won } from '../game/actions'
import { clearKeys } from '../game/input'

const FAVS: { id: Favorite; label: string }[] = [
  { id: 'magic', label: '🔥 마법천자문' },
  { id: 'why', label: '❓ Why?' },
  { id: 'survival', label: '🌴 살아남기' },
  { id: 'all', label: '📚 다 좋아!' },
]

export function SetupScreen() {
  const profile = useGame((s) => s.profile)
  const [name, setName] = useState(profile.nickname)
  const [charId, setCharId] = useState(profile.characterId)
  const [fav, setFav] = useState<Favorite>(profile.favorite)
  const ch = getCharacter(charId)
  const trimmed = name.trim()

  const enter = () => {
    if (!trimmed) return
    unlockAudio()
    const g = useGame.getState()
    const first = !g.hasSave || !g.profile.nickname
    g.setProfile({ nickname: trimmed.slice(0, 10), characterId: charId, favorite: fav })
    teleport(SPAWN.x, 0.12, SPAWN.z, SPAWN.yaw)
    player.mode = 'free'
    cam.yaw = 0.18
    cam.pitch = 0.36
    cam.targetDist = 9.5
    clearKeys()
    ;(document.activeElement as HTMLElement | null)?.blur()
    g.setPhase('playing')
    setTimeout(() => sfx.chime(), 300)
    setTimeout(() => g.toast(`${trimmed} 동창, 15년 만의 등교를 환영해!`, 'good', '🎒'), 900)
    setTimeout(() => g.toast(first ? `엄마가 준 용돈 ${won(g.money)}이 있어요. (가상 재화)` : `지갑에 ${won(g.money)}이 남아 있어요.`, 'info', '🪙'), 2600)
    setTimeout(() => g.toast('횡단보도를 건너 학교로! 문방구도 바로 뒤에 있어요.', 'info', '🚸'), 4700)
  }

  return (
    <div className="setup-backdrop">
      <div className="setup-card">
        <div className="setup-left">
          <span className="ribbon">🎒 내 캐릭터 미리보기</span>
          <CharacterPreview charId={charId} />
          <div className="tag-preview">
            <div className="school">밀리초등학교 6학년 · 학습만화 동창회</div>
            <div className="name">{trimmed || '이름을 적어줘'}</div>
          </div>
        </div>
        <div className="setup-right">
          <h2>동창 명찰 만들기</h2>
          <p className="desc">15년 전 그 시절로! 동창들이 알아볼 수 있게 이름을 적고 캐릭터를 골라줘.</p>

          <div className="field-label">
            이름 (닉네임) <small>{trimmed.length}/10</small>
          </div>
          <input
            className="name-input"
            value={name}
            maxLength={10}
            placeholder="예) 마법소년철수"
            autoFocus
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) enter()
            }}
          />

          <div className="field-label">
            캐릭터 고르기 <small>{ch.desc}</small>
          </div>
          <div className="char-grid">
            {CHARACTERS.map((c) => (
              <button
                key={c.id}
                className={`char-btn ${c.id === charId ? 'on' : ''}`}
                onClick={() => {
                  sfx.click()
                  setCharId(c.id)
                }}
              >
                <span className="char-swatch" style={{ background: c.look.shirt }}>
                  <i style={{ background: c.look.bag }} />
                </span>
                <span>
                  <b>{c.title}</b>
                  <span>{c.desc}</span>
                </span>
              </button>
            ))}
          </div>

          <div className="field-label">
            제일 좋아했던 학습만화 <small>나중에 반 배정에 쓰여요 (선택)</small>
          </div>
          <div className="fav-row">
            {FAVS.map((f) => (
              <button
                key={String(f.id)}
                className={`fav-chip ${fav === f.id ? 'on' : ''}`}
                onClick={() => {
                  sfx.click()
                  setFav(fav === f.id ? null : f.id)
                }}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="setup-actions">
            <button className="btn-ghost" onClick={() => useGame.getState().setPhase('title')}>
              ← 처음으로
            </button>
            <button className="btn-primary" disabled={!trimmed} onClick={enter}>
              등교하기! 🎒
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function CharacterPreview({ charId }: { charId: string }) {
  return (
    <Canvas className="preview-canvas" dpr={[1, 2]} camera={{ fov: 30, position: [0, 1.25, 4.6] }} flat shadows>
      <hemisphereLight args={['#fff7e0', '#d9b36a', 1.6]} />
      <directionalLight position={[2.5, 4, 3]} intensity={2.4} castShadow shadow-mapSize={[1024, 1024]} />
      <Turntable charId={charId} />
      <mesh rotation-x={-Math.PI / 2} position-y={0} receiveShadow>
        <circleGeometry args={[1.25, 40]} />
        <meshStandardMaterial color="#ffe38a" roughness={1} />
      </mesh>
    </Canvas>
  )
}

function Turntable({ charId }: { charId: string }) {
  const g = useRef<THREE.Group>(null)
  const look = useMemo(() => getCharacter(charId).look, [charId])
  const motion = useRef<Motion>({ speed: 0, grounded: true, vy: 0, pose: 'stand' })
  const hop = useRef({ t: 0, id: charId })
  useFrame(({ camera }, dt) => {
    if (!g.current) return
    g.current.rotation.y += dt * 0.6
    if (hop.current.id !== charId) {
      hop.current = { t: 0, id: charId }
    }
    hop.current.t += dt
    const t = hop.current.t
    const h = t < 0.45 ? Math.sin((t / 0.45) * Math.PI) * 0.35 : 0
    g.current.position.y = h
    motion.current.grounded = h < 0.01
    motion.current.vy = t < 0.22 ? 1 : -1
    motion.current.pose = t > 0.45 && t < 1.6 ? 'cheer' : 'stand'
    camera.lookAt(0, 0.85, 0)
  })
  return (
    <group ref={g}>
      <CharacterModel key={charId} look={look} motion={motion} />
    </group>
  )
}
