import { create } from 'zustand'

/** The traced cell under the pointer, shared so every grid can highlight its sources. */
interface HoverState {
  hovered: { id: string; index: number } | null
  setHovered(h: { id: string; index: number } | null): void
}

export const useHoverStore = create<HoverState>((set) => ({
  hovered: null,
  setHovered: (hovered) => set({ hovered }),
}))
