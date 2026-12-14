import { create } from 'zustand'

/** What the learner is looking at. M1 adds the zoom path, selected token and knockouts. */
interface ViewState {
  sentenceIndex: number
  setSentenceIndex(i: number): void
}

export const useViewStore = create<ViewState>((set) => ({
  sentenceIndex: 0,
  setSentenceIndex: (sentenceIndex) => set({ sentenceIndex }),
}))
