import { useCallback, useState } from 'react'
import { wordLabel } from '../components/display'
import { Word } from '../components/Word'
import { splitWords } from '../engine'
import { useExperiment } from '../pages/experiment'
import { useViewStore } from '../store/viewStore'
import { morph } from './morph'
import { WordPicker } from './WordPicker'

/** The learner's sentence. Pages that draw something on the words themselves show their own version instead. */
export function SentenceWords() {
  const { trace, selected } = useExperiment()
  const select = useViewStore((s) => s.setSelectedToken)
  return (
    <div className={trace.tokens.length > 9 ? 'words many' : 'words'} role="group" aria-label="Your sentence. Click a word to focus on it.">
      {trace.tokens.map((t, i) => (
        <Word key={i} token={t} position={i} state={i === selected ? 'lit' : undefined} onClick={() => select(i)} />
      ))}
    </div>
  )
}

const change = (run: () => void) => morph(run, { wordsOnly: true })

/** Add, change or remove words the model knows, or load an example. */
export function SentenceTools() {
  const { trace, text, examples, weights, tokenized, selected } = useExperiment()
  const { setText, setSelectedToken, selectedToken } = useViewStore()
  const maxTokens = weights.config.block_size
  const [open, setOpen] = useState<'add' | 'change' | null>(null)
  const close = useCallback(() => setOpen(null), [])
  const words = splitWords(text)
  const full = trace.tokens.length >= maxTokens
  // Position 0 is the start marker, which isn't the learner's to change.
  const target = selectedToken !== null && selectedToken > 0 && selectedToken === selected ? selectedToken : null
  const mode = open === 'change' && target === null ? null : open === 'add' && full ? null : open

  const pick = (word: string) =>
    change(() => {
      if (mode === 'change' && target !== null) {
        setText(words.with(target - 1, word).join(' '))
        setSelectedToken(target)
      } else {
        setText([...words, word].join(' '))
      }
    })
  const toggle = (m: 'add' | 'change') => setOpen(mode === m ? null : m)

  return (
    <div className="sentence-tools">
      <button type="button" className="btn small" onClick={() => toggle('add')} aria-expanded={mode === 'add'} disabled={full}>
        + Add word
      </button>
      {target !== null && (
        <button type="button" className="btn small" onClick={() => toggle('change')} aria-expanded={mode === 'change'}>
          Change “{wordLabel(trace.tokens[target])}”
        </button>
      )}
      <button type="button" className="btn small" onClick={() => change(() => setText(words.slice(0, -1).join(' ')))} disabled={words.length === 0}>
        Remove last
      </button>
      <select className="btn small" aria-label="Example sentences" value="" onChange={(e) => change(() => setText(e.target.value))}>
        <option value="" disabled>
          Examples
        </option>
        {examples.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
      {mode && <WordPicker trace={trace} replacing={mode === 'change' && target !== null ? wordLabel(trace.tokens[target]) : null} onPick={pick} onClose={close} />}
      {tokenized.unknown.length > 0 && (
        <p className="sentence-note">
          The model has never seen {tokenized.unknown.map((w) => `“${w}”`).join(', ')}, so it reads {tokenized.unknown.length === 1 ? 'that word' : 'those words'} as
          “unknown”.
        </p>
      )}
      {tokenized.dropped > 0 && (
        <p className="sentence-note">
          The model reads at most {maxTokens} words at once, so the last {tokenized.dropped === 1 ? 'word was' : `${tokenized.dropped} words were`} left out.
        </p>
      )}
    </div>
  )
}
