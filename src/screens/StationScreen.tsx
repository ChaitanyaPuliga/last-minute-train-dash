import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { playSfx } from '../game/audio'
import { difficultySettings, type Difficulty, type GameMode } from '../game/config'
import {
  STATION_HEIGHT,
  STATION_WIDTH,
  renderStation,
} from '../game/renderStation'
import {
  ANNOUNCEMENTS,
  DOOR_REACH,
  STATION_DURATION,
  TICKET,
  advanceStation,
  boardTrain,
  changePlatform,
  coachDoorX,
  createStationRun,
  currentPlatformTrain,
  isDeparted,
  isInStairZone,
  movePlayer,
  type Announcement,
  type BoardingOutcome,
  type CoachLabel,
  type Platform,
  type StationRun,
} from '../game/station'

interface StationScreenProps {
  difficulty?: Difficulty
  mode?: GameMode
  onBoard: (outcome: BoardingOutcome, elapsedSeconds: number) => void
  onMissed: (elapsedSeconds: number) => void
}

interface NearestDoor {
  trainNumber: string
  coach: CoachLabel
  distance: number
  atDoor: boolean
}

interface BoardSummary {
  platform: Platform
  train:
    | {
        number: string
        name: string
        nameBoard: boolean
        destination: string
        rake: CoachLabel[]
      }
    | undefined
}

interface StationHud {
  elapsed: number
  platform: Platform
  paused: boolean
  atStairs: boolean
  nearest: NearestDoor | null
  announcement: Announcement
  announcementKey: number
  boards: BoardSummary[]
}

function nearestDoor(run: StationRun): NearestDoor | null {
  const train = currentPlatformTrain(run)
  if (!train) return null
  let best: NearestDoor | null = null
  for (const coach of train.rake) {
    if (coach === 'ENG') continue
    const distance = Math.abs(run.player.x - coachDoorX(train, coach))
    if (!best || distance < best.distance) {
      best = {
        trainNumber: train.number,
        coach,
        distance,
        atDoor: distance <= DOOR_REACH,
      }
    }
  }
  return best
}

function buildBoards(run: StationRun): BoardSummary[] {
  return ([1, 2, 3, 4, 5] as Platform[]).map((platform) => {
    const train = run.trains.find((candidate) => candidate.platform === platform)
    return {
      platform,
      train: train
        ? {
            number: train.number,
            name: train.name,
            nameBoard: train.nameBoard,
            destination: train.destination,
            rake: train.rake,
          }
        : undefined,
    }
  })
}

function makeHud(
  run: StationRun,
  announcement: Announcement,
  announcementKey: number,
  paused: boolean,
): StationHud {
  return {
    elapsed: run.elapsed,
    platform: run.player.platform,
    paused,
    atStairs: isInStairZone(run.player.x),
    nearest: nearestDoor(run),
    announcement,
    announcementKey,
    boards: buildBoards(run),
  }
}

function formatClock(seconds: number): string {
  const safe = Math.max(0, Math.ceil(seconds))
  return `00:${String(safe).padStart(2, '0')}`
}

