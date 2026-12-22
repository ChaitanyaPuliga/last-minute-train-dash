import { describe, expect, it } from 'vitest'
import {
  bookingReducer,
  createBookingState,
  generateCaptcha,
  generateOtp,
  generateSeats,
  type BookingAction,
  type BookingState,
} from './booking'

function run(state: BookingState, ...actions: BookingAction[]): BookingState {
  return actions.reduce(bookingReducer, state)
}

function atCaptcha(state = createBookingState({ seed: 7 })): BookingState {
  const seat = state.seats.find((candidate) => candidate.status === 'available')!
  let next = run(state, { type: 'SELECT_SEAT', seatId: seat.id }, { type: 'CONTINUE_SEATS' })
  if (next.preferenceConfirmed === false) {
    next = bookingReducer(next, { type: 'TOGGLE_PREFERENCE' })
  }
  return next
}

describe('booking setup', () => {
  it('generates a deterministic seat map with valid, trap and taken berths in every coach', () => {
    const seats = generateSeats(42)
    expect(generateSeats(42)).toEqual(seats)
    for (const coach of ['S3', 'S4', 'S5', 'B1']) {
      const inCoach = seats.filter((seat) => seat.coach === coach)
      expect(inCoach.length).toBeGreaterThanOrEqual(8)
      expect(inCoach.some((seat) => seat.status === 'available')).toBe(true)
      expect(inCoach.some((seat) => seat.status === 'trap')).toBe(true)
      expect(inCoach.some((seat) => seat.status === 'taken')).toBe(true)
    }
  })

  it('generates a six-character captcha only from the look-alike alphabet', () => {
    const code = generateCaptcha(() => 0.37)
    expect(code).toHaveLength(6)
    expect(code).toMatch(/^[0O1l5S8B2Zgq]{6}$/)
  })

  it('generates a six-digit bank OTP', () => {
    expect(generateOtp(() => 0.52)).toMatch(/^\d{6}$/)
  })
})

describe('seat selection', () => {
  it('accepts a confirmed available berth', () => {
    const state = createBookingState({ seed: 7 })
    const seat = state.seats.find((candidate) => candidate.status === 'available')!
    const next = bookingReducer(state, { type: 'SELECT_SEAT', seatId: seat.id })
    expect(next.selectedSeatId).toBe(seat.id)
    expect(next.step).toBe('seats')
  })

  it('punishes a trap berth once and disables it', () => {
    const state = createBookingState({ seed: 7 })
    const trap = state.seats.find((candidate) => candidate.status === 'trap')!
    const once = run(state, { type: 'SELECT_SEAT', seatId: trap.id })
    expect(once.seats_available).toBe(state.seats_available - 1)
    expect(once.elapsed).toBeGreaterThanOrEqual(2)
    expect(once.selectedSeatId).toBeNull()
    const twice = run(once, { type: 'SELECT_SEAT', seatId: trap.id })
    expect(twice.seats_available).toBe(once.seats_available)
  })

  it('sends an unchecked berth preference to the waitlist', () => {
    const state = createBookingState({ seed: 7 })
    const seat = state.seats.find((candidate) => candidate.status === 'available')!
    const next = run(
      state,
      { type: 'SELECT_SEAT', seatId: seat.id },
      { type: 'TOGGLE_PREFERENCE' },
      { type: 'CONTINUE_SEATS' },
    )
    expect(next.step).toBe('failed')
    expect(next.failure).toBe('waitlist')
  })

  it('auto-drops the seat counter and snipes unselected berths under time pressure', () => {
    const state = createBookingState({ seed: 7, mode: 'speedrun' })
    const next = bookingReducer(state, { type: 'TICK', dt: 3 })
    expect(next.seats_available).toBeLessThan(state.seats_available)
    expect(next.seats.filter((seat) => seat.status === 'taken').length).toBeGreaterThan(
      state.seats.filter((seat) => seat.status === 'taken').length,
    )
  })

  it('flips the pre-checked berth preference off after a few seconds', () => {
    const state = createBookingState({ seed: 7, mode: 'speedrun' })
    const next = bookingReducer(state, { type: 'TICK', dt: 6 })
    expect(state.preferenceConfirmed).toBe(true)
    expect(next.preferenceConfirmed).toBe(false)
  })
})

describe('captcha gate', () => {
  it('advances to checkout on the exact, case-sensitive code', () => {
    const state = atCaptcha(createBookingState({ seed: 7, captcha: 'O0l158' }))
    const next = run(
      state,
      { type: 'SET_CAPTCHA_INPUT', value: 'O0l158' },
      { type: 'SUBMIT_CAPTCHA' },
    )
    expect(next.step).toBe('checkout')
  })

  it('drops three seats and replaces the code on a wrong answer', () => {
    const state = atCaptcha(createBookingState({ seed: 7, captcha: 'O0l158' }))
    const next = run(
      state,
      { type: 'SET_CAPTCHA_INPUT', value: 'O0L158' },
      { type: 'SUBMIT_CAPTCHA' },
    )
    expect(next.step).toBe('captcha')
    expect(next.seats_available).toBe(state.seats_available - 3)
    expect(next.captcha.code).not.toBe('O0l158')
    expect(next.captcha.wrong).toBe(1)
  })
})

