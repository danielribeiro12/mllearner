import { useCallback, useState } from 'react'
import { TokenChip } from '../components/TokenChip'
import { splitWords, UNK, type Tokenized, type Trace } from '../engine'
import { WordPicker } from './WordPicker'

interface SentenceBuilderProps {
  trace: Trace
  text: string
  examples: readonly string[]
  maxTokens: number
  tokenized: Tokenized
  /** The token the learner clicked, or null when the last one is in focus by default. */
  selectedToken: number | null
  onSelect(position: number): void
  onChange(text: string): void
}

/** The sentence as chips, built from words the model knows: add, change or remove words, or load an example. */
export function SentenceBuilder({ trace, text, examples, maxTokens, tokenized, selectedToken, onSelect, onChange }: SentenceBuilderProps) {
  const [open, setOpen] = useState<'add' | 'change' | null>(null)
  const close = useCallback(() => setOpen(null), [])
  const words = splitWords(text)
  const full = trace.tokens.length >= maxTokens
  const focus = selectedToken ?? trace.tokens.length - 1
  // Position 0 is <bos>, which isn't the learner's to change.
  const target = selectedToken !== null && selectedToken > 0 ? selectedToken : null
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
      <div className="token-row" role="group" aria-label="Your sentence. Click a word to focus on it.">
        {trace.tokens.map((t, i) => (
          <TokenChip key={i} token={t} position={i} selected={i === focus} onClick={() => onSelect(i)} />
        ))}
      </div>
      <div className="sentence-actions">
        <button type="button" onClick={() => toggle('add')} aria-expanded={mode === 'add'} disabled={full}>
          + Add word
        </button>
        {target !== null && (
          <button type="button" onClick={() => toggle('change')} aria-expanded={mode === 'change'}>
            Change “{trace.tokens[target]}”
          </button>
        )}
        <button type="button" onClick={() => onChange(words.slice(0, -1).join(' '))} disabled={words.length === 0}>
          Remove last
        </button>
        <select aria-label="Example sentences" value="" onChange={(e) => onChange(e.target.value)}>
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
      {mode && <WordPicker trace={trace} replacing={mode === 'change' && target !== null ? trace.tokens[target] : null} onPick={pick} onClose={close} />}
      {tokenized.unknown.length > 0 && (
        <p className="input-note">
          The model has never seen {tokenized.unknown.map((w) => `“${w}”`).join(', ')}, so{' '}
          {tokenized.unknown.length === 1 ? 'it becomes' : 'they become'} {UNK}.
        </p>
      )}
      {tokenized.dropped > 0 && (
        <p className="input-note">
          The model reads at most {maxTokens} tokens, so the last {tokenized.dropped} word
          {tokenized.dropped === 1 ? ' was' : 's were'} left out.
        </p>
      )}
    </div>
  )
}
