export type CoachCode = 'S3' | 'S4' | 'S5' | 'B1'
export type Berth = 'LB' | 'MB' | 'UB' | 'SL'
export type SeatStatus = 'available' | 'trap' | 'taken'
export type BookingStep = 'seats' | 'captcha' | 'checkout' | 'paying' | 'otp' | 'done' | 'failed'
export type BookingFailure = 'waitlist' | 'session' | 'otp'

export const COACHES: CoachCode[] = ['S3', 'S4', 'S5', 'B1']
export const BERTHS: Berth[] = ['LB', 'MB', 'UB', 'SL']
export const CAPTCHA_ALPHABET = '0O1lI5S8B2Zgq'
export const BASE_FARE = 1455
export const INSURANCE_FARE = 0.45
export const SEAT_START = 12
export const SEAT_DROP_EVERY = 2.8
export const PREFERENCE_FLIP_EVERY = 5.5
export const IDLE_WARN = 5
export const IDLE_EXPIRE = 18
export const OTP_SECONDS = 12
export const BANK_FREEZE_SECONDS = 4

const SEAT_BASE: Record<CoachCode, number> = { S3: 1, S4: 25, S5: 49, B1: 73 }
const CAPTCHA_PAIRS = ['0O', 'O0', '1l', 'l1', 'I1', '1I', '5S', 'S5', '8B', 'B8', '2Z', 'Z2', 'gq', 'qg']

export interface Seat {
  id: string
  coach: CoachCode
  number: number
  berth: Berth
  status: SeatStatus
  trapLabel?: 'RAC ONLY' | 'TATKAL CLOSED'
}

export interface BookingState {
  seed: number
  step: BookingStep
  failure?: BookingFailure
  failDetail?: string
  seats_available: number
  seats: Seat[]
  selectedCoach: CoachCode
  selectedSeatId: string | null
  revealedTraps: string[]
  preferenceConfirmed: boolean
  preferenceTimer: number
  seatTimer: number
  snipeCount: number
  captcha: { code: string; entered: string; wrong: number }
  insuranceChoice: 'pending' | 'yes' | 'no'
  extrasChecked: boolean
  autoRecheckDone: boolean
  fees: number
  payElapsed: number
  payFreeze: number
  payAttempts: number
  otp: { code: string; entered: string; timeLeft: number; attempts: number }
  elapsed: number
  idle: number
  toast: string | null
}

export type BookingAction =
  | { type: 'TICK'; dt: number }
  | { type: 'SELECT_COACH'; coach: CoachCode }
  | { type: 'SELECT_SEAT'; seatId: string }
  | { type: 'TOGGLE_PREFERENCE' }
  | { type: 'CONTINUE_SEATS' }
  | { type: 'SET_CAPTCHA_INPUT'; value: string }
  | { type: 'SUBMIT_CAPTCHA' }
  | { type: 'CHOOSE_INSURANCE'; choice: 'yes' | 'no' }
  | { type: 'TOGGLE_EXTRAS' }
  | { type: 'PRESS_PAY' }
  | { type: 'PAY_RETRY' }
  | { type: 'SET_OTP_INPUT'; value: string }
  | { type: 'SUBMIT_OTP' }

