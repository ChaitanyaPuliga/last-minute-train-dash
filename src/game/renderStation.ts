import {
  COACH_WIDTH,
  PLATFORM_FLOOR,
  STAIR_ZONES,
  TRAIN_X,
  COACH_STEP,
  obstacleAt,
  trainAt,
  type Platform,
  type StationRun,
  type Train,
} from './station'

export const STATION_WIDTH = 1000
export const STATION_HEIGHT = 600

const FONT_DISPLAY = '"Barlow Condensed", "Arial Narrow", sans-serif'
const FONT_MONO = '"IBM Plex Mono", ui-monospace, "Courier New", monospace'

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2)
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + width, y, x + width, y + height, r)
  ctx.arcTo(x + width, y + height, x, y + height, r)
  ctx.arcTo(x, y + height, x, y, r)
  ctx.arcTo(x, y, x + width, y, r)
  ctx.closePath()
}

function drawBackground(ctx: CanvasRenderingContext2D): void {
  const sky = ctx.createLinearGradient(0, 0, 0, STATION_HEIGHT)
  sky.addColorStop(0, '#0a1727')
  sky.addColorStop(0.5, '#0e2034')
  sky.addColorStop(1, '#08131f')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, STATION_WIDTH, STATION_HEIGHT)

  // High roof girders.
  ctx.fillStyle = '#07111c'
  ctx.fillRect(0, 0, STATION_WIDTH, 46)
  ctx.strokeStyle = 'rgba(130, 160, 190, 0.2)'
  ctx.lineWidth = 1.5
  for (let x = 0; x <= STATION_WIDTH; x += 100) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x + 50, 46)
    ctx.lineTo(x + 100, 0)
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.moveTo(0, 23)
  ctx.lineTo(STATION_WIDTH, 23)
  ctx.stroke()

  // Hanging platform lights.
  for (const x of [250, 500, 750]) {
    const glow = ctx.createRadialGradient(x, 44, 2, x, 44, 78)
    glow.addColorStop(0, 'rgba(255, 219, 153, 0.28)')
    glow.addColorStop(1, 'rgba(255, 219, 153, 0)')
    ctx.fillStyle = glow
    ctx.fillRect(x - 78, 20, 156, 90)
    ctx.fillStyle = '#ffd58b'
    ctx.fillRect(x - 15, 38, 30, 5)
    ctx.fillStyle = 'rgba(255, 213, 139, 0.75)'
    ctx.fillRect(x - 21, 43, 42, 2)
  }

  // Station name plate tucked into the roof shadow.
  ctx.fillStyle = '#f4e8d2'
  ctx.font = `700 18px ${FONT_DISPLAY}`
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  ctx.fillText('JUNCTION', 22, 24)
  ctx.fillStyle = '#f4c95d'
  ctx.font = `600 10px ${FONT_MONO}`
  ctx.fillText('LMD · 3 PLATFORMS', 106, 25)
  ctx.textAlign = 'right'
  ctx.fillStyle = 'rgba(244, 232, 210, 0.5)'
  ctx.fillText('INDIAN RAILWAYS (PARODY)', STATION_WIDTH - 22, 25)
}

function drawPlatformBed(ctx: CanvasRenderingContext2D, floorY: number): void {
  const top = floorY - 112
  const bottom = floorY + 38

  const track = ctx.createLinearGradient(0, top, 0, floorY)
  track.addColorStop(0, '#0c1a2b')
  track.addColorStop(1, '#13283c')
  ctx.fillStyle = track
  ctx.fillRect(0, top, STATION_WIDTH, 112)

  // Structural pillars behind the tracks.
  ctx.fillStyle = 'rgba(119, 143, 164, 0.12)'
  for (let x = 180; x < STATION_WIDTH; x += 142) {
    ctx.fillRect(x, top, 12, floorY - top - 12)
  }

  // Rails and sleepers, visible in the gaps beside trains.
  ctx.strokeStyle = 'rgba(123, 144, 163, 0.25)'
  ctx.lineWidth = 2
  for (const y of [floorY - 26, floorY - 46]) {
    ctx.beginPath()
    ctx.moveTo(162, y)
    ctx.lineTo(992, y)
    ctx.stroke()
  }
  ctx.strokeStyle = 'rgba(123, 144, 163, 0.11)'
  ctx.lineWidth = 5
  for (let x = 168; x < 988; x += 26) {
    ctx.beginPath()
    ctx.moveTo(x, floorY - 24)
    ctx.lineTo(x, floorY - 48)
    ctx.stroke()
  }

  // Platform slab.
  ctx.fillStyle = '#243647'
  ctx.fillRect(24, floorY - 10, 952, 36)
  ctx.fillStyle = '#3a4f62'
  ctx.fillRect(24, floorY - 10, 952, 4)
  ctx.fillStyle = '#182634'
  ctx.fillRect(24, floorY + 22, 952, 4)

  // Yellow edge line, deliberately drawn like a station safety marking.
  ctx.fillStyle = '#e4b84a'
  for (let x = 160; x < 972; x += 28) {
    ctx.fillRect(x, floorY - 5, 17, 3)
  }

  // Platform underside shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)'
  ctx.fillRect(0, bottom - 4, STATION_WIDTH, 4)
}

