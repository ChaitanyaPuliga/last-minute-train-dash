export interface Achievement {
  id: string
  title: string
  description: string
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first-pass', title: 'First Home', description: 'Complete a run with a Confirmed Pass.' },
  { id: 'no-retry', title: 'No Retries', description: 'Finish booking without a CAPTCHA or OTP retry.' },
  { id: 'trap-spotter', title: 'Trap Spotter', description: 'Avoid every trap berth in Act 1.' },
  { id: 'pa-reader', title: 'PA Reader', description: 'Board the right train after a real PA update.' },
  { id: 'speed-demon', title: 'Speed Demon', description: 'Finish the junction in under 25 seconds.' },
  { id: 'legend', title: 'Tatkal Legend', description: 'Reach 1150 total points.' },
  { id: 'no-hints', title: 'No Hints', description: 'Complete a run without using hints.' },
  { id: 'five-platforms', title: 'Five Platforms', description: 'Win on a five-platform station.' },
]

export interface RunSummary {
  bookingScore: number
  boardingPoints: number
  timePoints: number
  total: number
  rank: string
  mode: string
  difficulty: string
  stationSeconds: number
  captchaWrong: number
  otpAttempts: number
  hintsUsed: number
  trapsHit: number
  outcomeKind: string
  passengers: number
}

export function evaluateAchievements(summary: RunSummary, unlocked: Set<string>): string[] {
  const next: string[] = []
  const add = (id: string) => {
    if (!unlocked.has(id)) next.push(id)
  }
  if (summary.outcomeKind === 'full') add('first-pass')
  if (summary.captchaWrong === 0 && summary.otpAttempts === 0) add('no-retry')
  if (summary.trapsHit === 0) add('trap-spotter')
  if (summary.outcomeKind === 'full' && summary.stationSeconds > 9) add('pa-reader')
  if (summary.stationSeconds > 0 && summary.stationSeconds < 25) add('speed-demon')
  if (summary.total >= 1150) add('legend')
  if (summary.hintsUsed === 0) add('no-hints')
  if (summary.outcomeKind === 'full') add('five-platforms')
  return next
}
