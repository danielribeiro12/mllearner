import { create } from 'zustand'
import type { SampleSettings } from '../engine'

/**
 * The sentence shown until the learner changes it. The model is unusually sure of
 * its next word (cheese), and needs attention to get it, so switches have visible effects.
 */
export const DEFAULT_TEXT = 'the mouse ate the'

/** What the learner is looking at. The page itself lives in the URL. */
interface ViewState {
  /** The sentence being run; null until the learner changes it, which means DEFAULT_TEXT. */
  text: string | null
  /** Token position in focus; null means the last token (the one being predicted from). */
  selectedToken: number | null
  sampling: SampleSettings
  /** Parts switched off (see knockoutUnits() in the engine). */
  knockouts: string[]
  toggleKnockout(unit: string): void
  clearKnockouts(): void
  setKnockouts(units: string[]): void
  setSampling(s: Partial<SampleSettings>): void
  setText(text: string): void
  setSelectedToken(t: number | null): void
}

export const useViewStore = create<ViewState>((set) => ({
  text: null,
  selectedToken: null,
  sampling: { temperature: 1, topK: 0 },
  knockouts: [],
  toggleKnockout: (unit) =>
    set((state) => ({
      knockouts: state.knockouts.includes(unit) ? state.knockouts.filter((k) => k !== unit) : [...state.knockouts, unit],
    })),
  clearKnockouts: () => set({ knockouts: [] }),
  setKnockouts: (knockouts) => set({ knockouts }),
  setSampling: (s) => set((state) => ({ sampling: { ...state.sampling, ...s } })),
  setText: (text) => set({ text, selectedToken: null }),
  setSelectedToken: (selectedToken) => set({ selectedToken }),
}))

/** The sentence in use: the learner's own, or the default until they change it. */
export function useSentenceText(): string {
  return useViewStore((s) => s.text) ?? DEFAULT_TEXT
}
