import { create } from 'zustand'
import { parseWeights, type ModelWeights, type WeightsFile } from '../engine'

export interface TestSentence {
  text: string
  tokens: string[]
}

interface ModelState {
  status: 'idle' | 'loading' | 'ready' | 'error'
  weights: ModelWeights | null
  sentences: TestSentence[]
  error: string | null
  load(): Promise<void>
}

const url = (path: string) => `${import.meta.env.BASE_URL}model/${path}`

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(url(path))
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`)
  return (await res.json()) as T
}

/** The trained weights and the fixed test sentences, loaded once. */
export const useModelStore = create<ModelState>((set, get) => ({
  status: 'idle',
  weights: null,
  sentences: [],
  error: null,
  async load() {
    if (get().status !== 'idle') return
    set({ status: 'loading' })
    try {
      const [file, sentences] = await Promise.all([
        fetchJson<WeightsFile>('weights.json'),
        fetchJson<TestSentence[]>('golden/index.json'),
      ])
      set({ status: 'ready', weights: parseWeights(file), sentences })
    } catch (e) {
      set({ status: 'error', error: e instanceof Error ? e.message : String(e) })
    }
  },
}))
