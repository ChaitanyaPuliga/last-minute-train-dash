import { useEffect, useState } from 'react'
import { setAudioMuted } from './game/audio'
import { createBookingState, type BookingState } from './game/booking'
import { defaultConfig, dailySeed, type RunConfig } from './game/config'
import { computeFinalScore } from './game/scoring'
import { evaluateAchievements, type RunSummary } from './game/achievements'
import { writeLeaderboardEntry, type LeaderboardEntry } from './game/leaderboard'
import type { BoardingOutcome } from './game/station'
import { BookingScreen } from './screens/BookingScreen'
import { PassScreen } from './screens/PassScreen'
import { ResultScreen } from './screens/ResultScreen'
import { StationScreen } from './screens/StationScreen'
import { TitleScreen } from './screens/TitleScreen'

type Phase = 'title' | 'booking' | 'pass' | 'station' | 'result'

interface BootState {
  phase: Phase
  booking: BookingState | null
  outcome: BoardingOutcome | null
  stationSeconds: number
  debug: boolean
}

const FULL_OUTCOME: BoardingOutcome = {
  kind: 'full',
  title: 'Confirmed pass',
  message:
    'You boarded 12728 Godavari Exp in coach S4, berth LB · 32. Home is actually within reach.',
  points: 650,
  trainNumber: '12728',
  coach: 'S4',
  destination: 'VISAKHAPATNAM',
}

const PARTIAL_OUTCOME: BoardingOutcome = {
  kind: 'partial',
  title: 'Scramble board',
  message:
    'Right train, wrong coach: you scrambled into S5 instead of S4. Walk 2 coaches inside with your heavy bag.',
  points: 320,
  trainNumber: '12728',
  coach: 'S5',
  destination: 'VISAKHAPATNAM',
}

const LOST_OUTCOME: BoardingOutcome = {
  kind: 'fail',
  title: 'Lost in transit',
  message:
    'You boarded 12727 Godavari Exp — now heading to HYDERABAD. That was the opposite-direction look-alike.',
  points: 0,
  trainNumber: '12727',
  coach: 'S4',
  destination: 'HYDERABAD',
}

function completedBooking(seed = 20261222): BookingState {
  const base = createBookingState({ seed })
  const chosen =
    base.seats.find((seat) => seat.coach === 'S4' && seat.status === 'available') ??
    base.seats.find((seat) => seat.status === 'available')!
  return {
    ...base,
    step: 'done',
    seats_available: 7,
    selectedCoach: chosen.coach,
    selectedSeatId: chosen.id,
    insuranceChoice: 'no',
    extrasChecked: false,
    autoRecheckDone: true,
    fees: 1455,
    elapsed: 46,
    captcha: { ...base.captcha, wrong: 1 },
  }
}

function readBoot(): BootState {
  const params = new URLSearchParams(window.location.search)
  const debug = params.get('debug') === '1'
  const scene = debug ? params.get('scene') : null

  switch (scene) {
    case 'booking':
      return { phase: 'booking', booking: null, outcome: null, stationSeconds: 0, debug }
    case 'pass':
      return {
        phase: 'pass',
        booking: completedBooking(),
        outcome: null,
        stationSeconds: 0,
        debug,
      }
    case 'station':
      return {
        phase: 'station',
        booking: completedBooking(),
        outcome: null,
        stationSeconds: 0,
        debug,
      }
    case 'result-win':
      return {
        phase: 'result',
        booking: completedBooking(),
        outcome: FULL_OUTCOME,
        stationSeconds: 26,
        debug,
      }
    case 'result-scramble':
      return {
        phase: 'result',
        booking: completedBooking(),
        outcome: PARTIAL_OUTCOME,
        stationSeconds: 31,
        debug,
      }
    case 'result-lost':
      return {
        phase: 'result',
        booking: completedBooking(),
        outcome: LOST_OUTCOME,
        stationSeconds: 29,
        debug,
      }
    default:
      return { phase: 'title', booking: null, outcome: null, stationSeconds: 0, debug }
  }
}

function readMuted(): boolean {
  try {
    return window.localStorage.getItem('lmd-muted') === '1'
  } catch {
    return false
  }
}