function drawStairs(ctx: CanvasRenderingContext2D, active: boolean): void {
  const top = PLATFORM_FLOOR[3]
  const bottom = PLATFORM_FLOOR[1]

  for (const [from, to] of STAIR_ZONES) {
    const towerX = from - 4
    const towerW = to - from + 8
    ctx.save()
    ctx.fillStyle = 'rgba(7, 15, 24, 0.9)'
    ctx.fillRect(towerX, top - 8, towerW, bottom - top + 22)
    ctx.strokeStyle = active ? '#f4c95d' : 'rgba(146, 170, 190, 0.5)'
    ctx.lineWidth = active ? 2 : 1.2
    ctx.strokeRect(towerX + 0.5, top - 8.5, towerW - 1, bottom - top + 21)

    // Steps.
    ctx.strokeStyle = 'rgba(190, 210, 224, 0.3)'
    ctx.lineWidth = 2
    let step = 0
    for (let y = bottom; y >= top; y -= 11) {
      const inset = step % 2 === 0 ? 4 : 9
      ctx.beginPath()
      ctx.moveTo(towerX + inset, y)
      ctx.lineTo(towerX + towerW - inset, y)
      ctx.stroke()
      step += 1
    }

    // Two railings.
    ctx.strokeStyle = '#f4c95d'
    ctx.lineWidth = 2.4
    ctx.beginPath()
    ctx.moveTo(towerX + 8, bottom + 2)
    ctx.lineTo(towerX + 8, top - 2)
    ctx.moveTo(towerX + towerW - 8, bottom + 2)
    ctx.lineTo(towerX + towerW - 8, top - 2)
    ctx.stroke()

    // Foot-over-bridge sign.
    const labelX = towerX + towerW / 2
    ctx.fillStyle = '#0a1624'
    roundedRect(ctx, labelX - 20, top - 4, 40, 16, 3)
    ctx.fill()
    ctx.strokeStyle = 'rgba(244, 201, 93, 0.65)'
    ctx.lineWidth = 1
    ctx.stroke()
    ctx.fillStyle = '#f4c95d'
    ctx.font = `700 10px ${FONT_DISPLAY}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('FOB', labelX, top + 4.5)

    // Direction chevrons near the active stair.
    ctx.fillStyle = active ? '#ffe6a3' : 'rgba(244, 201, 93, 0.45)'
    ctx.font = `700 13px ${FONT_MONO}`
    ctx.fillText('↑', labelX - 6, top + 24)
    ctx.fillText('↓', labelX + 6, top + 24)
    ctx.restore()
  }
}

function drawCoach(
  ctx: CanvasRenderingContext2D,
  train: Train,
  coach: string,
  x: number,
  top: number,
  isEngine: boolean,
): void {
  const height = 54
  const middle = x + COACH_WIDTH / 2
  const color = isEngine ? '#1f3449' : train.id === 'golconda-17228' ? '#77413e' : '#2d5e91'
  const highlight = isEngine ? '#345069' : train.id === 'golconda-17228' ? '#99504a' : '#437dbb'

  ctx.save()
  roundedRect(ctx, x, top, COACH_WIDTH, height, 5)
  const body = ctx.createLinearGradient(0, top, 0, top + height)
  body.addColorStop(0, highlight)
  body.addColorStop(0.32, color)
  body.addColorStop(1, '#1a2d3f')
  ctx.fillStyle = body
  ctx.fill()
  ctx.strokeStyle = 'rgba(6, 14, 23, 0.75)'
  ctx.lineWidth = 2
  ctx.stroke()

  // Roof highlight and the yellow railway stripe.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)'
  ctx.fillRect(x + 8, top + 3, COACH_WIDTH - 16, 2)
  ctx.fillStyle = '#f4c95d'
  ctx.fillRect(x + 6, top + height - 10, COACH_WIDTH - 12, 2)

  if (isEngine) {
    ctx.fillStyle = '#f4e8d2'
    ctx.font = `800 20px ${FONT_DISPLAY}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('ENG', middle, top + 23)
    ctx.fillStyle = '#ffd58b'
    ctx.beginPath()
    ctx.arc(x + 20, top + 26, 4, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = 'rgba(0, 0, 0, 0.38)'
    ctx.fillRect(x + COACH_WIDTH - 30, top + 18, 20, 8)
    ctx.restore()
    return
  }

  // Warm windows, split so the centre door remains visible.
  for (const windowX of [x + 10, x + 84]) {
    for (const windowY of [top + 10, top + 28]) {
      ctx.fillStyle = '#f7dca4'
      roundedRect(ctx, windowX, windowY, 34, 11, 2)
      ctx.fill()
      ctx.fillStyle = 'rgba(20, 35, 50, 0.25)'
      ctx.fillRect(windowX + 1, windowY + 7, 32, 2)
    }
  }

  // Centre door — the boarding target.
  ctx.fillStyle = 'rgba(8, 18, 29, 0.75)'
  roundedRect(ctx, middle - 12, top + 9, 24, height - 18, 3)
  ctx.fill()
  ctx.strokeStyle = 'rgba(244, 232, 210, 0.6)'
  ctx.lineWidth = 1.2
  ctx.stroke()
  ctx.fillStyle = 'rgba(247, 220, 164, 0.75)'
  ctx.fillRect(middle - 7, top + 14, 14, 10)
  ctx.strokeStyle = 'rgba(8, 18, 29, 0.7)'
  ctx.beginPath()
  ctx.moveTo(middle, top + 14)
  ctx.lineTo(middle, top + 24)
  ctx.stroke()

  // Coach code.
  ctx.fillStyle = '#fff7e8'
  ctx.font = `800 19px ${FONT_DISPLAY}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(coach, x + 28, top + 35)
  ctx.restore()
}

function drawTrain(ctx: CanvasRenderingContext2D, run: StationRun, train: Train): void {
  const { y, alpha } = trainAt(train, run.elapsed)
  const top = y - 72
  ctx.save()
  ctx.globalAlpha = alpha
  train.rake.forEach((coach, index) => {
    const x = TRAIN_X + index * COACH_STEP
    drawCoach(ctx, train, coach, x, top, coach === 'ENG')
  })
  ctx.restore()
}

function drawPlatformBoard(
  ctx: CanvasRenderingContext2D,
  platform: Platform,
  train: Train | undefined,
): void {
  const floorY = PLATFORM_FLOOR[platform]
  const x = 170
  const y = floorY - 110
  const width = 404
  const height = 31

  ctx.save()
  roundedRect(ctx, x, y, width, height, 4)
  ctx.fillStyle = '#07101a'
  ctx.fill()
  ctx.strokeStyle = 'rgba(255, 207, 112, 0.35)'
  ctx.lineWidth = 1
  ctx.stroke()

  // Platform badge.
  ctx.fillStyle = platform === 1 ? '#f4c95d' : '#d7b24f'
  roundedRect(ctx, x + 2, y + 2, 50, height - 4, 3)
  ctx.fill()
  ctx.fillStyle = '#131d29'
  ctx.font = `800 18px ${FONT_DISPLAY}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(`PF ${platform}`, x + 27, y + height / 2 + 1)

  // LED board text. Trains without a name board deliberately omit the name.
  let text = 'NO TRAIN · CHECK THE PA'
  let color = 'rgba(255, 207, 112, 0.5)'
  if (train) {
    const namePart = train.nameBoard ? ` ${train.name}` : ''
    text = `${train.number}${namePart} → ${train.destination}`
    color = '#ffcf70'
  }

  let fontSize = 20
  ctx.textAlign = 'left'
  do {
    ctx.font = `700 ${fontSize}px ${FONT_DISPLAY}`
    fontSize -= 1
  } while (ctx.measureText(text).width > width - 68 && fontSize > 11)
  ctx.fillStyle = color
  ctx.fillText(text, x + 60, y + height / 2 + 1)

  // Tiny scanline flicker to sell the LED strip.
  ctx.fillStyle = 'rgba(7, 16, 26, 0.25)'
  for (let line = y + 4; line < y + height - 2; line += 5) {
    ctx.fillRect(x + 54, line, width - 57, 1)
  }
  ctx.restore()
}

function drawObstacles(ctx: CanvasRenderingContext2D, platform: Platform): void {
  const floorY = PLATFORM_FLOOR[platform]
  const zones =
    platform === 1
      ? [
          { from: 240, to: 292 },
          { from: 640, to: 712 },
        ]
      : platform === 2
        ? [
            { from: 520, to: 584 },
            { from: 760, to: 812 },
          ]
        : [{ from: 430, to: 492 }]

  for (const zone of zones) {
    const center = (zone.from + zone.to) / 2
    ctx.save()
    // Warning marks on the floor.
    ctx.fillStyle = 'rgba(244, 201, 93, 0.22)'
    ctx.fillRect(zone.from, floorY + 1, zone.to - zone.from, 3)

    // Suitcase.
    ctx.fillStyle = '#5a3c2d'
    roundedRect(ctx, center - 22, floorY - 25, 22, 25, 3)
    ctx.fill()
    ctx.strokeStyle = '#c8925d'
    ctx.lineWidth = 1.5
    ctx.stroke()
    ctx.fillStyle = '#c8925d'
    ctx.fillRect(center - 18, floorY - 21, 2, 17)
    ctx.fillRect(center - 7, floorY - 21, 2, 17)
    ctx.beginPath()
    ctx.arc(center - 16, floorY - 1, 2.2, 0, Math.PI * 2)
    ctx.arc(center - 4, floorY - 1, 2.2, 0, Math.PI * 2)
    ctx.fill()

    // A fellow passenger who is definitely not moving.
    for (const [offset, height, color] of [
      [6, 44, '#7b96a8'],
      [20, 38, '#c26748'],
      [32, 47, '#5d7f77'],
    ] as const) {
      const px = center + offset
      ctx.fillStyle = color
      roundedRect(ctx, px - 6, floorY - height + 12, 12, height - 12, 4)
      ctx.fill()
      ctx.fillStyle = '#d9a177'
      ctx.beginPath()
      ctx.arc(px, floorY - height + 6, 5.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#182431'
      ctx.fillRect(px - 5, floorY - height + 1, 10, 3)
    }
    ctx.restore()
  }
}

function drawPlayer(ctx: CanvasRenderingContext2D, run: StationRun): void {
  const floorY = PLATFORM_FLOOR[run.player.platform]
  const x = run.player.x
  const obstacle = obstacleAt(run.player.platform, x)
  const bob = obstacle ? 0 : Math.sin(run.elapsed * 12) * 1.2

  ctx.save()
  ctx.translate(0, bob)
  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)'
  ctx.beginPath()
  ctx.ellipse(x, floorY + 1, 17, 5, 0, 0, Math.PI * 2)
  ctx.fill()

  // Backpack behind the torso.
  ctx.fillStyle = '#9f2f28'
  roundedRect(ctx, x - 19, floorY - 34, 13, 22, 4)
  ctx.fill()
  ctx.fillStyle = '#d85a47'
  ctx.fillRect(x - 16, floorY - 27, 6, 7)

  // Legs.
  ctx.fillStyle = '#1b3348'
  ctx.fillRect(x - 8, floorY - 17, 7, 17)
  ctx.fillRect(x + 1, floorY - 17, 7, 17)
  ctx.fillStyle = '#f4e8d2'
  ctx.fillRect(x - 10, floorY - 3, 10, 3)
  ctx.fillRect(x + 1, floorY - 3, 10, 3)

  // Bright jacket.
  ctx.fillStyle = '#ff7a3d'
  roundedRect(ctx, x - 11, floorY - 42, 22, 27, 7)
  ctx.fill()
  ctx.fillStyle = '#ffd58b'
  ctx.fillRect(x - 2, floorY - 42, 4, 20)

  // Head.
  ctx.fillStyle = '#d9a177'
  ctx.beginPath()
  ctx.arc(x, floorY - 50, 8, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#1e2a36'
  ctx.beginPath()
  ctx.arc(x, floorY - 53, 8, Math.PI, Math.PI * 2)
  ctx.fill()
  ctx.fillRect(x - 8, floorY - 54, 16, 2)

  // You marker.
  ctx.font = `800 12px ${FONT_DISPLAY}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const tagWidth = 30
  roundedRect(ctx, x - tagWidth / 2, floorY - 76, tagWidth, 15, 7.5)
  ctx.fillStyle = '#f4e8d2'
  ctx.fill()
  ctx.fillStyle = '#142131'
  ctx.fillText('YOU', x, floorY - 68)

  if (obstacle) {
    ctx.font = `700 15px ${FONT_DISPLAY}`
    const textWidth = Math.max(68, ctx.measureText(obstacle.label).width + 22)
    const bubbleX = Math.min(STATION_WIDTH - textWidth - 8, Math.max(8, x - textWidth / 2))
    const bubbleY = floorY - 110
    roundedRect(ctx, bubbleX, bubbleY, textWidth, 26, 8)
    ctx.fillStyle = '#f4e8d2'
    ctx.fill()
    ctx.fillStyle = '#142131'
    ctx.textAlign = 'center'
    ctx.fillText(obstacle.label, bubbleX + textWidth / 2, bubbleY + 14)
    ctx.beginPath()
    ctx.moveTo(x - 6, bubbleY + 26)
    ctx.lineTo(x, bubbleY + 33)
    ctx.lineTo(x + 6, bubbleY + 26)
    ctx.fillStyle = '#f4e8d2'
    ctx.fill()
  }
  ctx.restore()
}

function drawGround(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#070f18'
  ctx.fillRect(0, 512, STATION_WIDTH, 88)
  // Tracks running along the bottom edge.
  ctx.strokeStyle = 'rgba(133, 158, 178, 0.17)'
  ctx.lineWidth = 3
  for (const y of [538, 562, 584]) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(STATION_WIDTH, y)
    ctx.stroke()
  }
  ctx.strokeStyle = 'rgba(133, 158, 178, 0.12)'
  ctx.lineWidth = 4
  for (let x = 0; x < STATION_WIDTH; x += 34) {
    ctx.beginPath()
    ctx.moveTo(x, 530)
    ctx.lineTo(x + 10, 592)
    ctx.stroke()
  }
  ctx.fillStyle = '#f4c95d'
  for (let x = 0; x < STATION_WIDTH; x += 24) {
    ctx.beginPath()
    ctx.moveTo(x, 500)
    ctx.lineTo(x + 12, 500)
    ctx.lineTo(x + 6, 508)
    ctx.lineTo(x - 6, 508)
    ctx.closePath()
    ctx.fill()
  }
}

export function renderStation(
  ctx: CanvasRenderingContext2D,
  run: StationRun,
  dpr: number,
): void {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, STATION_WIDTH, STATION_HEIGHT)
  drawBackground(ctx)

  // Platform beds and trains.
  for (const platform of [3, 2, 1] as Platform[]) {
    drawPlatformBed(ctx, PLATFORM_FLOOR[platform])
  }

  // Trains sit over their platforms, but under the stair towers.
  for (const platform of [3, 2, 1] as Platform[]) {
    for (const train of run.trains) {
      if (train.platform === platform) drawTrain(ctx, run, train)
    }
  }

  drawStairs(ctx, STAIR_ZONES.some(([from, to]) => run.player.x >= from && run.player.x <= to))

  for (const platform of [3, 2, 1] as Platform[]) {
    drawPlatformBoard(
      ctx,
      platform,
      run.trains.find((train) => train.platform === platform),
    )
    drawObstacles(ctx, platform)
  }

  drawGround(ctx)
  drawPlayer(ctx, run)
}
