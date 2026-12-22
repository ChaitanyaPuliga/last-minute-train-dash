import { useEffect, useRef } from 'react'
import { mulberry32 } from '../game/booking'

interface CaptchaCanvasProps {
  code: string
  revision?: number
}

const FONTS = ['Arial Narrow', 'Helvetica Neue', 'Arial', 'DM Sans', 'Inter', 'sans-serif']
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

    // Speckle noise.
    for (let index = 0; index < 190; index += 1) {
      ctx.fillStyle = `rgba(31, 41, 55, ${0.035 + rng() * 0.07})`
      ctx.beginPath()
      ctx.arc(rng() * W, rng() * H, 0.4 + rng() * 1.4, 0, Math.PI * 2)
      ctx.fill()
    }

    // Low-contrast bands.
    for (let index = 0; index < 4; index += 1) {
      ctx.fillStyle = `rgba(51, 65, 85, ${0.03 + rng() * 0.04})`
      const y = rng() * H
      ctx.fillRect(0, y, W, 2 + rng() * 7)
    }

    const charWidth = (W - 54) / Math.max(code.length, 1)
    code.split('').forEach((character, index) => {
      const font = FONTS[Math.floor(rng() * FONTS.length)]
      const fontSize = 60 + Math.floor(rng() * 12)
      const centerX = 28 + index * charWidth + charWidth / 2 + (rng() - 0.5) * 7
      const centerY = H / 2 + 5 + (rng() - 0.5) * 16
      const angle = (rng() - 0.5) * 1.02
      const shear = (rng() - 0.5) * 0.26
      const scaleY = 0.9 + rng() * 0.2

      ctx.save()
      ctx.translate(centerX, centerY)
      ctx.rotate(angle)
      ctx.transform(1, 0, shear, scaleY, 0, 0)
      ctx.font = `700 ${fontSize}px "${font}", sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = INKS[Math.floor(rng() * INKS.length)]
      ctx.fillText(character, 0, 0)
      ctx.restore()
    })

    // White micro-scratches break up stroke tells.
    for (let index = 0; index < 16; index += 1) {
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.26 + rng() * 0.28})`
      ctx.lineWidth = 0.8 + rng() * 1.2
      const x = rng() * W
      const y = rng() * H
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + (rng() - 0.5) * 28, y + (rng() - 0.5) * 15)
      ctx.stroke()
    }

    // Baseline squiggles hide whether a tail belongs to g or q.
    for (let line = 0; line < 3; line += 1) {
      ctx.strokeStyle = `rgba(39, 39, 42, ${0.18 + rng() * 0.14})`
      ctx.lineWidth = 1.1 + rng() * 0.8
      const baseY = H * (0.28 + line * 0.23) + (rng() - 0.5) * 14
      ctx.beginPath()
      ctx.moveTo(0, baseY)
      for (let x = 0; x <= W; x += 46) {
        ctx.bezierCurveTo(
          x + 12,
          baseY + (rng() - 0.5) * 28,
          x + 30,
          baseY + (rng() - 0.5) * 28,
          x + 46,
          baseY + (rng() - 0.5) * 16,
        )
      }
      ctx.stroke()
    }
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
