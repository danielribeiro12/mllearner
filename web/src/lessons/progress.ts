import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface ProgressState {
  /** Checkpoint id → whether the learner's first guess was right. */
  answered: Record<string, boolean>
  /** Lesson ids the learner folded away. */
  folded: string[]
  record(id: string, correct: boolean): void
  setFolded(lesson: string, folded: boolean): void
  reset(): void
}

/** Learner progress, kept in localStorage (no accounts, no backend). */
export const useProgress = create<ProgressState>()(
  persist(
    (set) => ({
      answered: {},
      folded: [],
      record: (id, correct) => set((s) => (id in s.answered ? s : { answered: { ...s.answered, [id]: correct } })),
      setFolded: (lesson, folded) =>
        set((s) => ({ folded: folded ? [...new Set([...s.folded, lesson])] : s.folded.filter((l) => l !== lesson) })),
      reset: () => set({ answered: {}, folded: [] }),
    }),
    { name: 'llm-zoom-progress', version: 1 },
  ),
)
