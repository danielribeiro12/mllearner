import { useCallback, useState } from 'react'
import { wordLabel } from '../components/display'
import { TokenChip } from '../components/TokenChip'
import { splitWords } from '../engine'
import { useExperiment } from '../pages/experiment'
import { useViewStore } from '../store/viewStore'
import { WordPicker } from './WordPicker'

/** The sentence as chips, built from words the model knows: add, change or remove words, or load an example. */
export function SentenceBuilder() {
  const { trace, text, examples, weights, tokenized, selected: focus } = useExperiment()
  const { setText: onChange, setSelectedToken: onSelect, selectedToken } = useViewStore()
  const maxTokens = weights.config.block_size
  const [open, setOpen] = useState<'add' | 'change' | null>(null)
  const close = useCallback(() => setOpen(null), [])
  const words = splitWords(text)
  const full = trace.tokens.length >= maxTokens
  // Position 0 is <bos>, which isn't the learner's to change.
  const target = selectedToken !== null && selectedToken > 0 && selectedToken === focus ? selectedToken : null
  const mode = open === 'change' && target === null ? null : open === 'add' && full ? null : open

  const pick = (word: string) => {
    if (mode === 'change' && target !== null) {
      onChange(words.with(target - 1, word).join(' '))
      onSelect(target)
    } else {
      onChange([...words, word].join(' '))
    }
  }
  const toggle = (m: 'add' | 'change') => setOpen(mode === m ? null : m)

  return (
    <div className="sentence-builder">
      <span className="sentence-label">Your sentence</span>
      <div className="token-row" role="group" aria-label="Your sentence. Click a word to focus on it.">
        {trace.tokens.map((t, i) => (
          <TokenChip key={i} token={t} position={i} selected={i === focus} onClick={() => onSelect(i)} />
        ))}
      </div>
      <div className="sentence-actions">
        <button type="button" className="btn small" onClick={() => toggle('add')} aria-expanded={mode === 'add'} disabled={full}>
          + Add word
        </button>
        {target !== null && (
          <button type="button" className="btn small" onClick={() => toggle('change')} aria-expanded={mode === 'change'}>
            Change “{wordLabel(trace.tokens[target])}”
          </button>
        )}
        <button type="button" className="btn small" onClick={() => onChange(words.slice(0, -1).join(' '))} disabled={words.length === 0}>
          Remove last
        </button>
        <select className="btn small" aria-label="Example sentences" value="" onChange={(e) => onChange(e.target.value)}>
          <option value="" disabled>
            Examples
          </option>
          {examples.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>
      {mode && <WordPicker trace={trace} replacing={mode === 'change' && target !== null ? wordLabel(trace.tokens[target]) : null} onPick={pick} onClose={close} />}
      {tokenized.unknown.length > 0 && (
        <p className="input-note">
          The model has never seen {tokenized.unknown.map((w) => `“${w}”`).join(', ')}, so it reads{' '}
          {tokenized.unknown.length === 1 ? 'that word' : 'those words'} as “unknown”.
        </p>
      )}
      {tokenized.dropped > 0 && (
        <p className="input-note">
          The model reads at most {maxTokens} words at once, so the last {tokenized.dropped === 1 ? 'word was' : `${tokenized.dropped} words were`} left out.
        </p>
      )}
    </div>
  )
}
