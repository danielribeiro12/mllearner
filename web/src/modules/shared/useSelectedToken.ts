import type { Trace } from '../../engine'
import { useViewStore } from '../../store/viewStore'

/** The token position in focus: the learner's pick, or the last token. */
export function useSelectedToken(trace: Trace): number {
  const selected = useViewStore((s) => s.selectedToken)
  return selected !== null && selected < trace.tokens.length ? selected : trace.tokens.length - 1
}
