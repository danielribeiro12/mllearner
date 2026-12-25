import { useEffect, useRef, useState } from 'react'
import { rowOf, topK } from '../components/display'
import { prefersLessMotion } from '../components/usePrefersReducedMotion'
import { BOS, UNK, type Trace } from '../engine'
import { WORD_GROUPS } from './wordGroups'

interface WordPickerProps {
  trace: Trace
  /** The word being swapped, or null when adding to the end. */
  replacing: string | null
  onPick(word: string): void
  onClose(): void
}

/** The whole vocabulary, grouped, with a filter box. Only words the model knows can be picked. */
export function WordPicker({ trace, replacing, onPick, onClose }: WordPickerProps) {
  const [filter, setFilter] = useState('')
  const panel = useRef<HTMLDivElement>(null)

  // Under a tall sentence it can open below the window.
  useEffect(() => {
    panel.current?.scrollIntoView({ block: 'nearest', behavior: prefersLessMotion() ? 'instant' : 'smooth' })
  }, [])

  useEffect(() => {
    const onPointer = (e: PointerEvent) => {
      const el = e.target as Element
      // The buttons and chips next to the panel drive it, so they don't count as clicking away.
      if (!panel.current?.contains(el) && !el.closest('.sentence')) onClose()
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  const known = trace.vocab.filter((w) => w !== BOS && w !== UNK)
  const last = rowOf(trace.get('probs').data, trace.vocab.length, trace.tokens.length - 1)
  const likely = topK(last, 5).map((i) => trace.vocab[i])
  const typed = filter.trim().toLowerCase()
  const groups = [...(replacing === null ? [{ label: 'The model’s own top guesses', words: likely }] : []), ...WORD_GROUPS]
    .map((g) => ({ ...g, words: g.words.filter((w) => known.includes(w) && w.startsWith(typed)) }))
    .filter((g) => g.words.length > 0)

  return (
    <div className="picker" ref={panel} role="dialog" aria-label={replacing === null ? 'Add a word' : `Change “${replacing}”`}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const word = known.includes(typed) ? typed : typed && groups[0]?.words[0]
          if (!word) return
          onPick(word)
          setFilter('')
        }}
      >
        <input
          type="text"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder={replacing === null ? 'Find a word to add' : `Change “${replacing}” to…`}
          aria-label="Find a word"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
        />
        <button type="button" className="btn small" onClick={onClose}>
          Done
        </button>
      </form>
      {groups.length === 0 ? (
        <p className="wp-note" role="status">
          This model never learned “{typed}”. It knows only {known.length} words, which is what keeps it small enough to show
          you every number inside.
        </p>
      ) : (
        <>
          {groups.map((g) => (
            <div key={g.label} className="wp-group" role="group" aria-label={g.label}>
              <span className="wp-label">{g.label}</span>
              {g.words.map((w) => (
                <button key={w} type="button" onClick={() => onPick(w)} aria-pressed={w === replacing || undefined}>
                  {w}
                </button>
              ))}
            </div>
          ))}
          <p className="wp-note">These {known.length} words are all it knows. Being this small is what lets you see every number.</p>
        </>
      )}
    </div>
  )
}
