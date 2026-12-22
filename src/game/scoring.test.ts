import { describe, expect, it } from 'vitest'
import { createBookingState } from './booking'
import { computeFinalScore } from './scoring'
import type { BoardingOutcome } from './station'

const full: BoardingOutcome = { kind: 'full', title: 'Confirmed pass', message: '', points: 650 }
const partial: BoardingOutcome = { kind: 'partial', title: 'Scramble board', message: '', points: 320 }
const fail: BoardingOutcome = { kind: 'fail', title: 'Lost in transit', message: '', points: 0 }

describe('final score', () => {
  it('rewards a full pass over a scramble, and a scramble over a wrong train', () => {
    const booking = createBookingState({ seed: 8, seatsAvailable: 7 })
    const a = computeFinalScore(booking, full, 20)
    const b = computeFinalScore(booking, partial, 20)
    const c = computeFinalScore(booking, fail, 20)
    expect(a.total).toBeGreaterThan(b.total)
    expect(b.total).toBeGreaterThan(c.total)
    expect(a.total).toBe(a.booking + a.boarding + a.time)
    expect(c.total).toBe(c.booking + c.boarding + c.time)
  })

  it('adds a station time bonus only for a successful boarding', () => {
    const booking = createBookingState({ seed: 8 })
    const quick = computeFinalScore(booking, full, 18)
    const slow = computeFinalScore(booking, full, 40)
    expect(quick.time).toBeGreaterThan(slow.time)
    expect(computeFinalScore(booking, partial, 18).time).toBe(0)
  })

  it('labels the run from its total score', () => {
    const booking = createBookingState({ seed: 8, seatsAvailable: 10 })
    expect(computeFinalScore(booking, full, 18).rank).toBe('Tatkal Legend')
    expect(computeFinalScore(booking, fail, 40).rank).toBe('Long Way Home')
  })
})
