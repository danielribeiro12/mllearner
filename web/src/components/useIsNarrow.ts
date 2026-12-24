import { useSyncExternalStore } from 'react'

/** Phone-sized windows. Keep in step with the `max-width: 760px` media queries. */
const QUERY = '(max-width: 760px)'

function subscribe(onChange: () => void) {
  const mq = window.matchMedia(QUERY)
  mq.addEventListener('change', onChange)
  return () => mq.removeEventListener('change', onChange)
}

export function useIsNarrow(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => false)
}
