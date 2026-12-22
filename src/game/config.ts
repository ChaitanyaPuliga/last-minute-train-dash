export type Difficulty = 'easy' | 'normal' | 'hard' | 'legend'

export type GameMode = 'story' | 'endless' | 'daily' | 'practice' | 'speedrun' | 'no-hints'

export type StationLevel = 'junction' | 'terminus' | 'suburban' | 'night' | 'festival'

export interface RunConfig {
  difficulty: Difficulty
  mode: GameMode
  stationLevel: StationLevel
  passengers: number
  hints: boolean
  seed: number
  contrast: 'normal' | 'high'
  textSize: 'normal' | 'large'
  language: 'en' | 'hi'
}

export const DIFFICULTIES: Difficulty[] = ['easy', 'normal', 'hard', 'legend']

export const MODES: GameMode[] = ['story', 'endless', 'daily', 'practice', 'speedrun', 'no-hints']

export const STATION_LEVELS: StationLevel[] = ['junction', 'terminus', 'suburban', 'night', 'festival']

export function defaultConfig(): RunConfig {
  return {
    difficulty: 'normal',
    mode: 'story',
    stationLevel: 'junction',
    passengers: 1,
    hints: true,
    seed: Math.floor(Math.random() * 1_000_000_000),
    contrast: 'normal',
    textSize: 'normal',
    language: 'en',
  }
}

export function dailySeed(date = new Date()): number {
  const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`
  let hash = 2166136261
  for (let i = 0; i < key.length; i += 1) {
    hash ^= key.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export function difficultySettings(difficulty: Difficulty) {
  switch (difficulty) {
    case 'easy':
      return {
        seatDropEvery: 4.2,
        preferenceFlipEvery: 8,
        captchaPenalty: 25,
        otpSeconds: 16,
        stationDuration: 60,
        trapCount: 1,
        moveSpeed: 320,
        obstacleSpeed: 180,
        timeBonus: 10,
      }
    case 'hard':
      return {
        seatDropEvery: 2,
        preferenceFlipEvery: 4,
        captchaPenalty: 45,
        otpSeconds: 10,
        stationDuration: 40,
        trapCount: 3,
        moveSpeed: 260,
        obstacleSpeed: 140,
        timeBonus: 14,
      }
    case 'legend':
      return {
        seatDropEvery: 1.5,
        preferenceFlipEvery: 3,
        captchaPenalty: 55,
        otpSeconds: 8,
        stationDuration: 35,
        trapCount: 4,
        moveSpeed: 230,
        obstacleSpeed: 120,
        timeBonus: 16,
      }
    default:
      return {
        seatDropEvery: 2.8,
        preferenceFlipEvery: 5.5,
        captchaPenalty: 35,
        otpSeconds: 12,
        stationDuration: 50,
        trapCount: 2,
        moveSpeed: 290,
        obstacleSpeed: 158,
        timeBonus: 12,
      }
  }
}
