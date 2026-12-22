import { useEffect, useRef } from 'react'
import { mulberry32 } from '../game/booking'

interface CaptchaCanvasProps {
  code: string
  revision?: number
}

const FONTS = ['Arial', 'Helvetica Neue', 'Inter', 'sans-serif']
const INKS = ['#1f2937', '#27272a', '#334155', '#26313f', '#2b2b31']

function hashCode(code: string, revision = 0): number {
  let hash = 2166136261 ^ revision
  for (let index = 0; index < code.length; index += 1) {
    hash ^= code.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

/**
 * Draws the hostile, look-alike CAPTCHA. The expected string always comes from
 * the reducer; this component only makes reading it deliberately unpleasant.
 */
export function CaptchaCanvas({ code, revision = 0 }: CaptchaCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const W = 460
    const H = 138
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = W * dpr
    canvas.height = H * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const rng = mulberry32(hashCode(code, revision))
    ctx.clearRect(0, 0, W, H)
    ctx.fillStyle = '#e5e7eb'
    ctx.fillRect(0, 0, W, H)

    // Speckle noise, kept light so the characters stay readable.
    for (let index = 0; index < 110; index += 1) {
      ctx.fillStyle = `rgba(31, 41, 55, ${0.025 + rng() * 0.045})`
      ctx.beginPath()
      ctx.arc(rng() * W, rng() * H, 0.4 + rng() * 1.2, 0, Math.PI * 2)
      ctx.fill()
    }

    // Low-contrast bands.
    for (let index = 0; index < 2; index += 1) {
      ctx.fillStyle = `rgba(51, 65, 85, ${0.025 + rng() * 0.035})`
      const y = rng() * H
      ctx.fillRect(0, y, W, 2 + rng() * 5)
    }

    // Background squiggles sit behind the characters, never across their strokes.
    for (let line = 0; line < 2; line += 1) {
      ctx.strokeStyle = `rgba(39, 39, 42, ${0.09 + rng() * 0.06})`
      ctx.lineWidth = 1 + rng() * 0.7
      const baseY = H * (0.3 + line * 0.3) + (rng() - 0.5) * 12
      ctx.beginPath()
      ctx.moveTo(0, baseY)
      for (let x = 0; x <= W; x += 46) {
        ctx.bezierCurveTo(
          x + 12,
          baseY + (rng() - 0.5) * 18,
          x + 30,
          baseY + (rng() - 0.5) * 18,
          x + 46,
          baseY + (rng() - 0.5) * 10,
        )
      }
      ctx.stroke()
    }

    // Faint white scratches, also behind the text.
    for (let index = 0; index < 8; index += 1) {
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.12 + rng() * 0.1})`
      ctx.lineWidth = 0.8 + rng() * 1
      const x = rng() * W
      const y = rng() * H
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + (rng() - 0.5) * 24, y + (rng() - 0.5) * 12)
      ctx.stroke()
    }

    const font = FONTS[Math.floor(rng() * FONTS.length)]
    const charWidth = (W - 54) / Math.max(code.length, 1)
    code.split('').forEach((character, index) => {
      const fontSize = 62 + Math.floor(rng() * 8)
      const centerX = 28 + index * charWidth + charWidth / 2 + (rng() - 0.5) * 4
      const centerY = H / 2 + 2 + (rng() - 0.5) * 10
      const angle = (rng() - 0.5) * 0.18
      const shear = (rng() - 0.5) * 0.08
      const scaleY = 0.96 + rng() * 0.08

      ctx.save()
      ctx.translate(centerX, centerY)
      ctx.rotate(angle)
      ctx.transform(1, 0, shear, scaleY, 0, 0)
      ctx.font = `600 ${fontSize}px "${font}", sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = INKS[Math.floor(rng() * INKS.length)]
      ctx.fillText(character, 0, 0)
      ctx.restore()
    })
  }, [code, revision])

  return (
    <canvas
      ref={canvasRef}
      className="captcha-canvas"
      role="img"
      aria-label="Distorted security characters. Type the six characters exactly as shown."
    />
  )
}
