import type { ClientSurface } from 'claude-code'

import type { Input } from '../types'
import { TICK_MS, draw, duck, jump, newGame, pause, score, step } from './game'
import type { Game } from './game'

type Props = { input: Input; best: number; columns: number }
type State = { game: Game; seen: Input; props: Props }

const HINT = {
  ready: 'SPACE to start',
  running: 'SPACE jump  ↓ duck',
  paused: 'PAUSED, SPACE to resume',
  over: 'GAME OVER, SPACE to retry',
}

export default function Board(props: Props, surface: ClientSurface<State>) {
  const state: State = surface.state ?? { game: newGame(), seen: props.input, props }
  state.props = props

  if (surface.state === undefined) {
    surface.setState(state)
    const apply = (game: Game, seen: Input) => {
      const now = surface.state ?? state
      if (game === now.game && seen === now.seen) return
      if (game.phase !== now.game.phase) surface.post({ phase: game.phase, score: score(game) })
      surface.setState({ ...now, game, seen })
    }
    surface.every(TICK_MS, () => {
      const { game, seen, props: { input, columns } } = surface.state ?? state
      let next = game
      if (input.pause > seen.pause) next = pause(next)
      if (input.jump > seen.jump) next = jump(next)
      if (input.duck > seen.duck) next = duck(next)
      apply(step(next, columns), input)
    })
    // Heard only after a click on the game; otherwise keys come from the prompt.
    surface.onKey(({ key }) => {
      const { game, seen } = surface.state ?? state
      if (key === 'space' || key === ' ' || key === 'up') apply(jump(game), seen)
      if (key === 'down') apply(duck(game), seen)
    })
  }

  const { Box, Text } = surface.elements
  const { game } = state
  const points = score(game)
  return (
    <Box flexDirection="column">
      {draw(game, props.columns).map(row => <Text wrap="truncate-end">{row}</Text>)}
      <Text dimColor wrap="truncate-end">
        {`${'▔'.repeat(3)} ${points}  best ${Math.max(points, props.best)}  ${HINT[game.phase]}  /dino closes`}
      </Text>
    </Box>
  )
}