export function StationScreen({ difficulty = 'normal', mode = 'practice', onBoard, onMissed }: StationScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const settings = difficultySettings(difficulty)
  const stationDuration =
    mode === 'practice'
      ? Math.round(settings.stationDuration * 1.25)
      : mode === 'speedrun'
        ? Math.round(settings.stationDuration * 0.7)
        : settings.stationDuration
  const [initialRun] = useState<StationRun>(() => createStationRun({ duration: stationDuration }))
  const runRef = useRef<StationRun>(initialRun)
  const keysRef = useRef({ left: false, right: false })
  const pausedRef = useRef(false)
  const finishedRef = useRef(false)
  const latestAnnouncementRef = useRef<Announcement>(ANNOUNCEMENTS[0])
  const announcementKeyRef = useRef(0)
  const lastHudAtRef = useRef(0)
  const noticeTimerRef = useRef<number | null>(null)
  const onBoardRef = useRef(onBoard)
  const onMissedRef = useRef(onMissed)
  const actionRef = useRef({ level: (_direction: 'up' | 'down') => {}, board: () => {} })

  const [notice, setNotice] = useState<string | null>(null)
  const [hud, setHud] = useState<StationHud>(() =>
    makeHud(initialRun, ANNOUNCEMENTS[0], 0, false),
  )

  useEffect(() => {
    onBoardRef.current = onBoard
    onMissedRef.current = onMissed
  }, [onBoard, onMissed])

  const showNotice = useCallback((message: string) => {
    setNotice(message)
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current)
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice(null)
      noticeTimerRef.current = null
    }, 2400)
  }, [])

  const changeLevel = useCallback(
    (direction: 'up' | 'down') => {
      if (pausedRef.current || finishedRef.current) return
      const current = runRef.current
      const next = changePlatform(current, direction)
      if (next) {
        runRef.current = next
        playSfx('click')
        setHud(
          makeHud(
            next,
            latestAnnouncementRef.current,
            announcementKeyRef.current,
            pausedRef.current,
          ),
        )
        return
      }
      if (!isInStairZone(current.player.x)) {
        showNotice('Use a staircase at either end of the platform to change floors.')
      } else if (direction === 'up' && current.player.platform === 3) {
        showNotice('PF 3 is the top platform. No roof-climbing today.')
      } else if (direction === 'down' && current.player.platform === 1) {
        showNotice('PF 1 is the ground platform.')
      }
    },
    [showNotice],
  )

  const attemptBoard = useCallback(() => {
    if (pausedRef.current || finishedRef.current) return
    const outcome = boardTrain(runRef.current)
    if (outcome.kind === 'none') {
      playSfx('buzz')
      showNotice(outcome.message)
      return
    }
    finishedRef.current = true
    keysRef.current.left = false
    keysRef.current.right = false
    playSfx(outcome.kind === 'full' ? 'win' : outcome.kind === 'partial' ? 'coin' : 'fail')
    onBoardRef.current(outcome, runRef.current.elapsed)
  }, [showNotice])

  useEffect(() => {
    actionRef.current = { level: changeLevel, board: attemptBoard }
  }, [attemptBoard, changeLevel])

  const togglePause = () => {
    if (finishedRef.current) return
    pausedRef.current = !pausedRef.current
    keysRef.current.left = false
    keysRef.current.right = false
    playSfx('click')
    setHud((previous) => ({ ...previous, paused: pausedRef.current }))
  }

  // One requestAnimationFrame loop owns movement, PA updates, departure and
  // drawing. The clock clamps gaps, so returning from a hidden tab is safe.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = STATION_WIDTH * dpr
    canvas.height = STATION_HEIGHT * dpr

    let raf = 0
    let last = performance.now()

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now

      if (!pausedRef.current && !finishedRef.current) {
        let run = runRef.current
        const direction = (keysRef.current.right ? 1 : 0) - (keysRef.current.left ? 1 : 0) as -1 | 0 | 1
        const advanced = advanceStation(run, dt)
        run = advanced.state

        for (const announcement of advanced.triggered) {
          latestAnnouncementRef.current = announcement
          announcementKeyRef.current += 1
          playSfx('chime')
        }

        run = movePlayer(run, dt, direction, settings.moveSpeed, settings.obstacleSpeed)
        runRef.current = run

        if (isDeparted(run)) {
          finishedRef.current = true
          keysRef.current.left = false
          keysRef.current.right = false
          onMissedRef.current(run.elapsed)
        }

        if (now - lastHudAtRef.current >= 80) {
          lastHudAtRef.current = now
          setHud(
            makeHud(
              run,
              latestAnnouncementRef.current,
              announcementKeyRef.current,
              pausedRef.current,
            ),
          )
        }
      }

      renderStation(ctx, runRef.current, dpr)
      raf = requestAnimationFrame(frame)
    }

    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [settings.moveSpeed, settings.obstacleSpeed])

  // Keyboard → same intents as touch controls.
  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null) => {
      const element = target as HTMLElement | null
      if (!element) return false
      const tag = element.tagName
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || element.isContentEditable
    }

    const keyDown = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target)) return
      const key = event.key.toLowerCase()
      const onButton = (event.target as HTMLElement | null)?.closest?.('button')
      if (key === 'arrowleft' || key === 'a') {
        keysRef.current.left = true
        event.preventDefault()
      } else if (key === 'arrowright' || key === 'd') {
        keysRef.current.right = true
        event.preventDefault()
      } else if (key === 'arrowup' || key === 'w') {
        event.preventDefault()
        if (!event.repeat) actionRef.current.level('up')
      } else if (key === 'arrowdown' || key === 's') {
        event.preventDefault()
        if (!event.repeat) actionRef.current.level('down')
      } else if ((key === 'e' || key === ' ' || key === 'enter') && !onButton) {
        if (key !== 'e') event.preventDefault()
        if (!event.repeat) actionRef.current.board()
      }
    }

    const keyUp = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase()
      if (key === 'arrowleft' || key === 'a') keysRef.current.left = false
      if (key === 'arrowright' || key === 'd') keysRef.current.right = false
    }

    const clearKeys = () => {
      keysRef.current.left = false
      keysRef.current.right = false
    }

    window.addEventListener('keydown', keyDown)
    window.addEventListener('keyup', keyUp)
    window.addEventListener('blur', clearKeys)
    return () => {
      window.removeEventListener('keydown', keyDown)
      window.removeEventListener('keyup', keyUp)
      window.removeEventListener('blur', clearKeys)
      if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current)
    }
  }, [])

  const pressDirection = (direction: 'left' | 'right', pressed: boolean) => {
    keysRef.current[direction] = pressed && !pausedRef.current && !finishedRef.current
  }

  const holdProps = (direction: 'left' | 'right') => ({
    onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => {
      event.preventDefault()
      try {
        event.currentTarget.setPointerCapture?.(event.pointerId)
      } catch {
        // Synthetic or already-released pointers cannot be captured; movement still works.
      }
      pressDirection(direction, true)
    },
    onPointerUp: () => pressDirection(direction, false),
    onPointerCancel: () => pressDirection(direction, false),
    onPointerLeave: () => pressDirection(direction, false),
    onContextMenu: (event: ReactMouseEvent) => event.preventDefault(),
  })

  const remaining = Math.max(0, STATION_DURATION - hud.elapsed)
  const timerUrgent = remaining <= 12
  const attentionCountdown = Math.max(0, STATION_DURATION - hud.elapsed)

  return (
    <main className="station-screen">
      <header className="station-hud">
        <div className="hud-ticket" aria-label="Your Tatkal ticket">
          <span className="hud-ticket__tag">TATKAL TICKET</span>
          <div className="hud-ticket__main">
            <strong>{TICKET.number}</strong>
            <span>{TICKET.trainName}</span>
          </div>
          <div className="hud-ticket__route">
            <span>→ {TICKET.destination}</span>
            <b>COACH {TICKET.coach}</b>
          </div>
        </div>

        <div className="hud-instruction">
          <span>YOUR ONLY JOB</span>
          <p>Find {TICKET.number}, check where it really is, board coach {TICKET.coach}.</p>
        </div>

        <div className={`hud-timer ${timerUrgent ? 'is-urgent' : ''}`} role="timer" aria-label={`${Math.ceil(remaining)} seconds until departure`}>
          <span>DEPARTURE</span>
          <strong>{formatClock(remaining)}</strong>
          <div className="hud-timer__track" aria-hidden="true">
            <div
              className="hud-timer__fill"
              style={{ width: `${Math.max(0, (remaining / STATION_DURATION) * 100)}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          className="hud-pause"
          aria-pressed={hud.paused}
          onClick={togglePause}
        >
          {hud.paused ? 'Resume' : 'Pause'}
        </button>
      </header>

      <section className="station-stage" aria-label="Junction view">
        <canvas
          ref={canvasRef}
          className="station-canvas"
          role="img"
          aria-label="Side view of three railway platforms connected by staircases at both ends. Trains stand at the platforms; your orange-jacketed commuter is on the lower platform."
        />
        <div className="stage-hint" aria-hidden="true">
          <span>PF {hud.platform}</span>
          <span>{hud.atStairs ? 'Stairs — ↑ ↓ to switch platform' : 'Stairs at both ends'}</span>
        </div>
        {hud.paused && (
          <div className="pause-curtain" role="dialog" aria-modal="true" aria-label="Game paused">
            <span className="eyebrow eyebrow--light">TIMERS STOPPED</span>
            <strong>Paused. The train will wait. This once.</strong>
            <button type="button" className="button button--signal" onClick={togglePause}>
              Resume the dash
            </button>
          </div>
        )}
      </section>

      <div className="pa-ticker" aria-live="polite">
        <span className="pa-ticker__label">
          <i aria-hidden="true" />
          STATION PA
        </span>
        <div className="pa-ticker__viewport">
          <div className="pa-ticker__track" key={hud.announcementKey}>
            <span>{hud.announcement.text}</span>
            <span aria-hidden="true">{hud.announcement.text}</span>
          </div>
        </div>
        <span className="pa-ticker__clock">{formatClock(attentionCountdown)}</span>
      </div>
      <p className="sr-only" aria-live="polite">
        {hud.announcement.text}
      </p>

      <div className="station-lower">
        <section className="platform-boards" aria-label="Live platform boards">
          <div className="section-label">
            <span>PLATFORM BOARDS</span>
            <small>Read the number, name and direction</small>
          </div>
          <div className="board-list">
            {hud.boards.map((board) => (
              <article
                key={board.platform}
                className={`station-board ${board.platform === hud.platform ? 'is-here' : ''}`}
              >
                <span className="station-board__pf">PF {board.platform}</span>
                <div className="station-board__body">
                  {board.train ? (
                    <>
                      <strong>
                        {board.train.number}
                        {board.train.nameBoard ? ` · ${board.train.name}` : ''}
                      </strong>
                      <span>→ {board.train.destination}</span>
                      <div className="station-board__coaches" aria-label="Coach order on this platform">
                        {board.train.rake.map((coach, index) => (
                          <span key={`${coach}-${index}`}>{coach}</span>
                        ))}
                      </div>
                    </>
                  ) : (
                    <>
                      <strong>NO TRAIN</strong>
                      <span>Listen for the next PA update.</span>
                    </>
                  )}
                </div>
                {board.platform === hud.platform && <em>YOU ARE HERE</em>}
              </article>
            ))}
          </div>
        </section>

        <section className="station-console" aria-label="Movement controls">
          <div className="console-readout">
            <div>
              <span>YOUR PLATFORM</span>
              <strong>PF {hud.platform}</strong>
            </div>
            <div className={`console-door ${hud.nearest?.atDoor ? 'is-ready' : ''}`}>
              <span>NEAREST DOOR</span>
              {hud.nearest ? (
                <strong>
                  {hud.nearest.trainNumber} · {hud.nearest.coach}
                  <small>
                    {hud.nearest.atDoor
                      ? 'At the door — press BOARD'
                      : 'Walk closer to the door'}
                  </small>
                </strong>
              ) : (
                <strong>
                  No train here
                  <small>Check the boards or PA.</small>
                </strong>
              )}
            </div>
          </div>

          {notice && (
            <p className="console-notice" role="status">
              {notice}
            </p>
          )}

          <div className="station-controls">
            <div className="control-pad" aria-label="Move between platforms">
              <button
                type="button"
                className={`pad-button pad-button--up ${hud.atStairs ? 'is-ready' : ''}`}
                aria-label="Walk up to the platform above using the stairs"
                onClick={() => changeLevel('up')}
              >
                <span aria-hidden="true">↑</span>
                <small>UP</small>
              </button>
              <button
                type="button"
                className="pad-button pad-button--left"
                aria-label="Walk left"
                {...holdProps('left')}
              >
                <span aria-hidden="true">←</span>
                <small>LEFT</small>
              </button>
              <button
                type="button"
                className="pad-button pad-button--down"
                aria-label="Walk down to the platform below using the stairs"
                onClick={() => changeLevel('down')}
              >
                <span aria-hidden="true">↓</span>
                <small>DOWN</small>
              </button>
              <button
                type="button"
                className="pad-button pad-button--right"
                aria-label="Walk right"
                {...holdProps('right')}
              >
                <span aria-hidden="true">→</span>
                <small>RIGHT</small>
              </button>
            </div>

            <button
              type="button"
              className={`board-button ${hud.nearest?.atDoor ? 'is-ready' : ''}`}
              onClick={attemptBoard}
            >
              <small>E · SPACE</small>
              <strong>BOARD</strong>
              <span>at a coach door</span>
            </button>
          </div>

          <p className="console-keys">
            Keyboard: <kbd>←</kbd> <kbd>→</kbd> / <kbd>A</kbd> <kbd>D</kbd> walk ·{' '}
            <kbd>↑</kbd> <kbd>↓</kbd> stairs · <kbd>E</kbd> board. On touch, hold LEFT or RIGHT.
          </p>
          <p className="sr-only">
            Player is on platform {hud.platform}. Current announcement: {hud.announcement.text}
          </p>
        </section>
      </div>
    </main>
  )
}
