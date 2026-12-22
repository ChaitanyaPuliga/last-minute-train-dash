import { useEffect, useReducer, useRef, useState, type FormEvent } from 'react'
import { CaptchaCanvas } from '../components/CaptchaCanvas'
import {
  BANK_FREEZE_SECONDS,
  BASE_FARE,
  COACHES,
  IDLE_EXPIRE,
  IDLE_WARN,
  INSURANCE_FARE,
  OTP_SECONDS,
  bookingReducer,
  createBookingState,
  selectedSeat,
  type BookingState,
  type CoachCode,
} from '../game/booking'
import { playSfx } from '../game/audio'
import { defaultConfig, dailySeed, type RunConfig } from '../game/config'

interface BookingScreenProps {
  config?: RunConfig
  onComplete: (state: BookingState) => void
  onFail: (state: BookingState) => void
}

const STEP_ORDER = ['seats', 'captcha', 'checkout', 'otp'] as const
const STEP_LABELS: Record<(typeof STEP_ORDER)[number], string> = {
  seats: 'Berth',
  captcha: 'CAPTCHA',
  checkout: 'Payment',
  otp: 'OTP',
}

function stepPosition(step: BookingState['step']): number {
  if (step === 'paying') return 2
  const index = STEP_ORDER.indexOf(step as (typeof STEP_ORDER)[number])
  return index < 0 ? 3 : index
}

