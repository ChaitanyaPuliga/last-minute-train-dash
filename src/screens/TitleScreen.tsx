import { playSfx } from '../game/audio'
import { DIFFICULTIES, MODES, STATION_LEVELS, type RunConfig } from '../game/config'
import { t } from '../game/i18n'

interface TitleScreenProps {
  config: RunConfig
  onConfigChange: (config: RunConfig) => void
  onStart: (config: RunConfig) => void
  debug?: {
    onBooking: () => void
    onPass: () => void
    onStation: () => void
    onWin: () => void
    onScramble: () => void
    onLost: () => void
  }
}

const BOARD_ROWS = [
  { number: '12782', name: 'GAUTAMI EXP', platform: 'PF 2', status: 'ON TIME' },
  { number: '12728', name: 'GODAVARI EXP', platform: 'PF 3', status: 'RESCHEDULED' },
  { number: '17228', name: 'GOLCONDA EXP', platform: 'PF 1', status: 'DELAYED' },
  { number: '12727', name: 'GODAVARI EXP', platform: 'PF 2', status: 'ON TIME' },
]

export function TitleScreen({ config, onConfigChange, onStart, debug }: TitleScreenProps) {
  const update = (patch: Partial<RunConfig>) => onConfigChange({ ...config, ...patch })
  return (
    <main className="title-screen">
      <div className="title-glow" aria-hidden="true" />
      <div className="title-rail" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>

      <section className="title-hero">
        <div className="title-copy">
          <p className="title-eyebrow">LARPATHON 2026 · A PLAYABLE COMPLAINT</p>
          <h1 className="title-headline">
            <span>Last-Minute</span>
            <span>Train Dash</span>
          </h1>
          <p className="title-subhead">Tatkal Nightmare</p>
          <p className="title-blurb">
            Book the ticket while the portal actively despises you. Then cross the junction and
            find the one train that will actually take you home.
          </p>
          <section className="run-setup" aria-label="Run setup">
            <label>
              Difficulty
              <select value={config.difficulty} onChange={(event) => update({ difficulty: event.target.value as RunConfig['difficulty'] })}>
                {DIFFICULTIES.map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </select>
            </label>
            <label>
              Mode
              <select value={config.mode} onChange={(event) => update({ mode: event.target.value as RunConfig['mode'] })}>
                {MODES.map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </select>
            </label>
            <label>
              Station
              <select value={config.stationLevel} onChange={(event) => update({ stationLevel: event.target.value as RunConfig['stationLevel'] })}>
                {STATION_LEVELS.map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </select>
            </label>
            <label>
              Passengers
              <input
                type="number"
                min={1}
                max={6}
                value={config.passengers}
                onChange={(event) => update({ passengers: Math.min(6, Math.max(1, Number(event.target.value) || 1)) })}
              />
            </label>
            <label className="run-setup__check">
              <input
                type="checkbox"
                checked={config.hints}
                onChange={(event) => update({ hints: event.target.checked })}
              />
              Hints
            </label>
            <label>
              Contrast
              <select value={config.contrast} onChange={(event) => update({ contrast: event.target.value as RunConfig['contrast'] })}>
                <option value="normal">Normal</option>
                <option value="high">High</option>
              </select>
            </label>
            <label>
              Text size
              <select value={config.textSize} onChange={(event) => update({ textSize: event.target.value as RunConfig['textSize'] })}>
                <option value="normal">Normal</option>
                <option value="large">Large</option>
              </select>
            </label>
            <label>
              Language
              <select value={config.language} onChange={(event) => update({ language: event.target.value as RunConfig['language'] })}>
                <option value="en">English</option>
                <option value="hi">Hindi</option>
              </select>
            </label>
          </section>

          <div className="title-actions">
            <button
              type="button"
              className="button button--signal button--large"
              onClick={() => {
                playSfx('chime')
                onStart(config)
              }}
            >
              {t(config.language, 'start')}
            </button>
            <span className="title-actions__note">
              No sign-up · 3 minutes · Sound on for full chaos
            </span>
          </div>
        </div>

        <div className="title-visual" aria-label="A departure board and a Tatkal ticket for 12728 Godavari Express">
          <div className="departure-board">
            <div className="departure-board__head">
              <span>JUNCTION DEPARTURES</span>
              <span className="departure-board__clock">23:42</span>
            </div>
            <div className="departure-board__columns" aria-hidden="true">
              <span>TRAIN</span>
              <span>PLATFORM</span>
              <span>STATUS</span>
            </div>
            {BOARD_ROWS.map((row) => (
              <div
                key={`${row.number}-${row.platform}`}
                className={`departure-row ${row.number === '12728' ? 'is-target' : ''}`}
              >
                <span className="departure-row__train">
                  <b>{row.number}</b>
                  <small>{row.name}</small>
                </span>
                <span>{row.platform}</span>
                <span className={row.status === 'ON TIME' ? 'is-ok' : 'is-changed'}>{row.status}</span>
              </div>
            ))}
            <div className="departure-board__foot">
              <span className="departure-board__dot" />
              Announcements are not always about your train.
            </div>
          </div>

          <div className="hero-ticket">
            <div className="hero-ticket__top">
              <span>TATKAL · CONFIRMED*</span>
              <span>PNR 8401272842</span>
            </div>
            <div className="hero-ticket__main">
              <div>
                <small>TRAIN</small>
                <strong>12728</strong>
                <span>GODAVARI EXP</span>
              </div>
              <div className="hero-ticket__arrow" aria-hidden="true">
                <span />
                <b>→</b>
              </div>
              <div>
                <small>TO</small>
                <strong className="hero-ticket__dest">VISAKHAPATNAM</strong>
                <span>SLEEPER · S4 · LB 32</span>
              </div>
            </div>
            <div className="hero-ticket__bottom">
              <span>*berth confirmed until the portal changes its mind</span>
              <div className="barcode" aria-hidden="true" />
            </div>
          </div>
        </div>
      </section>

      <section className="title-acts" aria-label="Two acts">
        <article className="act-card act-card--portal">
          <div className="act-card__num">ACT 01</div>
          <div>
            <h2>Tatkal Nightmare</h2>
            <p>
              A seat counter leaks toward zero. Trap berths hide in tiny text. CAPTCHA characters
              are chosen to look alike. The bank freezes at 99%, and four SMS bubbles compete for
              your OTP.
            </p>
            <ul className="act-card__list">
              <li>Read the berth, not just the green.</li>
              <li>Re-check the checkbox the portal unchecks.</li>
              <li>Find the sender, purpose and amount.</li>
            </ul>
          </div>
        </article>
        <article className="act-card act-card--station">
          <div className="act-card__num">ACT 02</div>
          <div>
            <h2>Junction Deduction</h2>
            <p>
              Three platforms, one ticket, several trains that want to trick you. Read the number,
              direction and coach. Listen for the real PA update, then walk, climb and board.
            </p>
            <div className="keycap-row" aria-label="Controls">
              <span><kbd>←</kbd><kbd>→</kbd> or <kbd>A</kbd><kbd>D</kbd> walk</span>
              <span><kbd>↑</kbd><kbd>↓</kbd> stairs</span>
              <span><kbd>E</kbd> board</span>
              <span className="keycap-row__touch">Touch buttons on mobile</span>
            </div>
          </div>
        </article>
      </section>

      <footer className="title-footer">
        <span>Made for the 22 December 2026 LARPATHON</span>
        <span>Every trap is a real Indian railway feeling. No real tickets were booked.</span>
      </footer>

      {debug && (
        <aside className="debug-drawer" aria-label="Debug scene jumps">
          <strong>DEBUG JUMPS</strong>
          <button type="button" onClick={debug.onBooking}>Booking</button>
          <button type="button" onClick={debug.onPass}>Boarding pass</button>
          <button type="button" onClick={debug.onStation}>Junction</button>
          <button type="button" onClick={debug.onWin}>Result: full pass</button>
          <button type="button" onClick={debug.onScramble}>Result: scramble</button>
          <button type="button" onClick={debug.onLost}>Result: lost</button>
        </aside>
      )}
    </main>
  )
}
