export type Platform = 1 | 2 | 3 | 4 | 5
export type CoachLabel = 'ENG' | 'B1' | 'S1' | 'S4' | 'S5'
export type AnnouncementKind = 'real' | 'noise' | 'confirm'

export interface Ticket {
  number: string
  trainName: string
  destination: string
  coach: CoachLabel
  berth: string
}

export interface Train {
  id: string
  number: string
  name: string
  destination: string
  nameBoard: boolean
  rake: CoachLabel[]
  platform: Platform
  previousPlatform?: Platform
  movedAt?: number
}

export interface Announcement {
  id: string
  at: number
  kind: AnnouncementKind
  text: string
  assignments?: Record<string, Platform>
}

export interface Obstacle {
  platform: Platform
  from: number
  to: number
  label: string
}

export interface StationRun {
  ticket: Ticket
  trains: Train[]
  announcements: Announcement[]
  triggered: Announcement[]
  elapsed: number
  duration: number
  player: { x: number; platform: Platform }
}

export interface BoardingOutcome {
  kind: 'full' | 'partial' | 'fail' | 'none'
  title: string
  message: string
  points: number
  trainNumber?: string
  coach?: CoachLabel
  destination?: string
}

export const PLATFORM_FLOOR: Record<Platform, number> = { 1: 500, 2: 400, 3: 300, 4: 200, 5: 100 }
export const TRAIN_X = 212
export const COACH_WIDTH = 128
export const COACH_GAP = 6
export const COACH_STEP = COACH_WIDTH + COACH_GAP
export const DOOR_REACH = 40
export const STAIR_ZONES: Array<[number, number]> = [
  [56, 156],
  [884, 952],
]
export const STATION_DURATION = 50

export const OBSTACLES: Obstacle[] = [
  { platform: 1, from: 240, to: 292, label: 'Excuse me!' },
  { platform: 1, from: 640, to: 712, label: 'Arrey bhaiya!' },
  { platform: 2, from: 520, to: 584, label: 'Excuse me!' },
  { platform: 2, from: 760, to: 812, label: 'Bag aa raha hai!' },
  { platform: 3, from: 430, to: 492, label: 'Arrey bhaiya!' },
]

export const TICKET: Ticket = {
  number: '12728',
  trainName: 'GODAVARI EXP',
  destination: 'VISAKHAPATNAM',
  coach: 'S4',
  berth: 'LB · 32',
}

export const ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'departure',
    at: 0,
    kind: 'confirm',
    text: 'Attention: 12728 Godavari Exp departing toward Visakhapatnam in 50 seconds.',
  },
  {
    id: 'swap',
    at: 9,
    kind: 'real',
    text: 'Attention: 12728 Godavari Exp rescheduled from PF 5 to PF 1.',
    assignments: { 'godavari-12728': 1, 'golconda-17228': 5 },
  },
  {
    id: 'noise',
    at: 20,
    kind: 'noise',
    text: '12782 Gautami Exp arriving on PF 2.',
  },
  {
    id: 'confirm',
    at: 34,
    kind: 'confirm',
    text: '12728 departing toward Visakhapatnam in 16 seconds.',
  },
  {
    id: 'last-call',
    at: 44,
    kind: 'real',
    text: 'Last call: 12728 Godavari Exp is about to leave from PF 1.',
  },
]

export function createStationRun(options: { duration?: number } = {}): StationRun {
  return {
    ticket: TICKET,
    trains: [
      {
        id: 'godavari-12728',
        number: '12728',
        name: 'GODAVARI EXP',
        destination: 'VISAKHAPATNAM',
        nameBoard: true,
        rake: ['S5', 'S4', 'S1', 'B1', 'ENG'],
        platform: 5,
      },
      {
        id: 'godavari-12727',
        number: '12727',
        name: 'GODAVARI EXP',
        destination: 'HYDERABAD',
        nameBoard: true,
        rake: ['ENG', 'B1', 'S1', 'S4', 'S5'],
        platform: 2,
      },
      {
        id: 'golconda-17228',
        number: '17228',
        name: 'GOLCONDA EXP',
        destination: 'SECUNDERABAD',
        nameBoard: false,
        rake: ['S5', 'S4', 'S1', 'B1', 'ENG'],
        platform: 1,
      },
      {
        id: 'gautami-12782',
        number: '12782',
        name: 'GAUTAMI EXP',
        destination: 'KAKINADA',
        nameBoard: true,
        rake: ['ENG', 'B1', 'S1', 'S4', 'S5'],
        platform: 4,
      },
      {
        id: 'konark-11020',
        number: '11020',
        name: 'KONARK EXP',
        destination: 'MUMBAI',
        nameBoard: false,
        rake: ['S4', 'S5', 'S1', 'B1', 'ENG'],
        platform: 3,
      },
    ],
    announcements: ANNOUNCEMENTS,
    triggered: [],
    elapsed: 0,
    duration: options.duration ?? STATION_DURATION,
    player: { x: 96, platform: 1 },
  }
}

