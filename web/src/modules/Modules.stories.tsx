/**
 * Every zoom level, rendered on a real trace, for developing modules in
 * isolation: npm run ladle.
 */
import { TraceContext } from '../components/traceContext'
import { fixtureTrace } from '../fixtures/fixtureTrace'
import { getModule, ModuleHost } from './index'

const trace = fixtureTrace()

function Level({ module, scope }: { module: string; scope: string }) {
  return (
    <TraceContext.Provider value={trace}>
      <ModuleHost module={getModule(module)} trace={trace} scope={scope} />
    </TraceContext.Provider>
  )
}

export const Model = () => <Level module="model" scope="" />
export const Embeddings = () => <Level module="embed" scope="embed" />
export const Block = () => <Level module="block" scope="block.0" />
export const Attention = () => <Level module="attention" scope="block.0.attn" />
export const FeedForward = () => <Level module="mlp" scope="block.1.mlp" />
export const LayerNorm = () => <Level module="layernorm" scope="block.0.attn.norm" />
export const Output = () => <Level module="output" scope="" />
export const OpMatmulScores = () => <Level module="op" scope="block.0.attn.head.0.scores" />
export const OpMatmulLinear = () => <Level module="op" scope="block.1.mlp.up.matmul" />
export const OpSoftmax = () => <Level module="op" scope="block.0.attn.head.1.weights" />
export const OpMask = () => <Level module="op" scope="block.0.attn.head.0.masked" />
export const OpEmbedding = () => <Level module="op" scope="embed.tok" />
export const FollowToken = () => <Level module="token" scope="" />
/** Picking a word updates the store's text; the fixture trace stays fixed here, so the sentence won't grow. */
export const Generate = () => <Level module="generate" scope="" />
