type SfxName = 'click' | 'tick' | 'buzz' | 'chime' | 'coin' | 'win' | 'fail' | 'whoosh' | 'hint' | 'achievement'

let context: AudioContext | null = null
let muted = false

export function setAudioMuted(value: boolean): void {
  muted = value
}

function getContext(): AudioContext | null {
  if (muted || typeof window === 'undefined') return null
  const AudioCtor = window.AudioContext
  if (!AudioCtor) return null
  if (!context) context = new AudioCtor()
  if (context.state === 'suspended') void context.resume().catch(() => undefined)
  return context
}

function tone(
  ctx: AudioContext,
  frequency: number,
  start: number,
  duration: number,
  type: OscillatorType,
  volume: number,
  endFrequency?: number,
): void {
  const oscillator = ctx.createOscillator()
  const gain = ctx.createGain()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, start)
  if (endFrequency) oscillator.frequency.exponentialRampToValueAtTime(endFrequency, start + duration)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  oscillator.connect(gain)
  gain.connect(ctx.destination)
  oscillator.start(start)
  oscillator.stop(start + duration + 0.03)
}

export function playSfx(name: SfxName): void {
  const ctx = getContext()
  if (!ctx) return
  const now = ctx.currentTime
  try {
    switch (name) {
      case 'click':
        tone(ctx, 520, now, 0.05, 'square', 0.025, 420)
        break
      case 'tick':
        tone(ctx, 760, now, 0.035, 'square', 0.018)
        break
      case 'buzz':
        tone(ctx, 150, now, 0.2, 'sawtooth', 0.05, 105)
        tone(ctx, 120, now + 0.19, 0.16, 'sawtooth', 0.035, 95)
        break
      case 'chime':
        tone(ctx, 659, now, 0.3, 'sine', 0.06)
        tone(ctx, 880, now + 0.16, 0.42, 'sine', 0.055)
        break
      case 'coin':
        tone(ctx, 880, now, 0.08, 'triangle', 0.045)
        tone(ctx, 1320, now + 0.07, 0.16, 'triangle', 0.04)
        break
      case 'hint':
        tone(ctx, 420, now, 0.09, 'triangle', 0.035, 620)
        tone(ctx, 620, now + 0.08, 0.12, 'triangle', 0.03)
        break
      case 'achievement':
        ;[659, 784, 988].forEach((frequency, index) => {
          tone(ctx, frequency, now + index * 0.1, 0.32, 'triangle', 0.055)
        })
        break
      case 'whoosh':
        tone(ctx, 240, now, 0.32, 'sawtooth', 0.025, 90)
        break
      case 'win':
        ;[523, 659, 784, 1047].forEach((frequency, index) => {
          tone(ctx, frequency, now + index * 0.12, 0.4, 'triangle', 0.06)
        })
        break
      case 'fail':
        tone(ctx, 392, now, 0.35, 'sawtooth', 0.04, 330)
        tone(ctx, 294, now + 0.28, 0.5, 'sawtooth', 0.04, 196)
        break
    }
  } catch {
    // Audio is decoration only; never let it interrupt the game.
  }
}
