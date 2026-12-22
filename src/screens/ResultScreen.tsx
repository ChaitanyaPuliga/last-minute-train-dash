import { useEffect, type CSSProperties } from 'react'
import { playSfx } from '../game/audio'
import { BASE_FARE, selectedSeat, type BookingFailure, type BookingState } from '../game/booking'
import { computeFinalScore } from '../game/scoring'
import type { BoardingOutcome } from '../game/station'
import type { RunSummary } from '../game/achievements'
import { ACHIEVEMENTS } from '../game/achievements'
import type { LeaderboardEntry } from '../game/leaderboard'

interface ResultScreenProps {
  booking: BookingState
  outcome: BoardingOutcome | null
  stationSeconds: number
  summary: RunSummary | null
  achievements: string[]
  leaderboard: LeaderboardEntry[]
  onRetry: () => void
  onHome: () => void
  onNextRound?: () => void
}

type ConfettiStyle = CSSProperties & {
  '--x': string
  '--delay': string
  '--spin': string
  '--drift': string
  '--fall': string
}

const CONFETTI_COLORS = ['#ff7a3d', '#f4c95d', '#5bd18b', '#f4e8d2', '#e24b36', '#6eb5ff']
const CONFETTI_PIECES: ConfettiStyle[] = Array.from({ length: 30 }, (_, index) => ({
  '--x': `${(index * 37) % 100}%`,
  '--delay': `${((index * 13) % 17) / 10}s`,
  '--spin': `${360 + ((index * 71) % 540)}deg`,
  '--drift': `${((index % 7) - 3) * 26}px`,
  '--fall': `${3.1 + ((index * 7) % 11) / 10}s`,
  left: `${(index * 37) % 100}%`,
  background: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
  animationDelay: `${((index * 13) % 17) / 10}s`,
}))

const BOOKING_FAILURE_COPY: Record<BookingFailure, { label: string; title: string; detail: string }> = {
  waitlist: {
    label: 'BOOKING FAILED · WAITLIST',
    title: 'Waitlisted.',
    detail: 'The portal took your details, your optimism, and your confirmed berth. You get WL 47.',
  },
  session: {
    label: 'BOOKING FAILED · SESSION',
    title: 'Session expired.',
    detail: 'You paused to think. The portal interpreted that as abandonment and closed the page.',
  },
  otp: {
    label: 'BOOKING FAILED · OTP',
    title: 'The OTP expired.',
    detail: 'The bank timer ran out while four SMS bubbles argued over which code was real.',
  },
}

function Confetti() {
  return (
    <div className="confetti" aria-hidden="true">
      {CONFETTI_PIECES.map((style, index) => (
        <span key={index} style={style} />
      ))}
    </div>
  )
}

