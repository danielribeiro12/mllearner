import { create } from 'zustand'
import type { SampleSettings } from '../engine'
import { useModelStore } from './modelStore'

/** Where a zoom started, so the next view can grow out of the clicked box. */
export interface ZoomOrigin {
  dir: 'in' | 'out'
  rect?: { x: number; y: number; width: number; height: number }
  color?: string
}

/** What the learner is looking at. The zoom path itself lives in the URL. */
interface ViewState {
  /** The sentence being run; null until the learner types, which means the first example. */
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

/** The sentence in use: what the learner typed, or the first example until they type. */
export function useSentenceText(): string {
  const typed = useViewStore((s) => s.text)
  const first = useModelStore((s) => s.sentences[0]?.text)
  return typed ?? first ?? ''
}