export function mulberry32(seed: number): () => number {
  let value = seed >>> 0
  return () => {
    value |= 0
    value = (value + 0x6d2b79f5) | 0
    let t = Math.imul(value ^ (value >>> 15), 1 | value)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffled<T>(items: T[], rng: () => number): T[] {
  const copy = [...items]
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(rng() * (index + 1))
    ;[copy[index], copy[swap]] = [copy[swap], copy[index]]
  }
  return copy
}

export function generateSeats(seed = 1): Seat[] {
  const rng = mulberry32(seed)
  const seats: Seat[] = []

  for (const coach of COACHES) {
    const indices = shuffled(
      Array.from({ length: 12 }, (_, index) => index),
      rng,
    )
    const trapIndices = new Set(indices.slice(0, 2))
    const takenIndices = new Set(indices.slice(2, 4))

    for (let index = 0; index < 12; index += 1) {
      const status: SeatStatus = trapIndices.has(index)
        ? 'trap'
        : takenIndices.has(index)
          ? 'taken'
          : 'available'
      seats.push({
        id: `${coach}-${index}`,
        coach,
        number: SEAT_BASE[coach] + index,
        berth: BERTHS[Math.floor(rng() * BERTHS.length)],
        status,
        trapLabel:
          status === 'trap' ? (index % 2 === 0 ? 'RAC ONLY' : 'TATKAL CLOSED') : undefined,
      })
    }
  }

  return seats
}

export function generateCaptcha(rng: () => number = Math.random): string {
  let code = ''
  while (code.length < 6) {
    const pair = CAPTCHA_PAIRS[Math.floor(rng() * CAPTCHA_PAIRS.length)]
    const swap = rng() < 0.35
    code += swap ? pair.split('').reverse().join('') : pair
  }
  return code.slice(0, 6)
}

export function generateOtp(rng: () => number = Math.random): string {
  return String(100000 + Math.floor(rng() * 900000))
}

function freshCaptcha(seed: number, previous?: string): string {
  let attempt = 0
  let code = previous ?? ''
  while (code === previous || code.length !== 6) {
    code = generateCaptcha(mulberry32(seed + attempt * 7919))
    attempt += 1
  }
  return code
}

export function createBookingState(
  options: {
    seed?: number
    captcha?: string
    otp?: string
    seatsAvailable?: number
    startAt?: BookingStep
  } = {},
): BookingState {
  const seed = options.seed ?? Math.floor(Math.random() * 1_000_000_000)
  const rng = mulberry32(seed)
  const captcha = options.captcha ?? generateCaptcha(rng)
  const otp = options.otp ?? generateOtp(rng)

  return {
    seed,
    step: options.startAt ?? 'seats',
    seats_available: options.seatsAvailable ?? SEAT_START,
    seats: generateSeats(seed),
    selectedCoach: 'S4',
    selectedSeatId: null,
    revealedTraps: [],
    preferenceConfirmed: true,
    preferenceTimer: 0,
    seatTimer: 0,
    snipeCount: 0,
    captcha: { code: captcha, entered: '', wrong: 0 },
    insuranceChoice: 'pending',
    extrasChecked: false,
    autoRecheckDone: false,
    fees: 0,
    payElapsed: 0,
    payFreeze: 0,
    payAttempts: 0,
    otp: { code: otp, entered: '', timeLeft: OTP_SECONDS, attempts: 0 },
    elapsed: 0,
    idle: 0,
    toast: null,
  }
}

function fail(state: BookingState, failure: BookingFailure, detail: string): BookingState {
  return {
    ...state,
    step: 'failed',
    failure,
    failDetail: detail,
    selectedSeatId: failure === 'waitlist' ? null : state.selectedSeatId,
    toast: null,
  }
}

function isTerminal(step: BookingStep): boolean {
  return step === 'done' || step === 'failed'
}

function snipeOne(state: BookingState): { seats: Seat[]; selectedCoach: CoachCode } {
  const candidates = state.seats.filter(
    (seat) => seat.status === 'available' && seat.id !== state.selectedSeatId,
  )
  if (candidates.length === 0) return { seats: state.seats, selectedCoach: state.selectedCoach }
  const victim = candidates[(state.seed + state.snipeCount * 17) % candidates.length]
  return {
    seats: state.seats.map((seat) => (seat.id === victim.id ? { ...seat, status: 'taken' } : seat)),
    selectedCoach: state.selectedCoach,
  }
}

function tick(state: BookingState, dt: number): BookingState {
  if (isTerminal(state.step) || dt <= 0) return state
  let next: BookingState = { ...state }

  if (next.step === 'paying') {
    next.payElapsed += dt
    if (next.payElapsed >= BANK_FREEZE_SECONDS + next.payFreeze) {
      next = {
        ...next,
        step: 'otp',
        idle: 0,
        toast: null,
        otp: { ...next.otp, entered: '', timeLeft: OTP_SECONDS },
      }
    }
    return next
  }

  next.elapsed += dt
  next.idle += dt

  if (next.step === 'seats') {
    next.seatTimer += dt
    let seatsAvailable = next.seats_available
    let seats = next.seats
    let snipeCount = next.snipeCount
    while (next.seatTimer >= SEAT_DROP_EVERY) {
      next.seatTimer -= SEAT_DROP_EVERY
      seatsAvailable -= 1
      const result = snipeOne({ ...next, seats, snipeCount, seats_available: seatsAvailable })
      seats = result.seats
      snipeCount += 1
    }
    next = { ...next, seats, seats_available: Math.max(0, seatsAvailable), snipeCount }

    if (next.preferenceConfirmed) {
      next.preferenceTimer += dt
      if (next.preferenceTimer >= PREFERENCE_FLIP_EVERY) {
        next = { ...next, preferenceConfirmed: false, preferenceTimer: 0 }
      }
    }

    if (next.seats_available <= 0) {
      return fail(next, 'waitlist', 'Every confirmed berth disappeared while you were deciding.')
    }
  }

  if (next.step === 'otp') {
    next.otp = { ...next.otp, timeLeft: next.otp.timeLeft - dt }
    if (next.otp.timeLeft <= 0) {
      return fail(next, 'otp', 'The bank OTP expired before you found the real message.')
    }
  }

  if (next.idle >= IDLE_EXPIRE) {
    return fail(next, 'session', 'You sat still for too long and the booking session expired.')
  }

  return next
}

export function bookingReducer(state: BookingState, action: BookingAction): BookingState {
  if (action.type === 'TICK') return tick(state, action.dt)
  if (isTerminal(state.step)) return state

  // Any deliberate input keeps the fake booking session alive.
  let next: BookingState = { ...state, idle: 0 }

  switch (action.type) {
    case 'SELECT_COACH':
      return { ...next, selectedCoach: action.coach }

    case 'SELECT_SEAT': {
      const seat = state.seats.find((candidate) => candidate.id === action.seatId)
      if (!seat || seat.status === 'taken') return next
      if (seat.status === 'available') {
        return { ...next, selectedSeatId: seat.id, toast: null }
      }
      if (state.revealedTraps.includes(seat.id)) {
        return { ...next, toast: `Seat ${seat.number} is ${seat.trapLabel}. Pick a confirmed berth.` }
      }
      const seatsAvailable = Math.max(0, state.seats_available - 1)
      const revealed = {
        ...next,
        seats_available: seatsAvailable,
        revealedTraps: [...state.revealedTraps, seat.id],
        elapsed: next.elapsed + 2,
        toast: `Seat ${seat.number} is ${seat.trapLabel}. Wasted 2 seconds.`,
      }
      if (seatsAvailable <= 0) {
        return fail(revealed, 'waitlist', 'That trap berth pushed the available count to zero.')
      }
      return revealed
    }

    case 'TOGGLE_PREFERENCE':
      return {
        ...next,
        preferenceConfirmed: !state.preferenceConfirmed,
        preferenceTimer: 0,
        toast: null,
      }

    case 'CONTINUE_SEATS': {
      if (!state.selectedSeatId) {
        return { ...next, toast: 'Pick one confirmed berth first.' }
      }
      const selected = state.seats.find((seat) => seat.id === state.selectedSeatId)
      if (!selected || selected.status !== 'available') {
        return { ...next, selectedSeatId: null, toast: 'That berth just vanished. Pick another.' }
      }
      if (!state.preferenceConfirmed) {
        return fail(
          { ...next, elapsed: next.elapsed + 1 },
          'waitlist',
          '“Book only if berth confirmed” switched itself off. You landed on the waitlist.',
        )
      }
      return {
        ...next,
        step: 'captcha',
        captcha: { ...state.captcha, entered: '' },
        toast: null,
      }
    }

    case 'SET_CAPTCHA_INPUT':
      return {
        ...next,
        captcha: { ...state.captcha, entered: action.value.slice(0, state.captcha.code.length) },
      }

    case 'SUBMIT_CAPTCHA': {
      if (state.captcha.entered.length < state.captcha.code.length) {
        return { ...next, toast: 'Enter all six characters, exactly as shown.' }
      }
      if (state.captcha.entered === state.captcha.code) {
        return { ...next, step: 'checkout', toast: null, insuranceChoice: 'pending' }
      }
      const seatsAvailable = Math.max(0, state.seats_available - 3)
      const wrong = state.captcha.wrong + 1
      const updated = {
        ...next,
        seats_available: seatsAvailable,
        captcha: {
          code: freshCaptcha(state.seed + wrong * 101, state.captcha.code),
          entered: '',
          wrong,
        },
        toast: 'CAPTCHA rejected. Three seats just vanished.',
      }
      if (seatsAvailable <= 0) {
        return fail(updated, 'waitlist', 'A failed CAPTCHA wiped out the remaining seats.')
      }
      return updated
    }

    case 'CHOOSE_INSURANCE': {
      if (state.step !== 'checkout') return next
      if (action.choice === 'yes') {
        return {
          ...next,
          insuranceChoice: 'yes',
          extrasChecked: true,
          autoRecheckDone: true,
          toast: null,
        }
      }
      return { ...next, insuranceChoice: 'no', extrasChecked: false, toast: null }
    }

    case 'TOGGLE_EXTRAS': {
      if (state.step !== 'checkout') return next
      return { ...next, extrasChecked: !state.extrasChecked, toast: null }
    }

    case 'PRESS_PAY': {
      if (state.step !== 'checkout') return next
      if (state.insuranceChoice === 'pending') {
        return { ...next, toast: 'Answer the travel-insurance prompt first.' }
      }
      if (!state.autoRecheckDone && !state.extrasChecked) {
        return {
          ...next,
          extrasChecked: true,
          autoRecheckDone: true,
          toast: 'Travel insurance was re-added for your safety. Uncheck it to remove it.',
        }
      }
      return {
        ...next,
        step: 'paying',
        autoRecheckDone: true,
        fees: Number((BASE_FARE + (state.extrasChecked ? INSURANCE_FARE : 0)).toFixed(2)),
        payElapsed: 0,
        payFreeze: 0,
        payAttempts: 0,
        toast: null,
      }
    }

    case 'PAY_RETRY': {
      if (state.step !== 'paying') return next
      return {
        ...next,
        payAttempts: state.payAttempts + 1,
        payFreeze: Math.min(4.8, state.payFreeze + 1.2),
      }
    }

    case 'SET_OTP_INPUT': {
      if (state.step !== 'otp') return next
      return {
        ...next,
        otp: { ...state.otp, entered: action.value.replace(/\D/g, '').slice(0, 6) },
      }
    }

    case 'SUBMIT_OTP': {
      if (state.step !== 'otp') return next
      if (state.otp.entered.length < 6) {
        return { ...next, toast: 'Enter the full six-digit OTP from the bank message.' }
      }
      if (state.otp.entered === state.otp.code) {
        return { ...next, step: 'done', toast: null }
      }
      const seatsAvailable = Math.max(0, state.seats_available - 2)
      const updated = {
        ...next,
        seats_available: seatsAvailable,
        otp: {
          ...state.otp,
          entered: '',
          attempts: state.otp.attempts + 1,
        },
        toast: 'Wrong OTP. That was a decoy — read the sender and purpose.',
      }
      if (seatsAvailable <= 0) {
        return fail(updated, 'waitlist', 'Repeated wrong OTPs drained the last of your seats.')
      }
      return updated
    }

    default:
      return next
  }
}

export function selectedSeat(state: BookingState): Seat | undefined {
  return state.seats.find((seat) => seat.id === state.selectedSeatId)
}

export function bookingScore(state: BookingState): number {
  const seatPoints = state.seats_available * 18
  const speedPoints = Math.max(0, 240 - Math.floor(state.elapsed * 2.5))
  const captchaPenalty = state.captcha.wrong * 35
  const otpPenalty = state.otp.attempts * 25
  const extrasPenalty = state.fees > BASE_FARE ? 45 : 0
  return Math.max(0, seatPoints + speedPoints - captchaPenalty - otpPenalty - extrasPenalty)
}