export function ResultScreen({
  booking,
  outcome,
  stationSeconds,
  summary,
  achievements,
  leaderboard,
  onRetry,
  onHome,
  onNextRound,
}: ResultScreenProps) {
  const seat = selectedSeat(booking)

  useEffect(() => {
    if (achievements.length > 0) playSfx('achievement')
  }, [achievements.length])

  if (outcome === null) {
    const failure = booking.failure ?? 'waitlist'
    const copy = BOOKING_FAILURE_COPY[failure]
    return (
      <main className="result-screen result-screen--fail">
        <section className="result-card" aria-labelledby="result-title">
          <p className="result-kicker">{copy.label}</p>
          <div className="result-big-mark" aria-hidden="true">
            {failure === 'waitlist' ? 'WL' : failure === 'session' ? '00:00' : '••••••'}
          </div>
          <h1 id="result-title">{copy.title}</h1>
          <p className="result-message">{booking.failDetail || copy.detail}</p>
          <p className="result-reason">
            {failure === 'waitlist' && 'Seat counter: 0. No confirmed berth, no train, no home this weekend.'}
            {failure === 'session' && 'The portal hates silence more than it hates you.'}
            {failure === 'otp' && 'Reading the sender and the purpose is faster than guessing.'}
          </p>
          <div className="result-actions">
            <button
              type="button"
              className="button button--signal button--large"
              onClick={() => {
                playSfx('click')
                onRetry()
              }}
            >
              Try booking again
            </button>
            <button type="button" className="button button--ghost-light" onClick={onHome}>
              Back to title
            </button>
          </div>
        </section>
      </main>
    )
  }

  const score = computeFinalScore(booking, outcome, stationSeconds)
  const isFull = outcome.kind === 'full'
  const isPartial = outcome.kind === 'partial'
  const isFail = outcome.kind === 'fail'
  const missedTrain = isFail && !outcome.trainNumber

  const kicker = isFull
    ? 'CONFIRMED PASS · YOU ACTUALLY READ'
    : isPartial
      ? 'SCRAMBLE BOARD · HALF A VICTORY'
      : missedTrain
        ? 'MISSED DEPARTURE · THE TRAIN LEFT'
        : 'LOST IN TRANSIT · WRONG TRAIN'
  const title = isFull
    ? 'You made it home.'
    : isPartial
      ? 'You are on board. Sort of.'
      : missedTrain
        ? 'The train did not wait.'
        : 'Wrong train. Long night.'
  const notes = isFull
    ? 'Confirmed seat, correct coach, and the right Visakhapatnam-bound train. Read the board, ignored the noise, and got home.'
    : isPartial
      ? 'You found the right train but not the right coach. You will reach home, just after dragging a heavy bag through the vestibule.'
      : missedTrain
        ? '12728 left for Visakhapatnam from PF 1 while you were still decoding the boards. The next Tatkal opens in 47 days.'
        : `The ticket said 12728 Godavari Exp to Visakhapatnam. You boarded ${outcome.trainNumber ?? 'a different train'}${outcome.destination ? `, heading to ${outcome.destination}` : ''}.`

  return (
    <main className={`result-screen ${isFail ? 'result-screen--fail' : ''}`}>
      {isFull && <Confetti />}
      <section className="result-card" aria-labelledby="result-title">
        <p className="result-kicker">{kicker}</p>
        <h1 id="result-title">{title}</h1>
        <p className="result-message">{outcome.message}</p>
        <p className="result-reason">{notes}</p>

        {isFail && (
          <div className="result-swap">
            <span>YOU HELD</span>
            <strong>12728 → VISAKHAPATNAM · S4</strong>
            <span>{missedTrain ? 'YOU MISSED' : 'YOU BOARDED'}</span>
            <strong>
              {missedTrain
                ? 'THE 23:59 DEPARTURE FROM PF 1'
                : `${outcome.trainNumber ?? '—'} → ${outcome.destination ?? 'SOMEWHERE ELSE'}`}
            </strong>
          </div>
        )}

        <div className="result-ticket-line">
          <span>{booking.seats_available} seats still trusted you</span>
          <span>Coach {seat?.coach ?? 'S4'} · berth {seat?.berth ?? 'LB'} · seat {seat?.number ?? 32}</span>
          <span>Paid ₹{booking.fees.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
        </div>

        <div className="result-score">
          <div className="result-score__rank">
            <span>RUN RANK</span>
            <strong>{score.rank}</strong>
          </div>
          <div className="result-score__total">
            <span>TOTAL</span>
            <strong>{score.total}</strong>
            <small>/ 1,566</small>
          </div>
        </div>

        <div className="result-breakdown" aria-label="Score breakdown">
          <div>
            <span>Booking survival</span>
            <strong>{score.booking}</strong>
          </div>
          <div>
            <span>Boarding outcome</span>
            <strong>{score.boarding}</strong>
          </div>
          <div>
            <span>Station speed bonus</span>
            <strong>{score.time}</strong>
          </div>
        </div>

        {summary && (
          <div className="result-analytics">
            <span>RUN ANALYTICS</span>
            <div><b>Seats left</b><span>{booking.seats_available}</span></div>
            <div><b>CAPTCHA retries</b><span>{summary.captchaWrong}</span></div>
            <div><b>OTP retries</b><span>{summary.otpAttempts}</span></div>
            <div><b>Hints used</b><span>{summary.hintsUsed}</span></div>
            <div><b>Traps hit</b><span>{summary.trapsHit}</span></div>
            <div><b>Passengers</b><span>{summary.passengers}</span></div>
          </div>
        )}

        <p className="result-tip">
          {isFull
            ? 'Next time: try booking with more seats intact for a bigger score.'
            : isPartial
              ? 'The coach order board tells you which end S4 is on before you run.'
              : 'Check the number, the direction and the latest PA announcement before boarding.'}
        </p>

        {onNextRound && (
          <div className="result-actions">
            <button
              type="button"
              className="button button--signal button--large"
              onClick={() => {
                playSfx('click')
                onNextRound()
              }}
            >
              Next round
            </button>
          </div>
        )}
        {achievements.length > 0 && (
          <div className="result-achievements">
            <span>UNLOCKED</span>
            {achievements.map((id) => {
              const item = ACHIEVEMENTS.find((entry) => entry.id === id)
              return item ? <strong key={id}>{item.title}</strong> : null
            })}
          </div>
        )}
        {leaderboard.length > 0 && (
          <div className="result-leaderboard">
            <span>TOP RUNS</span>
            {leaderboard.slice(0, 5).map((entry, index) => (
              <div key={`${entry.date}-${index}`}>
                <b>#{index + 1}</b>
                <span>{entry.total}</span>
                <small>{entry.rank} · {entry.mode}</small>
              </div>
            ))}
          </div>
        )}
        <div className="result-actions">
          <button
            type="button"
            className="button button--signal button--large"
            onClick={() => {
              playSfx('click')
              onRetry()
            }}
          >
            Book another Tatkal
          </button>
          <button type="button" className="button button--ghost-light" onClick={onHome}>
            Back to title
          </button>
        </div>
        <p className="result-footnote">
          A full fare of ₹{BASE_FARE.toLocaleString('en-IN')} was not actually charged. Your stress was free.
        </p>
      </section>
    </main>
  )
}
