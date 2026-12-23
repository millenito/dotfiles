import { expect, mock, test } from 'claude-code/testing'

import { duck, jump, newGame, step } from '../hooks/game'

const BAND = {
  plugin: 'dino', component: 'AbovePrompt', requestId: 'band', surface: 'terminal',
  props: {
    hasSurvey: false, isCollapsed: false, isWorking: true, maxRows: 20, bodyColumns: 60,
    scroll: { offset: 0, bodyRows: 20 }, view: {},
  },
} as const

test('a cactus kills a standing dino, a timed jump clears it', () => {
  const run = (isJumping: boolean) => {
    let g = newGame('running')
    for (let i = 0; i < 115; i++) {
      const near = g.obstacles.find(o => o.x > 4)
      if (isJumping && near && near.x < 16) g = jump(g)
      g = step(g, 60, () => 0.99)
    }
    return g.phase
  }
  expect(run(false)).toBe('over')
  expect(run(true)).toBe('running')
})

test('a duck clears a bird, standing does not', () => {
  const run = (isDucking: boolean) => {
    let g = { ...newGame('running'), gap: 999, obstacles: [{ x: 14, isBird: true }] }
    if (isDucking) g = { ...g, ...duck(g) }
    for (let i = 0; i < 25; i++) g = { ...g, ...step(g, 60) }
    return g.phase
  }
  expect(run(false)).toBe('over')
  expect(run(true)).toBe('running')
})

test('auto-starts after 3s, plays, pauses when Claude is done', async ($, on) => {
  const clock = mock.clock(on)
  mock.store(on)
  const toasts: string[] = []
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', () => ({ text: '' }))
  on('ui.toast', (_, e) => { toasts.push(e.text); return { value: undefined } })
  on('ui.render', ($, e) => { const { Text } = $.ui.resolve(e); return <Text>engine</Text> })
  const ui = await $.ui.mount(BAND)
  const shows = async () => (await ui.find({ key: 'board' })) !== undefined
  const says = async (text: RegExp) => (await ui.find({ type: 'Text', text, in: 'board' })) !== undefined
  const turn = { text: 'hi', turnId: 't1' }
  const done = { ...turn, reason: 'answer', durationMs: 1, answer: '' } as never

  await $.turn.start(turn)
  await clock.advance(2900)
  expect(await shows()).toBe(false)
  await $.turn.complete(done)
  await clock.advance(1000)
  expect(await shows()).toBe(false)

  await $.turn.start(turn)
  await clock.advance(3000)
  expect(await shows()).toBe(true)

  expect(await says(/SPACE to start/)).toBe(true)
  // The kit cannot raise a prompt key; this is the clicked-game path.
  await ui.key({ key: 'space', in: 'board' })
  await ui.advance(80)
  expect(await says(/SPACE jump/)).toBe(true)

  await $.turn.complete(done)
  await ui.advance(80)
  expect(await says(/PAUSED/)).toBe(true)
  expect(toasts).toHaveLength(1)
  await ui.unmount()
})

test('/dino toggles, /dino auto stops the auto-start', async ($, on) => {
  const clock = mock.clock(on)
  mock.store(on)
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('ui.render', ($, e) => { const { Text } = $.ui.resolve(e); return <Text>engine</Text> })
  const ui = await $.ui.mount(BAND)
  const shows = async () => (await ui.find({ key: 'board' })) !== undefined
  const run = (args: string) => $.command.run({ command: 'dino', args } as never)

  await run('')
  expect(await shows()).toBe(true)
  await run('')
  expect(await shows()).toBe(false)
  await run('auto')
  await $.turn.start({ text: 'hi', turnId: 't1' })
  await clock.advance(5000)
  expect(await shows()).toBe(false)
  await ui.unmount()
})
