import { create } from 'zustand'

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
  setText(text: string): void
  setSelectedToken(t: number | null): void
  setZoom(z: ZoomOrigin | null): void
}

export const useViewStore = create<ViewState>((set) => ({
  text: null,
  selectedToken: null,
  zoom: null,
  setText: (text) => set({ text, selectedToken: null }),
  setSelectedToken: (selectedToken) => set({ selectedToken }),
  setZoom: (zoom) => set({ zoom }),
}))