describe('checkout traps', () => {
  function atCheckout(): BookingState {
    return run(
      atCaptcha(createBookingState({ seed: 7, captcha: 'O0l158' })),
      { type: 'SET_CAPTCHA_INPUT', value: 'O0l158' },
      { type: 'SUBMIT_CAPTCHA' },
      { type: 'CHOOSE_INSURANCE', choice: 'no' },
    )
  }

  it('re-adds optional extras on the first pay press before charging', () => {
    const state = atCheckout()
    const firstPress = bookingReducer(state, { type: 'PRESS_PAY' })
    expect(firstPress.step).toBe('checkout')
    expect(firstPress.extrasChecked).toBe(true)
    expect(firstPress.autoRecheckDone).toBe(true)
  })

  it('charges the base fare only after every re-added extra is unchecked', () => {
    const state = run(
      atCheckout(),
      { type: 'PRESS_PAY' },
      { type: 'TOGGLE_EXTRAS' },
      { type: 'TOGGLE_MEAL' },
      { type: 'TOGGLE_BLANKET' },
      { type: 'TOGGLE_BERTH_PREF' },
      { type: 'TOGGLE_CONVENIENCE' },
      { type: 'TOGGLE_DONATION' },
    )
    expect(state.extrasChecked).toBe(false)
    const paying = bookingReducer(state, { type: 'PRESS_PAY' })
    expect(paying.step).toBe('paying')
    expect(paying.fees).toBe(1455)
  })

  it('charges all re-added extras when they stay checked', () => {
    const paying = run(atCheckout(), { type: 'PRESS_PAY' }, { type: 'PRESS_PAY' })
    expect(paying.step).toBe('paying')
    expect(paying.fees).toBe(1705.45)
  })

  it('freezes at the bank step and adds delay when the player retries', () => {
    const paying = run(atCheckout(), { type: 'PRESS_PAY' }, { type: 'TOGGLE_EXTRAS' }, { type: 'PRESS_PAY' })
    const waited = bookingReducer(paying, { type: 'TICK', dt: 3.9 })
    expect(waited.step).toBe('paying')
    const retried = bookingReducer(waited, { type: 'PAY_RETRY' })
    expect(retried.payFreeze).toBeGreaterThan(0)
    const stillWaiting = bookingReducer(retried, { type: 'TICK', dt: 1 })
    expect(stillWaiting.step).toBe('paying')
    const done = bookingReducer(stillWaiting, { type: 'TICK', dt: 2 })
    expect(done.step).toBe('otp')
  })
})

describe('OTP panic', () => {
  function atOtp(): BookingState {
    return run(
      atCaptcha(createBookingState({ seed: 7, captcha: 'O0l158', otp: '914206', mode: 'speedrun' })),
      { type: 'SET_CAPTCHA_INPUT', value: 'O0l158' },
      { type: 'SUBMIT_CAPTCHA' },
      { type: 'CHOOSE_INSURANCE', choice: 'no' },
      { type: 'PRESS_PAY' },
      { type: 'TOGGLE_EXTRAS' },
      { type: 'PRESS_PAY' },
      { type: 'TICK', dt: 4.1 },
    )
  }

  it('completes the booking with the real bank OTP', () => {
    const state = atOtp()
    expect(state.step).toBe('otp')
    const next = run(
      state,
      { type: 'SET_OTP_INPUT', value: '914206' },
      { type: 'SUBMIT_OTP' },
    )
    expect(next.step).toBe('done')
  })

  it('rejects a decoy OTP and costs seats', () => {
    const state = atOtp()
    const next = run(
      state,
      { type: 'SET_OTP_INPUT', value: '482910' },
      { type: 'SUBMIT_OTP' },
    )
    expect(next.step).toBe('otp')
    expect(next.seats_available).toBe(state.seats_available - 2)
    expect(next.otp.attempts).toBe(1)
  })

  it('fails the booking when the bank timer runs out', () => {
    const state = atOtp()
    const next = bookingReducer(state, { type: 'TICK', dt: 12.1 })
    expect(next.step).toBe('failed')
    expect(next.failure).toBe('otp')
  })
})

describe('session and score', () => {
  it('fails on prolonged inactivity but resets the idle clock on input', () => {
    const state = createBookingState({ seed: 7, mode: 'speedrun' })
    const idle = bookingReducer(state, { type: 'TICK', dt: 10 })
    expect(idle.idle).toBeGreaterThan(5)
    expect(idle.step).toBe('seats')
    const active = bookingReducer(idle, { type: 'TOGGLE_PREFERENCE' })
    expect(active.idle).toBe(0)
    const expired = bookingReducer(active, { type: 'TICK', dt: 19 })
    expect(expired.step).toBe('failed')
    expect(expired.failure).toBe('session')
  })
})
