import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface ProgressState {
  /** The visitor has been past the challenge, so the site opens on the overview. */
  introDone: boolean
  finishIntro(): void
}

/** What the site remembers about a visitor, kept in localStorage (no accounts, no backend). */
export const useProgress = create<ProgressState>()(
  persist((set) => ({ introDone: false, finishIntro: () => set({ introDone: true }) }), {
    name: 'llm-zoom-progress',
    version: 2,
    migrate: (old) => ({ introDone: Boolean((old as Partial<ProgressState> | null)?.introDone) }) as ProgressState,
  }),
)
