import { useEffect, useMemo } from 'react'
import { TokenChip } from '../components/TokenChip'
import { encode, forward } from '../engine'
import { getModule, ModuleHost } from '../modules'
import { useModelStore } from '../store/modelStore'
import { useViewStore } from '../store/viewStore'
import './app.css'

/** M0 demo: run the engine on a test sentence and show the embedding module. */
export function DemoPage() {
  const { status, weights, sentences, error, load } = useModelStore()
  const { sentenceIndex, setSentenceIndex } = useViewStore()

  useEffect(() => {
    void load()
  }, [load])

  const sentence = sentences[sentenceIndex]
  const trace = useMemo(
    () => (weights && sentence ? forward(weights, encode(sentence.text, weights.vocab)) : null),
    [weights, sentence],
  )

  if (status === 'error') return <p className="page">Could not load the model: {error}</p>
  if (!trace || !weights) return <p className="page">Loading the model…</p>

  return (
    <main className="page">
      <header>
        <h1>LLM Zoom</h1>
        <p className="lede">
          Each token becomes a row of {weights.config.d_model} numbers: the row for the word, plus the row for its
          position. Hover a cell to read its value.
        </p>
      </header>

      <label className="sentence-picker">
        Sentence{' '}
        <select value={sentenceIndex} onChange={(e) => setSentenceIndex(Number(e.target.value))}>
          {sentences.map((s, i) => (
            <option key={s.text} value={i}>
              {s.text}
            </option>
          ))}
        </select>
      </label>
      <p className="token-row" aria-label="Tokens">
        {trace.tokens.map((t, i) => (
          <TokenChip key={i} token={t} position={i} />
        ))}
      </p>

      <ModuleHost module={getModule('embed')} trace={trace} scope="embed" />

      <footer>
        Model: {weights.config.n_layer} layers, {weights.config.n_head} heads, d_model {weights.config.d_model},
        vocab {weights.config.vocab_size}. Validation loss {weights.metrics.val_loss.toFixed(3)}.
      </footer>
    </main>
  )
}
