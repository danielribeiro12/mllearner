import { tensor, type Tensor } from './tensor'

export interface ModelConfig {
  vocab_size: number
  block_size: number
  n_layer: number
  n_head: number
  d_model: number
  d_head: number
  d_mlp: number
  ln_eps: number
}

/** The JSON written by training/export_weights.py. Linear weights are [in, out]. */
export interface WeightsFile {
  format: string
  config: ModelConfig
  vocab: string[]
  metrics: Record<string, number>
  linearLayout: 'in_out'
  params: Record<string, { shape: number[]; data: number[] }>
}

export interface ModelWeights {
  config: ModelConfig
  vocab: string[]
  /** Training results, e.g. { train_loss, val_loss, steps }. */
  metrics: Record<string, number>
  /** Keyed by parameter scope, e.g. "block.0.attn.q.weight". */
  params: Map<string, Tensor>
}

export function parseWeights(file: WeightsFile): ModelWeights {
  if (file.format !== 'llm-zoom-weights/1' || file.linearLayout !== 'in_out') {
    throw new Error(`unsupported weights format ${file.format}`)
  }
  const params = new Map(Object.entries(file.params).map(([name, p]) => [name, tensor(p.shape, p.data)]))
  return { config: file.config, vocab: file.vocab, metrics: file.metrics, params }
}
