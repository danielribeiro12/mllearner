import { BOS, UNK, type Tokenized } from '../engine'

interface SentenceInputProps {
  text: string
  examples: readonly string[]
  vocab: readonly string[]
  maxTokens: number
  tokenized: Tokenized
  onChange(text: string): void
}

/** A text box for the learner's own sentence, with examples and the words the model knows. */
export function SentenceInput({ text, examples, vocab, maxTokens, tokenized, onChange }: SentenceInputProps) {
  const words = vocab.filter((w) => w !== BOS && w !== UNK)
  const append = (w: string) => onChange(text.trim() ? `${text.trimEnd()} ${w}` : w)
  return (
    <div className="sentence-input">
      <div className="sentence-controls">
        <input
          type="text"
          value={text}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Type a sentence, e.g. the dog saw the"
          aria-label="Sentence"
          spellCheck={false}
          autoComplete="off"
        />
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
        <details className="vocab-menu">
          <summary>Words it knows ({words.length})</summary>
          <div className="vocab-list" role="group" aria-label="Click a word to add it">
            {words.map((w) => (
              <button key={w} type="button" onClick={() => append(w)}>
                {w}
              </button>
            ))}
          </div>
        </details>
      </div>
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
