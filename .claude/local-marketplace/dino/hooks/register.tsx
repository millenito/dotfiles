import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, Timer } from 'claude-code'

import type { Input } from '../types'
import { PIXEL_ROWS } from './game'

const AUTO_START_MS = 3000
const ROWS = PIXEL_ROWS / 2 + 1

const shown = atom({ plugin: 'dino', key: 'shown' } as const, null)
const input = atom({ plugin: 'dino', key: 'input' } as const, { jump: 0, duck: 0, pause: 0 })
const best = atom({ plugin: 'dino', key: 'best' } as const, 0)

const send = ($: EngineInterface, key: keyof Input) =>
  update($, input, i => ({ ...i, [key]: i[key] + 1 }))

export const register: Register = on => {
  let timer: Timer | undefined
  let isRunning = false

  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'dino',
      description: 'Show or hide the dino game; "auto" switches auto-start on or off',
      argumentHint: '[auto]',
      immediate: true,
    })
    const saved = Number((await $.store.get('best')) ?? 0)
    await update($, best, () => saved)
    return next(e)
  })

  on('command.run', { command: 'dino' }, async ($, e) => {
    if (e.args.trim() === 'auto') {
      const isOff = (await $.store.get('autoOff')) !== true
      await $.store.set('autoOff', isOff)
      if (isOff) timer?.cancel()
      return { text: `Dino auto-start ${isOff ? 'off' : 'on'}.` }
    }
    timer?.cancel()
    if ((await read($, shown)) !== null) {
      isRunning = false
      await update($, shown, () => null)
      return { text: 'Dino closed.' }
    }
    await update($, shown, () => 'manual' as const)
    return { text: 'Dino opened: SPACE to start.' }
  })

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined && (await $.store.get('autoOff')) !== true) {
      timer?.cancel()
      timer = $.clock.after(AUTO_START_MS, () => {
        void update($, shown, now => now ?? ('auto' as const))
      })
    }
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) {
      timer?.cancel()
      const now = await read($, shown)
      if (isRunning) {
        await send($, 'pause')
        $.ui.toast("Claude's done. Dino paused.")
      } else if (now === 'auto') {
        await update($, shown, () => null)
      }
    }
    return next(e)
  })

  // Claude needs an answer: the dialog takes the keys, so stop the game.
  on('classic.PermissionRequest', async ($, e, next) => {
    if (isRunning) await send($, 'pause')
    return next(e)
  })
  on('tool.call', { tool: 'AskUserQuestion' }, async ($, e, next) => {
    if (isRunning) await send($, 'pause')
    return next(e)
  })

  // Keys are the game's only while it shows and the prompt box is empty.
  on('ui.key', { component: 'Prompt', key: ['space', 'up', 'down'] }, async ($, e, next) => {
    const isOurs = !e.ctrl && !e.meta && !e.shift && (e.key === 'space' || isRunning)
    if (!isOurs || (await read($, shown)) === null) return next(e)
    if ((await $.prompt.read()).text.trim() !== '') return next(e)
    await send($, e.key === 'down' ? 'duck' : 'jump')
    return {}
  })

  on('ui.message', async ($, e, next) => {
    const { phase, score } = e.data as { phase: string; score: number }
    isRunning = phase === 'running'
    if (phase === 'over' && score > (await read($, best))) {
      await update($, best, () => score)
      await $.store.set('best', score)
    }
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const isShown = (await read($, shown)) !== null
    if (e.surface !== 'terminal' || !isShown || e.props.hasSurvey || e.props.maxRows < ROWS) {
      return next(e)
    }
    const { Client } = $.ui.resolve(e)
    const columns = Math.max(20, Math.min(100, e.props.bodyColumns))
    return (
      <Client
        key="board"
        module="./board.tsx"
        width={columns}
        height={ROWS}
        props={{ input: await read($, input), best: await read($, best), columns }}
      />
    )
  })
}
