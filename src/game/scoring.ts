import { bookingScore, type BookingState } from './booking'
import type { BoardingOutcome } from './station'

export interface FinalScore {
  booking: number
  boarding: number
  time: number
  total: number
  rank: 'Tatkal Legend' | 'Platform Pro' | 'Nearly Home' | 'Long Way Home'
}

export function computeFinalScore(
  booking: BookingState,
  outcome: BoardingOutcome,
  stationSeconds: number,
): FinalScore {
  const bookingPoints = bookingScore(booking)
  const boardingPoints = outcome.kind === 'full' || outcome.kind === 'partial' ? outcome.points : 0
  const timePoints =
    outcome.kind === 'full' ? Math.max(0, Math.round((50 - stationSeconds) * 12)) : 0
  const total = bookingPoints + boardingPoints + timePoints
  const rank =
    total >= 1150
      ? 'Tatkal Legend'
      : total >= 850
        ? 'Platform Pro'
        : total >= 550
          ? 'Nearly Home'
          : 'Long Way Home'
  return { booking: bookingPoints, boarding: boardingPoints, time: timePoints, total, rank }
}
