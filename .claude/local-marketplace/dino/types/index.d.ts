export type Shown = 'auto' | 'manual' | null
/** Counters: the game acts when one grows, so no key press is lost to a redraw. */
export type Input = { jump: number; duck: number; pause: number }

declare module 'claude-code' {
  interface PluginState {
    dino: { shown: Shown; input: Input; best: number }
  }
}
