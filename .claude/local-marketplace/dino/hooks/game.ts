export type Phase = 'ready' | 'running' | 'paused' | 'over'
type Obstacle = { x: number; isBird: boolean }
export type Game = {
  phase: Phase
  y: number
  vy: number
  duck: number
  speed: number
  distance: number
  gap: number
  obstacles: Obstacle[]
}

// The terminal draws no faster than about this; for more speed raise START_SPEED.
export const TICK_MS = 33
const START_SPEED = 1.5
const TOP_SPEED = 3.2
export const PIXEL_ROWS = 14
const DINO_X = 4
const GRAVITY = 0.26
const JUMP = 2
// Terminals send no key-up, so a duck lasts a fixed number of ticks.
const DUCK_TICKS = 16
const BIRD_Y = 5

const STAND = ['   ####', '   # ##', '#  ####', '#####  ', ' ####  ', ' #  #  ']
const STEP = [...STAND.slice(0, 5), '  ##   ']
const DUCK = ['#   ####', '########', ' #####  ', ' #  #   ']
const CACTUS = [' # ', '## ', ' ##', ' # ']
const BIRD = [' #  ', '####', '  # ']

export const newGame = (phase: Phase = 'ready'): Game => ({
  phase, y: 0, vy: 0, duck: 0, speed: START_SPEED, distance: 0, gap: 40, obstacles: [],
})

export const score = (g: Game) => Math.floor(g.distance / 10)

export function jump(g: Game): Game {
  if (g.phase === 'ready' || g.phase === 'over') return newGame('running')
  if (g.phase === 'paused') return { ...g, phase: 'running' }
  return g.y === 0 ? { ...g, vy: JUMP, duck: 0 } : g
}

export function duck(g: Game): Game {
  if (g.phase !== 'running') return g
  return g.y > 0 ? { ...g, vy: -JUMP } : { ...g, duck: DUCK_TICKS }
}

export const pause = (g: Game): Game =>
  g.phase === 'running' ? { ...g, phase: 'paused' } : g

function hits(g: Game, o: Obstacle): boolean {
  // Hitboxes are a column inside the sprites, so a graze is forgiven.
  if (o.x + 2 < DINO_X + 1 || o.x > DINO_X + 5) return false
  const top = g.y + (g.duck > 0 ? DUCK.length : STAND.length)
  return o.isBird ? top > BIRD_Y && g.y < BIRD_Y + BIRD.length : g.y < CACTUS.length - 1
}

export function step(g: Game, columns: number, random = Math.random): Game {
  if (g.phase !== 'running') return g
  const y = Math.max(0, g.y + g.vy)
  const distance = g.distance + g.speed
  const obstacles = g.obstacles
    .map(o => ({ ...o, x: o.x - g.speed }))
    .filter(o => o.x > -5)
  let gap = g.gap - g.speed
  if (gap <= 0) {
    obstacles.push({ x: columns, isBird: distance > 400 && random() < 0.3 })
    gap = 28 * g.speed + random() * 35
  }
  const next: Game = {
    ...g, y, distance, obstacles, gap,
    vy: y === 0 ? 0 : g.vy - GRAVITY,
    duck: Math.max(0, g.duck - 1),
    speed: Math.min(TOP_SPEED, START_SPEED + distance / 2500),
  }
  return obstacles.some(o => hits(next, o)) ? { ...next, phase: 'over' } : next
}

/** Rows of text, two pixels to a cell. */
export function draw(g: Game, columns: number): string[] {
  const grid = Array.from({ length: PIXEL_ROWS }, () => new Array<boolean>(columns).fill(false))
  const put = (sprite: string[], x: number, y: number) =>
    sprite.forEach((line, r) => [...line].forEach((c, i) => {
      const row = grid[PIXEL_ROWS - Math.round(y) - sprite.length + r]
      const at = Math.round(x) + i
      if (c === '#' && row && at >= 0 && at < columns) row[at] = true
    }))
  for (const o of g.obstacles) put(o.isBird ? BIRD : CACTUS, o.x, o.isBird ? BIRD_Y : 0)
  const isStep = g.y === 0 && Math.floor(g.distance / 4) % 2 === 1
  put(g.duck > 0 ? DUCK : isStep ? STEP : STAND, DINO_X, g.y)

  const rows: string[] = []
  for (let r = 0; r < PIXEL_ROWS; r += 2) {
    let line = ''
    for (let c = 0; c < columns; c++) {
      const top = grid[r]?.[c]
      const bottom = grid[r + 1]?.[c]
      line += top ? (bottom ? '█' : '▀') : bottom ? '▄' : ' '
    }
    rows.push(line)
  }
  return rows
}
