import { logLimit } from '../config/balance.ts'
import type { GameState } from './types.ts'

export function pushLog(state: GameState, line: string) {
  state.log.unshift(line)
  if (state.log.length > logLimit) state.log.length = logLimit
}
