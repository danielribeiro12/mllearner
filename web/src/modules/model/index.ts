import { gsap } from 'gsap'
import type { VizModule } from '../types'
import { ModelView } from './ModelView'
import { flowSteps, layerCount } from './parts'

const STEP_LABELS: Record<string, string> = {
  input: 'tokens',
  embed: 'embeddings',
  final: 'final LayerNorm',
  output: 'output layer',
  predict: 'prediction',
}

/** Level 1: the whole model. Each box zooms into its part. */
export const modelModule: VizModule = {
  id: 'model',
  title: 'GPT model',
  children: ['embed', 'block', 'attention', 'mlp', 'layernorm', 'output', 'generate', 'token'],
  scopes: ['embed.*', 'block.*', 'final.norm', 'unembed', 'probs'],
  lesson: 'model',
  Component: ModelView,
  timeline({ trace, root }) {
    const q = gsap.utils.selector(root)
    const tl = gsap.timeline({ paused: true })
    tl.set(q('[data-flow]'), { opacity: 0.15 })
    tl.addLabel('start')
    for (const step of flowSteps(layerCount(trace.events.keys()))) {
      const targets = q(`[data-flow="${step}"]`)
      tl.to(targets, { opacity: 1, duration: 0.4, stagger: 0.05 })
      const m = /^block-(\d+)-(attn|ffn)$/.exec(step)
      tl.addLabel(m ? `block ${Number(m[1]) + 1} ${m[2] === 'attn' ? 'attention' : 'feed-forward'}` : STEP_LABELS[step])
    }
    return tl
  },
}