function formatMoney(value: number): string {
  return `₹${value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function BookingScreen({ config = defaultConfig(), onComplete, onFail }: BookingScreenProps) {
  const [state, dispatch] = useReducer(bookingReducer, undefined, () =>
    createBookingState({
      difficulty: config.difficulty,
      passengers: config.passengers,
      seed: config.mode === 'daily' ? dailySeed() : config.seed,
    }),
  )
  const [noDodged, setNoDodged] = useState(false)
  const [audioMessage, setAudioMessage] = useState<string | null>(null)
  const notifiedRef = useRef(false)
  const previousStepRef = useRef(state.step)
  const previousSeatsRef = useRef(state.seats_available)
  const previousToastRef = useRef<string | null>(null)
  const captchaInputRef = useRef<HTMLInputElement>(null)
  const otpInputRef = useRef<HTMLInputElement>(null)

  // Single game clock for every Phase 1 timer. It runs at 10 Hz, pauses in a
  // hidden tab, and clamps large frame gaps so returning never costs a run.
  useEffect(() => {
    let raf = 0
    let last = performance.now()
    let accumulated = 0
    const frame = (now: number) => {
      const rawDt = Math.min(0.25, (now - last) / 1000)
      last = now
      if (!document.hidden) {
        accumulated += rawDt
        if (accumulated >= 0.1) {
          dispatch({ type: 'TICK', dt: accumulated })
          accumulated = 0
        }
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])

  useEffect(() => {
    if (notifiedRef.current) return
    if (state.step === 'done') {
      notifiedRef.current = true
      playSfx('coin')
      onComplete(state)
    } else if (state.step === 'failed') {
      notifiedRef.current = true
      playSfx('fail')
      onFail(state)
    }
  }, [state, onComplete, onFail])

  useEffect(() => {
    if (previousStepRef.current !== state.step) {
      if (state.step === 'captcha') playSfx('click')
      if (state.step === 'checkout') playSfx('click')
      if (state.step === 'paying') playSfx('whoosh')
      if (state.step === 'otp') playSfx('chime')
      previousStepRef.current = state.step
    }
    if (previousSeatsRef.current !== state.seats_available) {
      if (state.seats_available < previousSeatsRef.current) playSfx('tick')
      previousSeatsRef.current = state.seats_available
    }
    if (state.toast && state.toast !== previousToastRef.current) playSfx('buzz')
    previousToastRef.current = state.toast
  }, [state.step, state.seats_available, state.toast])

  useEffect(() => {
    if (state.step === 'otp') {
      const timer = window.setTimeout(() => otpInputRef.current?.focus(), 150)
      return () => window.clearTimeout(timer)
    }
    return undefined
  }, [state.step])

  const seat = selectedSeat(state)
  const stepIndex = stepPosition(state.step)
  const idleWarning = state.idle >= IDLE_WARN
  const sessionLeft = Math.max(0, 100 - (state.idle / IDLE_EXPIRE) * 100)
  const activeCoach = state.selectedCoach
  const visibleSeats = state.seats.filter((candidate) => candidate.coach === activeCoach)
  const totalFare =
    BASE_FARE +
    (state.extrasChecked ? INSURANCE_FARE : 0) +
    (state.mealChecked ? 120 : 0) +
    (state.blanketChecked ? 80 : 0) +
    (state.convenienceFee ? 40 : 0) +
    (state.donationChecked ? 10 : 0)
  const paymentProgress = Math.min(
    99,
    Math.floor((state.payElapsed / (BANK_FREEZE_SECONDS + state.payFreeze)) * 100),
  )
  const otpLeftPercent = Math.max(0, Math.min(100, (state.otp.timeLeft / OTP_SECONDS) * 100))

  const submitCaptcha = (event: FormEvent) => {
    event.preventDefault()
    dispatch({ type: 'SUBMIT_CAPTCHA' })
  }

  const submitOtp = (event: FormEvent) => {
    event.preventDefault()
    dispatch({ type: 'SUBMIT_OTP' })
  }

  const smsMessages = [
    {
      id: 'login',
      sender: 'VK-IRCTC-AD',
      text: 'Your IRCTC login OTP is 482910. Valid for 10 mins.',
    },
    {
      id: 'bank',
      sender: 'BK-HDFC-T',
      text: `Use OTP ${state.otp.code} to approve INR ${formatMoney(state.fees || BASE_FARE)} to IRCTC.`,
    },
    {
      id: 'alert',
      sender: 'AX-BNKALT',
      text: 'TXN Alert: Ref #591024. Do not share.',
    },
    {
      id: 'expired',
      sender: 'JM-PYMT',
      text: 'Your previous OTP 731845 has expired. New OTP sent.',
    },
  ]

  return (
    <main className="booking-screen">
      <div className="portal-window">
        <header className="portal-header">
          <div className="portal-brand">
            <span className="portal-brand__badge">प</span>
            <div>
              <div className="portal-brand__name">IRCTC <span>/</span> TATKAL</div>
              <div className="portal-brand__sub">Parody booking portal · no real tickets harmed</div>
            </div>
          </div>
          <div className="portal-availability" aria-live="polite">
            <span className="portal-availability__label">AVAILABLE</span>
            <strong className={`portal-availability__count ${state.seats_available <= 4 ? 'is-low' : ''}`}>
              {String(state.seats_available).padStart(2, '0')}
            </strong>
            <span className="portal-availability__to">→ WL</span>
          </div>
        </header>

        <div className="portal-utility">
          <ol className="portal-steps" aria-label="Booking progress">
            {STEP_ORDER.map((step, index) => (
              <li
                key={step}
                className={`${index === stepIndex ? 'is-current' : ''} ${index < stepIndex ? 'is-done' : ''}`}
                aria-current={index === stepIndex ? 'step' : undefined}
              >
                <span>{index + 1}</span>
                {STEP_LABELS[step]}
              </li>
            ))}
          </ol>
          <div
            className={`session-meter ${idleWarning ? 'is-warning' : ''}`}
            title="The portal logs you out if you sit still too long. Any tap or keypress wakes it."
          >
            <span>{idleWarning ? 'SESSION EXPIRING — TAP ANYTHING' : 'SESSION ALIVE'}</span>
            <div className="session-meter__track" aria-hidden="true">
              <div
                className="session-meter__fill"
                style={{ width: `${sessionLeft}%` }}
              />
            </div>
          </div>
        </div>

        <div className="portal-alerts" aria-live="assertive">
          {state.toast && (
            <div className="portal-toast" role="status">
              <span className="portal-toast__mark">!</span>
              {state.toast}
            </div>
          )}
        </div>

        {state.step === 'seats' && (
          <section className="portal-panel" aria-labelledby="seats-title">
            <div className="portal-panel__head">
              <div>
                <p className="portal-kicker">Step 1 of 4 · Berth selection</p>
                <h1 id="seats-title">Pick a berth before it picks a waitlist.</h1>
                <p className="portal-lede">
                  Green means available, allegedly. The counter is already leaking seats.
                </p>
              </div>
              <div className="mock-ad" aria-hidden="true">
                <span>HOT DEAL</span>
                <strong>Tatkal is 10% faster*</strong>
                <small>*may cause dizziness</small>
              </div>
            </div>

            <div className="coach-tabs" role="tablist" aria-label="Choose coach">
              {COACHES.map((coach: CoachCode) => (
                <button
                  key={coach}
                  type="button"
                  role="tab"
                  aria-selected={coach === activeCoach}
                  className={`coach-tab ${coach === activeCoach ? 'is-active' : ''}`}
                  onClick={() => dispatch({ type: 'SELECT_COACH', coach })}
                >
                  {coach}
                </button>
              ))}
              <span className="coach-tab__hint">Coach order may mysteriously change.</span>
            </div>

            <div className="seat-map" role="group" aria-label={`${activeCoach} berth map`}>
              {visibleSeats.map((candidate) => {
                const revealed = state.revealedTraps.includes(candidate.id)
                const visualStatus =
                  candidate.status === 'trap' && revealed ? 'taken' : candidate.status
                const selectedNow = candidate.id === state.selectedSeatId
                return (
                  <button
                    key={candidate.id}
                    type="button"
                    disabled={candidate.status === 'taken'}
                    className={`seat seat--${visualStatus} ${selectedNow ? 'is-selected' : ''}`}
                    aria-pressed={selectedNow}
                    aria-label={`Seat ${candidate.number}, ${candidate.berth}, ${
                      revealed
                        ? 'closed'
                        : candidate.status === 'trap'
                          ? 'available-looking, quota unclear'
                          : candidate.status
                    }`}
                    onClick={() => {
                      playSfx('click')
                      dispatch({ type: 'SELECT_SEAT', seatId: candidate.id })
                    }}
                  >
                    <span className="seat__top">
                      <span className="seat__number">{candidate.number}</span>
                      <span className="seat__berth">{candidate.berth}</span>
                    </span>
                    <span className="seat__status">
                      {visualStatus === 'available' && 'AVAILABLE'}
                      {visualStatus === 'taken' && (candidate.status === 'trap' ? 'CLOSED' : 'TAKEN')}
                      {candidate.status === 'trap' && !revealed && candidate.trapLabel}
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="seat-legend" aria-hidden="true">
              <span><i className="dot dot--available" /> available</span>
              <span><i className="dot dot--taken" /> taken / closed</span>
              <span><i className="dot dot--trap" /> green but not really</span>
            </div>

            <div className="booking-controls">
              <button
                type="button"
                role="switch"
                aria-checked={state.preferenceConfirmed}
                className={`pref-toggle ${state.preferenceConfirmed ? 'is-on' : 'is-off'}`}
                onClick={() => dispatch({ type: 'TOGGLE_PREFERENCE' })}
              >
                <span className="pref-toggle__box" aria-hidden="true">
                  {state.preferenceConfirmed ? '✓' : ''}
                </span>
                <span>
                  Book only if berth confirmed (Tatkal)
                  <small>
                    {state.preferenceConfirmed
                      ? 'Locked in. Probably. We may uncheck it for your convenience.'
                      : 'Unchecked — continuing now lands you on the waitlist.'}
                  </small>
                </span>
              </button>

              <div className="booking-controls__right">
                <div className="selection-chip">
                  {seat ? (
                    <>
                      <span>SELECTED</span>
                      <strong>{seat.coach} · {seat.number} · {seat.berth}</strong>
                    </>
                  ) : (
                    <span>NO BERTH SELECTED</span>
                  )}
                </div>
                {config.hints && (
                  <button
                    type="button"
                    className="button button--ghost-dim"
                    onClick={() => {
                      playSfx('click')
                      dispatch({ type: 'USE_HINT' })
                    }}
                  >
                    Hint
                  </button>
                )}
                <button
                  type="button"
                  className="button button--portal"
                  onClick={() => {
                    playSfx('click')
                    dispatch({ type: 'CONTINUE_SEATS' })
                  }}
                >
                  Continue to CAPTCHA
                </button>
              </div>
            </div>
          </section>
        )}

        {state.step === 'captcha' && (
          <section className="portal-panel portal-panel--narrow" aria-labelledby="captcha-title">
            <p className="portal-kicker">Step 2 of 4 · Security theatre</p>
            <h1 id="captcha-title">Prove you are not a robot. Or a hurried human.</h1>
            <p className="portal-lede">
              Type the six characters exactly. Case matters. Read twice — the seats won’t wait.
            </p>

            <div className="captcha-wrap">
              <CaptchaCanvas code={state.captcha.code} revision={state.captcha.wrong} />
              <div className="captcha-stamp">NOT A ROBOT<br />MAYBE</div>
            </div>

            <form className="captcha-form" onSubmit={submitCaptcha}>
              <label htmlFor="captcha-input">
                Characters shown above — watch 0/O, 1/l, 5/S, 8/B, 2/Z, g/q
              </label>
              <div className="captcha-row">
                <input
                  ref={captchaInputRef}
                  id="captcha-input"
                  className="text-input text-input--code"
                  value={state.captcha.entered}
                  onChange={(event) =>
                    dispatch({ type: 'SET_CAPTCHA_INPUT', value: event.target.value })
                  }
                  maxLength={state.captcha.code.length}
                  autoComplete="off"
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  autoFocus
                  inputMode="text"
                  placeholder="••••••"
                />
                <button type="submit" className="button button--portal">
                  Verify
                </button>
              </div>
              <div className="captcha-actions">
                {config.hints && (
                  <button
                    type="button"
                    className="button button--ghost-dim"
                    onClick={() => {
                      playSfx('click')
                      dispatch({ type: 'USE_HINT' })
                    }}
                  >
                    Hint
                  </button>
                )}
                <button
                  type="button"
                  className="button button--ghost-dim"
                  onClick={() => {
                    playSfx('buzz')
                    setAudioMessage('Audio CAPTCHA server busy. Please squint responsibly.')
                  }}
                >
                  Audio CAPTCHA
                </button>
                <span className="fineprint">
                  Wrong answer: −3 seats and a brand-new, uglier puzzle.
                </span>
              </div>
              {audioMessage && <p className="inline-message" role="status">{audioMessage}</p>}
            </form>
          </section>
        )}

        {state.step === 'checkout' && state.insuranceChoice !== 'pending' && (
          <section className="portal-panel" aria-labelledby="checkout-title">
            <div className="portal-panel__head">
              <div>
                <p className="portal-kicker">Step 3 of 4 · Checkout</p>
                <h1 id="checkout-title">One small payment. Several small print.</h1>
                <p className="portal-lede">
                  Review the fare. Then review it again after the page changes it.
                </p>
              </div>
              {seat && (
                <div className="mini-ticket">
                  <span>{seat.coach} · {seat.number} · {seat.berth}</span>
                  <strong>12728 → VISAKHAPATNAM</strong>
                </div>
              )}
            </div>

            <div className="checkout-grid">
              <div className="fare-lines">
                <div className="fare-line">
                  <div>
                    <strong>Base fare · Tatkal</strong>
                    <small>1 adult · 12728 Godavari Exp · Sleeper</small>
                  </div>
                  <span>{formatMoney(BASE_FARE)}</span>
                </div>
                <div className="fare-line">
                  <div>
                    <strong>Convenience fee</strong>
                    <small>For the convenience of paying us</small>
                  </div>
                  <span>₹0.00</span>
                </div>
                <label className={`extras-card ${state.extrasChecked ? 'is-checked' : ''}`}>
                  <input type="checkbox" checked={state.extrasChecked} onChange={() => { playSfx('click'); dispatch({ type: 'TOGGLE_EXTRAS' }) }} />
                  <span className="extras-card__box" aria-hidden="true">{state.extrasChecked ? '✓' : ''}</span>
                  <span><strong>Travel insurance</strong><small>Covers delays, cancellations and almost nothing else. {formatMoney(INSURANCE_FARE)}.</small></span>
                  <b>{formatMoney(INSURANCE_FARE)}</b>
                </label>
                <label className={`extras-card ${state.mealChecked ? 'is-checked' : ''}`}>
                  <input type="checkbox" checked={state.mealChecked} onChange={() => { playSfx('click'); dispatch({ type: 'TOGGLE_MEAL' }) }} />
                  <span className="extras-card__box" aria-hidden="true">{state.mealChecked ? '✓' : ''}</span>
                  <span><strong>Rail meal combo</strong><small>Veg thali, water and regret. ₹120.00.</small></span>
                  <b>{formatMoney(120)}</b>
                </label>
                <label className={`extras-card ${state.blanketChecked ? 'is-checked' : ''}`}>
                  <input type="checkbox" checked={state.blanketChecked} onChange={() => { playSfx('click'); dispatch({ type: 'TOGGLE_BLANKET' }) }} />
                  <span className="extras-card__box" aria-hidden="true">{state.blanketChecked ? '✓' : ''}</span>
                  <span><strong>Blanket &amp; pillow</strong><small>For a journey that feels like camping. ₹80.00.</small></span>
                  <b>{formatMoney(80)}</b>
                </label>
                <label className={`extras-card ${state.berthPreferenceChecked ? 'is-checked' : ''}`}>
                  <input type="checkbox" checked={state.berthPreferenceChecked} onChange={() => { playSfx('click'); dispatch({ type: 'TOGGLE_BERTH_PREF' }) }} />
                  <span className="extras-card__box" aria-hidden="true">{state.berthPreferenceChecked ? '✓' : ''}</span>
                  <span><strong>Lower berth preference</strong><small>May or may not be honoured. ₹0.00.</small></span>
                  <b>{formatMoney(0)}</b>
                </label>
                <label className={`extras-card ${state.convenienceFee ? 'is-checked' : ''}`}>
                  <input type="checkbox" checked={state.convenienceFee} onChange={() => { playSfx('click'); dispatch({ type: 'TOGGLE_CONVENIENCE' }) }} />
                  <span className="extras-card__box" aria-hidden="true">{state.convenienceFee ? '✓' : ''}</span>
                  <span><strong>Convenience fee</strong><small>For the convenience of paying us. ₹40.00.</small></span>
                  <b>{formatMoney(40)}</b>
                </label>
                <label className={`extras-card ${state.donationChecked ? 'is-checked' : ''}`}>
                  <input type="checkbox" checked={state.donationChecked} onChange={() => { playSfx('click'); dispatch({ type: 'TOGGLE_DONATION' }) }} />
                  <span className="extras-card__box" aria-hidden="true">{state.donationChecked ? '✓' : ''}</span>
                  <span><strong>Donate to railway fund</strong><small>Optional. Emotionally. ₹10.00.</small></span>
                  <b>{formatMoney(10)}</b>
                </label>

                {state.passengers > 1 && (
                  <label className={`extras-card ${state.idVerified ? 'is-checked' : ''}`}>
                    <input type="checkbox" checked={state.idVerified} onChange={() => { playSfx('click'); dispatch({ type: 'TOGGLE_ID_VERIFIED' }) }} />
                    <span className="extras-card__box" aria-hidden="true">{state.idVerified ? '✓' : ''}</span>
                    <span><strong>Passenger ID proof verified</strong><small>{state.passengers} passengers. Required before payment.</small></span>
                    <b>REQUIRED</b>
                  </label>
                )}

                <div className="payment-method" role="radiogroup" aria-label="Payment method">
                  <span>Payment method</span>
                  {(['upi', 'card', 'netbanking'] as const).map((method) => (
                    <button
                      key={method}
                      type="button"
                      className={`button button--ghost-dim ${state.paymentMethod === method ? 'is-selected' : ''}`}
                      onClick={() => {
                        playSfx('click')
                        dispatch({ type: 'SET_PAYMENT_METHOD', method })
                      }}
                    >
                      {method.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <aside className="fare-summary" aria-label="Payment summary">
                <div className="fare-summary__row">
                  <span>Base fare</span>
                  <span>{formatMoney(BASE_FARE)}</span>
                </div>
                <div className="fare-summary__row">
                  <span>Insurance</span>
                  <span>{formatMoney(state.extrasChecked ? INSURANCE_FARE : 0)}</span>
                </div>
                <div className="fare-summary__row">
                  <span>Other extras</span>
                  <span>
                    {formatMoney(
                      (state.mealChecked ? 120 : 0) +
                        (state.blanketChecked ? 80 : 0) +
                        (state.convenienceFee ? 40 : 0) +
                        (state.donationChecked ? 10 : 0),
                    )}
                  </span>
                </div>
                <div className="fare-summary__total">
                  <span>You pay</span>
                  <strong>{formatMoney(totalFare)}</strong>
                </div>
                <button
                  type="button"
                  className="button button--portal button--wide"
                  onClick={() => {
                    playSfx('click')
                    dispatch({ type: 'PRESS_PAY' })
                  }}
                >
                  Pay {formatMoney(totalFare)}
                </button>
                <p className="fineprint">
                  By paying you agree to the terms, and to the terms changing.
                </p>
              </aside>
            </div>
          </section>
        )}

        {state.step === 'checkout' && state.insuranceChoice === 'pending' && (
          <section className="portal-panel portal-panel--narrow" aria-hidden="true">
            <p className="portal-kicker">Step 3 of 4 · Checkout</p>
            <h1>One small payment. Several small print.</h1>
            <p className="portal-lede">A helpful offer is blocking the way.</p>
          </section>
        )}

        {state.step === 'checkout' && state.insuranceChoice === 'pending' && (
          <div className="modal-backdrop">
            <div
              className="insurance-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="insurance-title"
              aria-describedby="insurance-copy"
            >
              <div className="insurance-modal__tag">A thoughtful offer</div>
              <h2 id="insurance-title">Add Travel Insurance for just ₹0.45?</h2>
              <p id="insurance-copy">
                Covers your trip against delays, cancellations and unexpected platform changes.
                <em> (Platform changes are not covered.)</em>
              </p>
              <div className="insurance-modal__actions">
                <button
                  type="button"
                  className="button button--portal"
                  autoFocus
                  onClick={() => {
                    playSfx('click')
                    dispatch({ type: 'CHOOSE_INSURANCE', choice: 'yes' })
                  }}
                >
                  Yes, add insurance
                </button>
                <button
                  type="button"
                  className={`button button--tiny-no ${noDodged ? 'is-dodged' : ''}`}
                  onPointerEnter={(event) => {
                    if (event.pointerType === 'mouse' && !noDodged) {
                      setNoDodged(true)
                      playSfx('tick')
                    }
                  }}
                  onClick={() => {
                    playSfx('click')
                    dispatch({ type: 'CHOOSE_INSURANCE', choice: 'no' })
                  }}
                >
                  No, I like risk
                </button>
              </div>
              <p className="fineprint">
                {noDodged ? 'It only dodged once. Mostly.' : 'The tiny No button is feeling shy.'}
              </p>
            </div>
          </div>
        )}

        {state.step === 'paying' && (
          <section className="portal-panel portal-panel--narrow paying-panel" aria-labelledby="paying-title">
            <p className="portal-kicker">Step 3 of 4 · Bank server</p>
            <h1 id="paying-title">Talking to the bank…</h1>
            <p className="portal-lede">
              Three servers received the request. One of them is awake.
            </p>

            <div className="pay-meter">
              <div className="pay-meter__top">
                <span>{paymentProgress >= 97 ? 'DO NOT PRESS BACK' : 'PROCESSING PAYMENT'}</span>
                <strong>{paymentProgress}%</strong>
              </div>
              <div
                className="pay-progress"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={paymentProgress}
                aria-label="Payment progress"
              >
                <div
                  className={`pay-progress__fill ${paymentProgress >= 97 ? 'is-stuck' : ''}`}
                  style={{ width: `${paymentProgress}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              className="button button--danger-ghost"
              onClick={() => {
                playSfx('buzz')
                dispatch({ type: 'PAY_RETRY' })
              }}
            >
              Retry payment
            </button>

            {state.payAttempts > 0 && (
              <p className="inline-message" role="status">
                {state.payAttempts} retry{state.payAttempts > 1 ? 'ies' : ''}. The bank added{' '}
                {state.payFreeze.toFixed(1)}s of extra freeze. It heard you the first time.
              </p>
            )}

            <p className="paying-hint">
              Patience is free. Wait for the bank to finish on its own.
            </p>
          </section>
        )}

        {state.step === 'otp' && (
          <section className="portal-panel" aria-labelledby="otp-title">
            <div className="otp-heading">
              <div>
                <p className="portal-kicker">Step 4 of 4 · OTP panic</p>
                <h1 id="otp-title">Find the real bank SMS. Fast.</h1>
                <p className="portal-lede">
                  Read the sender, the purpose and the amount. Then type those six digits by hand.
                </p>
              </div>
              <div className={`otp-clock ${state.otp.timeLeft <= 5 ? 'is-urgent' : ''}`}>
                <span>BANK TIMER</span>
                <strong>{Math.max(0, state.otp.timeLeft).toFixed(1)}s</strong>
                <div className="otp-clock__track">
                  <div className="otp-clock__fill" style={{ width: `${otpLeftPercent}%` }} />
                </div>
              </div>
            </div>

            <div className="otp-layout">
              <div className="sms-phone" aria-label="Bank SMS notifications">
                <div className="sms-phone__top">
                  <span>05:42</span>
                  <span>Messages · 4 new</span>
                </div>
                <div className="sms-stack">
                  {smsMessages.map((message, index) => (
                    <article
                      key={message.id}
                      className="sms-bubble"
                      style={{ animationDelay: `${index * 0.14}s` }}
                    >
                      <div className="sms-bubble__sender">
                        <span className="sms-bubble__avatar">{message.sender.slice(0, 2)}</span>
                        <strong>{message.sender}</strong>
                        <small>now</small>
                      </div>
                      <p>{message.text}</p>
                    </article>
                  ))}
                </div>
              </div>

              <form className="otp-form" onSubmit={submitOtp}>
                <div className="otp-banknote">
                  <span>APPROVAL REQUEST</span>
                  <strong>{formatMoney(state.fees)}</strong>
                  <small>to IRCTC · sent to your registered mobile</small>
                </div>
                <label htmlFor="otp-input">Six-digit bank OTP</label>
                <input
                  ref={otpInputRef}
                  id="otp-input"
                  className="text-input text-input--code text-input--otp"
                  value={state.otp.entered}
                  onChange={(event) => dispatch({ type: 'SET_OTP_INPUT', value: event.target.value })}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  autoComplete="one-time-code"
                  placeholder="••••••"
                />
                <button type="submit" className="button button--portal button--wide">
                  Approve payment
                </button>
                <p className="fineprint">
                  Decoys look close on purpose. Wrong guesses cost 2 seats. No auto-fill, no mercy.
                </p>
                {state.otp.attempts > 0 && (
                  <p className="inline-message" role="status">
                    Wrong guesses so far: {state.otp.attempts}.
                  </p>
                )}
              </form>
            </div>
          </section>
        )}

        {(state.step === 'done' || state.step === 'failed') && (
          <section className="portal-panel portal-panel--narrow portal-exit" aria-live="polite">
            <p className="portal-kicker">Portal closing</p>
            <h1>{state.step === 'done' ? 'Payment approved. Somehow.' : 'The portal has spoken.'}</h1>
          </section>
        )}
      </div>
    </main>
  )
}
