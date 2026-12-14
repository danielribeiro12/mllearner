import type { Tensor } from './tensor'

/** Trace event ids are their scope strings, e.g. "block.0.attn.head.1.scores". */
export type TensorId = string

export type AttrValue = number | boolean | string | readonly number[]

export interface TraceEvent {
  id: TensorId
  /** "param", "embedding", "matmul", "add", "scale", "mask", "softmax", "layernorm", "gelu", "split", "concat", "rownorm", "ablate" */
  op: string
  inputs: TensorId[]
  shape: number[]
  data: Float32Array
  /** Same as id; kept so modules can read events by scope prefix. */
  scope: string
  /** Op settings a visualization needs to draw the op, e.g. { transposeB: true }. */
  attrs: Record<string, AttrValue>
}

export interface Trace {
  tokens: string[]
  ids: number[]
  /** The model's vocabulary, for labelling logits and probabilities. */
  vocab: readonly string[]
  events: Map<TensorId, TraceEvent>
  get(id: TensorId): TraceEvent
  /** Events whose scope is `scope` or lies under it ("block.0" matches "block.0.attn.q"), in recording order. */
  byScope(scope: string): TraceEvent[]
}

export function inScope(eventScope: string, scope: string): boolean {
  return scope === '' || eventScope === scope || eventScope.startsWith(`${scope}.`)
}

/** Records events while the forward pass runs, then freezes them into a Trace. */
export class Tracer {
  private readonly events = new Map<TensorId, TraceEvent>()

  record(id: TensorId, op: string, inputs: TensorId[], t: Tensor, attrs: Record<string, AttrValue> = {}): TensorId {
    if (this.events.has(id)) throw new Error(`duplicate trace id ${id}`)
    for (const input of inputs) {
      if (!this.events.has(input)) throw new Error(`${id}: unknown input ${input}`)
    }
    this.events.set(id, { id, op, inputs, shape: [...t.shape], data: t.data, scope: id, attrs })
    return id
  }

  tensor(id: TensorId): Tensor {
    const e = this.events.get(id)
    if (!e) throw new Error(`unknown trace id ${id}`)
    return e
  }

  finish(tokens: string[], ids: number[], vocab: readonly string[] = []): Trace {
    const events = this.events
    return {
      tokens,
      ids,
      vocab,
      events,
      get(id) {
        const e = events.get(id)
        if (!e) throw new Error(`unknown trace id ${id}`)
        return e
      },
      byScope: (scope) => [...events.values()].filter((e) => inScope(e.scope, scope)),
    }
  }
}
