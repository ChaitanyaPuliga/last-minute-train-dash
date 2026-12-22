import { describe, expect, it } from 'vitest'
import {
  advanceStation,
  boardTrain,
  changePlatform,
  coachDoorX,
  createStationRun,
  isInStairZone,
  movePlayer,
} from './station'

describe('station scenario', () => {
  it('starts with the booked train parked on the wrong platform', () => {
    const run = createStationRun()
    expect(run.ticket).toMatchObject({
      number: '12728',
      destination: 'VISAKHAPATNAM',
      coach: 'S4',
    })
    const target = run.trains.find((train) => train.number === '12728')!
    expect(target.platform).toBe(5)
  })

  it('applies real PA updates to the same train data the player boards', () => {
    const initial = createStationRun()
    const { state } = advanceStation(initial, 9.1)
    const target = state.trains.find((train) => train.number === '12728')!
    const decoy = state.trains.find((train) => train.number === '17228')!
    expect(target.platform).toBe(1)
    expect(decoy.platform).toBe(5)
    expect(state.triggered.at(-1)?.text).toContain('rescheduled from PF 5 to PF 1')
  })

  it('keeps platform assignments unchanged for a noise announcement', () => {
    const before = advanceStation(createStationRun(), 21).state
    const after = advanceStation(before, 0.1).state
    expect(after.trains.map((train) => [train.number, train.platform])).toEqual(
      before.trains.map((train) => [train.number, train.platform]),
    )
    expect(after.triggered.at(-1)?.kind).toBe('noise')
  })
})

describe('platform movement', () => {
  it('only switches platforms inside a foot-over-bridge stair zone', () => {
    const start = createStationRun()
    expect(isInStairZone(start.player.x)).toBe(true)
    expect(changePlatform(start, 'up')?.player.platform).toBe(2)
    const middle = changePlatform(start, 'up')!
    const top = changePlatform(changePlatform(changePlatform(middle, 'up')!, 'up')!, 'up')!
    expect(changePlatform(top, 'up')).toBeNull()
    const away = { ...start, player: { ...start.player, x: 500 } }
    expect(changePlatform(away, 'up')).toBeNull()
  })

  it('moves smoothly, slows at crowds, and stays inside the platform', () => {
    const start = { ...createStationRun(), player: { x: 500, platform: 1 as const } }
    const moved = movePlayer(start, 1, 1)
    expect(moved.player.x).toBeGreaterThan(700)
    expect(moved.player.x).toBeLessThan(780)
    const farLeft = movePlayer({ ...start, player: { x: 60, platform: 1 } }, 1, -1)
    expect(farLeft.player.x).toBeGreaterThanOrEqual(44)
  })
})

describe('boarding decision', () => {
  function afterSwap() {
    return advanceStation(createStationRun(), 9.2).state
  }

  it('gives a full pass for the right train and right coach', () => {
    const run = afterSwap()
    const target = run.trains.find((train) => train.number === '12728')!
    const state = { ...run, player: { x: coachDoorX(target, 'S4'), platform: target.platform } }
    const outcome = boardTrain(state)
    expect(outcome.kind).toBe('full')
    expect(outcome.message).toContain('S4')
  })

  it('gives a scramble board for the right train but the wrong coach', () => {
    const run = afterSwap()
    const target = run.trains.find((train) => train.number === '12728')!
    const state = { ...run, player: { x: coachDoorX(target, 'S5'), platform: target.platform } }
    const outcome = boardTrain(state)
    expect(outcome.kind).toBe('partial')
    expect(outcome.message.toLowerCase()).toContain('coach')
  })

  it('loses the player on the opposite-direction look-alike train', () => {
    const run = createStationRun()
    const decoy = run.trains.find((train) => train.number === '12727')!
    const state = { ...run, player: { x: coachDoorX(decoy, 'S4'), platform: decoy.platform } }
    const outcome = boardTrain(state)
    expect(outcome.kind).toBe('fail')
    expect(outcome.message).toContain('HYDERABAD')
    expect(outcome.message).toContain('12727')
  })

  it('refuses to board the engine or an empty stretch of platform', () => {
    const run = createStationRun()
    const decoy = run.trains.find((train) => train.number === '12727')!
    const engine = { ...run, player: { x: coachDoorX(decoy, 'ENG'), platform: decoy.platform } }
    expect(boardTrain(engine).kind).toBe('none')
    const empty = { ...run, player: { x: 100, platform: decoy.platform } }
    expect(boardTrain(empty).kind).toBe('none')
  })
})
