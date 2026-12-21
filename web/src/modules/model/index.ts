import { flowTimeline } from '../shared/flowTimeline'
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
  lessonAfter: true,
  Component: ModelView,
  timeline: ({ trace, root }) =>
    flowTimeline(
      root,
      flowSteps(layerCount(trace.events.keys())).map((step) => {
        const m = /^block-(\d+)-(attn|ffn)$/.exec(step)
        return { step, label: m ? `block ${Number(m[1]) + 1} ${m[2] === 'attn' ? 'attention' : 'feed-forward'}` : STEP_LABELS[step] }
      }),
    ),
}