function readRunConfig(): RunConfig {
  const base = defaultConfig()
  try {
    const raw = window.localStorage.getItem('lmd-config')
    if (!raw) return base
    const parsed = JSON.parse(raw) as Partial<RunConfig>
    return {
      ...base,
      ...parsed,
      seed: parsed.mode === 'daily' ? dailySeed() : (parsed.seed ?? base.seed),
    }
  } catch {
    return base
  }
}

export default function App() {
  const [boot] = useState<BootState>(readBoot)
  const [phase, setPhase] = useState<Phase>(boot.phase)
  const [booking, setBooking] = useState<BookingState | null>(boot.booking)
  const [outcome, setOutcome] = useState<BoardingOutcome | null>(boot.outcome)
  const [stationSeconds, setStationSeconds] = useState(boot.stationSeconds)
  const [muted, setMuted] = useState(readMuted)
  const [config, setConfig] = useState<RunConfig>(() => readRunConfig())
  const [lastSummary, setLastSummary] = useState<RunSummary | null>(null)
  const [unlockedAchievements, setUnlockedAchievements] = useState<string[]>(() => {
    try {
      return JSON.parse(window.localStorage.getItem('lmd-achievements') || '[]')
    } catch {
      return []
    }
  })
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => {
    try {
      return JSON.parse(window.localStorage.getItem('lmd-leaderboard') || '[]')
    } catch {
      return []
    }
  })

  useEffect(() => {
    setAudioMuted(muted)
    try {
      window.localStorage.setItem('lmd-muted', muted ? '1' : '0')
    } catch {
      // Private mode / blocked storage: mute still works for this tab.
    }
  }, [muted])

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [phase])

  const resetRun = (nextConfig = config) => {
    setOutcome(null)
    setStationSeconds(0)
    const seed = nextConfig.mode === 'daily' ? dailySeed() : nextConfig.seed
    setBooking(
      createBookingState({
        difficulty: nextConfig.difficulty,
        passengers: nextConfig.passengers,
        seed,
      }),
    )
  }

  const finalizeRun = (bookingState: BookingState, outcomeValue: BoardingOutcome, seconds: number) => {
    const score = computeFinalScore(bookingState, outcomeValue, seconds)
    const summary: RunSummary = {
      bookingScore: score.booking,
      boardingPoints: score.boarding,
      timePoints: score.time,
      total: score.total,
      rank: score.rank,
      mode: config.mode,
      difficulty: config.difficulty,
      stationSeconds: seconds,
      captchaWrong: bookingState.captcha.wrong,
      otpAttempts: bookingState.otp.attempts,
      hintsUsed: bookingState.hintsUsed,
      trapsHit: bookingState.revealedTraps.length,
      outcomeKind: outcomeValue.kind,
      passengers: bookingState.passengers,
    }
    const unlocked = new Set(unlockedAchievements)
    const newlyUnlocked = evaluateAchievements(summary, unlocked)
    const nextUnlocked = [...unlockedAchievements, ...newlyUnlocked]
    setUnlockedAchievements(nextUnlocked)
    try {
      window.localStorage.setItem('lmd-achievements', JSON.stringify(nextUnlocked))
    } catch {
      // Ignore storage failures.
    }
    const entry = writeLeaderboardEntry({
      total: score.total,
      rank: score.rank,
      mode: config.mode,
      difficulty: config.difficulty,
      stationSeconds: seconds,
      date: new Date().toISOString(),
    })
    setLeaderboard(entry)
    setLastSummary(summary)
  }

  const startGame = (nextConfig?: RunConfig) => {
    if (nextConfig) {
      setConfig(nextConfig)
      try {
        window.localStorage.setItem('lmd-config', JSON.stringify(nextConfig))
      } catch {
        // Ignore storage failures.
      }
      resetRun(nextConfig)
    } else {
      resetRun()
    }
    setPhase('booking')
  }

  const goHome = () => {
    setOutcome(null)
    setStationSeconds(0)
    setBooking(null)
    setPhase('title')
  }

  const retryFromBookingFailure = () => {
    resetRun()
    setPhase('booking')
  }

  const debugStart = (scene: 'booking' | 'pass' | 'station' | 'win' | 'scramble' | 'lost') => {
    setOutcome(null)
    setStationSeconds(0)
    if (scene === 'booking') {
      setBooking(null)
      setPhase('booking')
      return
    }
    setBooking(completedBooking())
    if (scene === 'pass') {
      setPhase('pass')
    } else if (scene === 'station') {
      setPhase('station')
    } else {
      setOutcome(scene === 'win' ? FULL_OUTCOME : scene === 'scramble' ? PARTIAL_OUTCOME : LOST_OUTCOME)
      setStationSeconds(scene === 'win' ? 26 : scene === 'scramble' ? 31 : 29)
      setPhase('result')
    }
  }

  return (
    <div
      className={`app ${config.contrast === 'high' ? 'is-high-contrast' : ''} ${config.textSize === 'large' ? 'is-large-text' : ''}`}
      data-phase={phase}
      lang={config.language === 'hi' ? 'hi' : 'en'}
    >
      <button
        type="button"
        className={`mute-button ${muted ? 'is-muted' : ''}`}
        aria-pressed={muted}
        aria-label={muted ? 'Turn sound on' : 'Mute sound'}
        onClick={() => setMuted((value) => !value)}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
          <path
            d="M4 9.5h3.4L12 5.6v12.8l-4.6-3.9H4z"
            fill="currentColor"
          />
          {muted ? (
            <path
              d="M16 9l5 6M21 9l-5 6"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          ) : (
            <>
              <path
                d="M15.5 8.6a5 5 0 010 6.8"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
              <path
                d="M18.2 6.3a8.4 8.4 0 010 11.4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                opacity=".65"
              />
            </>
          )}
        </svg>
        <span>{muted ? 'Sound off' : 'Sound on'}</span>
      </button>

      {phase === 'title' && (
        <TitleScreen
          config={config}
          onConfigChange={(next) => {
            setConfig(next)
            try {
              window.localStorage.setItem('lmd-config', JSON.stringify(next))
            } catch {
              // Ignore storage failures.
            }
          }}
          onStart={startGame}
          debug={
            boot.debug
              ? {
                  onBooking: () => debugStart('booking'),
                  onPass: () => debugStart('pass'),
                  onStation: () => debugStart('station'),
                  onWin: () => debugStart('win'),
                  onScramble: () => debugStart('scramble'),
                  onLost: () => debugStart('lost'),
                }
              : undefined
          }
        />
      )}

      {phase === 'booking' && (
        <BookingScreen
          config={config}
          onComplete={(state) => {
            setBooking(state)
            setPhase('pass')
          }}
          onFail={(state) => {
            setBooking(state)
            setOutcome(null)
            setPhase('result')
          }}
        />
      )}

      {phase === 'pass' && booking && (
        <PassScreen booking={booking} onContinue={() => setPhase('station')} />
      )}

      {phase === 'station' && (
        <StationScreen
          difficulty={config.difficulty}
          onBoard={(result, elapsed) => {
            if (booking) finalizeRun(booking, result, elapsed)
            setOutcome(result)
            setStationSeconds(elapsed)
            setPhase('result')
          }}
          onMissed={(elapsed) => {
            const missed: BoardingOutcome = {
              kind: 'fail',
              title: 'Missed departure',
              message:
                'The 23:59 departure of 12728 from PF 1 rolled out while you were still on the junction.',
              points: 0,
            }
            if (booking) finalizeRun(booking, missed, elapsed)
            setOutcome(missed)
            setStationSeconds(elapsed)
            setPhase('result')
          }}
        />
      )}

      {phase === 'result' && booking && (
        <ResultScreen
          booking={booking}
          outcome={outcome}
          stationSeconds={stationSeconds}
          summary={lastSummary}
          achievements={unlockedAchievements}
          leaderboard={leaderboard}
          onRetry={retryFromBookingFailure}
          onHome={goHome}
          onNextRound={
            config.mode === 'endless'
              ? () => {
                  const nextDifficulty: RunConfig['difficulty'] =
                    config.difficulty === 'easy'
                      ? 'normal'
                      : config.difficulty === 'normal'
                        ? 'hard'
                        : 'legend'
                  const nextConfig = { ...config, difficulty: nextDifficulty, seed: Math.floor(Math.random() * 1_000_000_000) }
                  setConfig(nextConfig)
                  try {
                    window.localStorage.setItem('lmd-config', JSON.stringify(nextConfig))
                  } catch {
                    // Ignore storage failures.
                  }
                  resetRun(nextConfig)
                  setPhase('booking')
                }
              : undefined
          }
        />
      )}
    </div>
  )
}
