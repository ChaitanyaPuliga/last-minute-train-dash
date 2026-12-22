export interface LeaderboardEntry {
  total: number
  rank: string
  mode: string
  difficulty: string
  stationSeconds: number
  date: string
}

const KEY = 'lmd-leaderboard'

export function readLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as LeaderboardEntry[]
    return Array.isArray(parsed) ? parsed.slice(0, 10) : []
  } catch {
    return []
  }
}

export function writeLeaderboardEntry(entry: LeaderboardEntry): LeaderboardEntry[] {
  const next = [...readLeaderboard(), entry]
    .sort((a, b) => b.total - a.total || a.stationSeconds - b.stationSeconds)
    .slice(0, 10)
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // Ignore storage failures.
  }
  return next
}

export function clearLeaderboard(): void {
  try {
    window.localStorage.removeItem(KEY)
  } catch {
    // Ignore storage failures.
  }
}
