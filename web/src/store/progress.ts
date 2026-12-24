import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface ProgressState {
  /** The furthest journey step opened so far, by index. Later steps are still locked. */
  reached: number
  /** The journey is finished (or skipped), so the rest of the site is open. */
  unlocked: boolean
  reach(step: number): void
  unlock(): void
  startOver(): void
}

/** What the site remembers about a visitor, kept in localStorage (no accounts, no backend). */
export const useProgress = create<ProgressState>()(
  persist(
    (set) => ({
      reached: 0,
      unlocked: false,
      reach: (step) => set((s) => ({ reached: Math.max(s.reached, step) })),
      unlock: () => set({ unlocked: true }),
      startOver: () => set({ reached: 0, unlocked: false }),
    }),
    {
      name: 'llm-zoom-progress',
      version: 3,
      // Earlier versions had no journey, so everyone starts it from the beginning.
      migrate: () => ({ reached: 0, unlocked: false }) as ProgressState,
    },
  ),
)
