import { create } from 'zustand'
import type { SampleSettings } from '../engine'

/**
 * The sentence shown until the learner changes it. The model is unusually sure of
 * its next word (cheese), and needs attention to get it, so switches have visible effects.
 */
export const DEFAULT_TEXT = 'the mouse ate the'

/** The box a zoom started from, so the camera can fly into it. */
export interface ZoomOrigin {
  rect: { x: number; y: number; width: number; height: number }
}

/** What the learner is looking at. The zoom path itself lives in the URL. */
interface ViewState {
  /** The sentence being run; null until the learner changes it, which means DEFAULT_TEXT. */
  text: string | null
  /** Token position in focus; null means the last token (the one being predicted from). */
  selectedToken: number | null
  zoom: ZoomOrigin | null
  sampling: SampleSettings
  /** Parts switched off (see knockoutUnits() in the engine). */
  knockouts: string[]
  toggleKnockout(unit: string): void
  clearKnockouts(): void
  setKnockouts(units: string[]): void
  setSampling(s: Partial<SampleSettings>): void
  setText(text: string): void
  setSelectedToken(t: number | null): void
  setZoom(z: ZoomOrigin | null): void
}

export const useViewStore = create<ViewState>((set) => ({
  text: null,
  selectedToken: null,
  zoom: null,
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
  setZoom: (zoom) => set({ zoom }),
}))

/** The sentence in use: the learner's own, or the default until they change it. */
export function useSentenceText(): string {
  return useViewStore((s) => s.text) ?? DEFAULT_TEXT
}