export function advanceStation(
  state: StationRun,
  dt: number,
): { state: StationRun; triggered: Announcement[] } {
  const elapsed = state.elapsed + Math.max(0, dt)
  const already = new Set(state.triggered.map((announcement) => announcement.id))
  const triggered = state.announcements.filter(
    (announcement) => !already.has(announcement.id) && elapsed >= announcement.at,
  )
  if (triggered.length === 0) {
    return { state: { ...state, elapsed }, triggered: [] }
  }

  let trains = state.trains
  for (const announcement of triggered) {
    if (!announcement.assignments) continue
    trains = trains.map((train) => {
      const platform = announcement.assignments?.[train.id]
      if (!platform || platform === train.platform) return train
      return {
        ...train,
        previousPlatform: train.platform,
        platform,
        movedAt: elapsed,
      }
    })
  }

  return {
    state: {
      ...state,
      elapsed,
      trains,
      triggered: [...state.triggered, ...triggered],
    },
    triggered,
  }
}

export function isDeparted(state: StationRun): boolean {
  return state.elapsed >= state.duration
}

export function isInStairZone(x: number): boolean {
  return STAIR_ZONES.some(([from, to]) => x >= from && x <= to)
}

export function changePlatform(state: StationRun, direction: 'up' | 'down'): StationRun | null {
  if (!isInStairZone(state.player.x)) return null
  const nextPlatform = state.player.platform + (direction === 'up' ? 1 : -1)
  if (nextPlatform < 1 || nextPlatform > 5) return null
  return {
    ...state,
    player: { ...state.player, platform: nextPlatform as Platform },
  }
}

export function obstacleAt(platform: Platform, x: number): Obstacle | undefined {
  return OBSTACLES.find(
    (obstacle) => obstacle.platform === platform && x >= obstacle.from && x <= obstacle.to,
  )
}

export function movePlayer(
  state: StationRun,
  dt: number,
  direction: -1 | 0 | 1,
  moveSpeed = 290,
  obstacleSpeed = 158,
): StationRun {
  if (direction === 0 || dt <= 0) return state
  let x = state.player.x
  let remaining = dt
  // Walk in small slices so crowds slow the player while passing through them,
  // not only when the frame happens to start inside the obstacle.
  while (remaining > 0) {
    const slice = Math.min(remaining, 0.016)
    const speed = obstacleAt(state.player.platform, x) ? obstacleSpeed : moveSpeed
    x = Math.min(952, Math.max(48, x + direction * speed * slice))
    remaining -= slice
    if (x === 48 || x === 952) break
  }
  return { ...state, player: { ...state.player, x } }
}

export function currentPlatformTrain(state: StationRun): Train | undefined {
  return state.trains.find((train) => train.platform === state.player.platform)
}

export function coachDoorX(train: Train, coach: CoachLabel): number {
  const index = train.rake.indexOf(coach)
  if (index < 0) return -9999
  return TRAIN_X + index * COACH_STEP + COACH_WIDTH / 2
}

export function boardTrain(state: StationRun): BoardingOutcome {
  const train = currentPlatformTrain(state)
  if (!train) {
    return {
      kind: 'none',
      title: 'No train here',
      message: 'There is no train at this platform. Read the PA and platform boards.',
      points: 0,
    }
  }

  const index = train.rake.findIndex(
    (coach) => Math.abs(state.player.x - coachDoorX(train, coach)) <= DOOR_REACH,
  )
  if (index < 0) {
    return {
      kind: 'none',
      title: 'Find a door',
      message: 'No open door here. Walk to a labelled coach and press BOARD.',
      points: 0,
    }
  }

  const coach = train.rake[index]
  if (coach === 'ENG') {
    return {
      kind: 'none',
      title: 'That is the engine',
      message: 'The loco pilot will not let you in. Try a passenger coach door.',
      points: 0,
    }
  }

  const { ticket } = state
  const rightTrain = train.number === ticket.number && train.destination === ticket.destination

  if (!rightTrain) {
    const reason =
      train.number === ticket.number
        ? `That was the opposite-direction ${train.name}.`
        : `That was ${train.number} ${train.name}.`
    return {
      kind: 'fail',
      title: 'Lost in transit',
      message: `You boarded ${train.number} ${train.name} — now heading to ${train.destination}. ${reason}`,
      points: 0,
      trainNumber: train.number,
      coach,
      destination: train.destination,
    }
  }

  if (coach !== ticket.coach) {
    const distance = Math.abs(index - train.rake.indexOf(ticket.coach))
    return {
      kind: 'partial',
      title: 'Scramble board',
      message: `Right train, wrong coach: you scrambled into ${coach} instead of ${ticket.coach}. Walk ${distance} coach${distance === 1 ? '' : 'es'} inside with your heavy bag.`,
      points: 320,
      trainNumber: train.number,
      coach,
      destination: train.destination,
    }
  }

  return {
    kind: 'full',
    title: 'Confirmed pass',
    message: `You boarded ${train.number} ${train.name} in coach ${coach}, berth ${ticket.berth}. Home is actually within reach.`,
    points: 650,
    trainNumber: train.number,
    coach,
    destination: train.destination,
  }
}

export function trainAt(train: Train, elapsed: number): { y: number; alpha: number } {
  const target = PLATFORM_FLOOR[train.platform]
  if (train.previousPlatform === undefined || train.movedAt === undefined) {
    return { y: target, alpha: 1 }
  }
  const progress = Math.min(1, Math.max(0, (elapsed - train.movedAt) / 1.15))
  if (progress >= 1) return { y: target, alpha: 1 }
  const from = PLATFORM_FLOOR[train.previousPlatform]
  return { y: from + (target - from) * progress, alpha: 0.25 + progress * 0.75 }
}
