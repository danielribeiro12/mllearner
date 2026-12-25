import { useState } from 'react'
import { ArcRow } from '../components/ArcRow'
import { formatPct, rowOf, topK, wordLabel } from '../components/display'
import { PartSwitch } from '../components/PartSwitch'
import { BlendDetail, MakersDetail, ScoresDetail } from '../details/attention'
import { useDetail } from '../details/useDetail'
import { useViewStore } from '../store/viewStore'
import { BlockPicker } from './BlockPicker'
import { useExperiment } from './experiment'
import { Page } from './Page'

/** Who looks at whom, for one block. The arrows are drawn on the sentence itself. */
export function AttentionPage({ block }: { block: number }) {
  const { trace, weights, selected } = useExperiment()
  const { setSelectedToken, setText, knockouts, toggleKnockout } = useViewStore()
  const scope = `block.${block}.attn`
  const heads = Array.from({ length: weights.config.n_head }, (_, h) => h)
  const { open } = useDetail()
  // The arrow being looked into: which head, and the word it points at.
  const [head, setHead] = useState(0)
  const [read, setRead] = useState<number | null>(null)
  const word = `“${wordLabel(trace.tokens[selected])}”`

  return (
    <Page
      id="attention"
      title="Words look back"
      lead="Each arrow points from a word to one it looks at for clues. The thicker the arrow, the harder it looks."
      sentence={
        <>
          <BlockPicker page="attention" block={block} count={weights.config.n_layer} />
          <ArcRow
            trace={trace}
            scope={scope}
            heads={heads}
            reader={selected}
            onPick={setSelectedToken}
            preview
            onPair={(h, k) => {
              setHead(h)
              setRead(k)
              open('scores')
            }}
            off={knockouts}
            names
          />
        </>
      }
      tryThis={[
        { label: 'Use “the cat ate the”', run: () => setText('the cat ate the') },
        { label: 'Use “the mouse ate the”', run: () => setText('the mouse ate the') },
        { label: 'Switch head 1 on or off', run: () => toggleKnockout(`${scope}.head.0`) },
      ]}
      details={[
        {
          id: 'makers',
          label: 'Queries, keys and values',
          title: 'Three lists for every word',
          lead: 'It works like a library search. Your question is the query, the labels on the books are the keys, and what is inside the books is the values. Each word makes all three by multiplying its numbers with three learned tables.',
          body: <MakersDetail scope={scope} />,
        },
        {
          id: 'scores',
          label: 'How the percentages are made',
          title: 'From matching to percentages',
          lead: 'A word looks hardest where its query matches another word’s key best. Matching is one big matrix multiplication.',
          body: <ScoresDetail scope={scope} head={head} read={read ?? Math.max(0, selected - 1)} onHead={setHead} />,
        },
        {
          id: 'blend',
          label: 'What a word picks up',
          title: 'What a word picks up',
          lead: 'The percentages decide the mix: each word collects a blend of the values it looked at.',
          body: <BlendDetail scope={scope} head={head} onHead={setHead} />,
        },
      ]}
      question="attention-focus"
      terms={[
        { term: 'Attention head', meaning: 'One set of arrows. Each block here has two heads, and they can look for different things.' },
        { term: 'Attention weight', meaning: 'The percentage on an arrow. Each word’s arrows from one head add up to 100%.' },
        { term: 'Query, key and value', meaning: 'What a word is looking for, what each word offers to be found by, and what it hands over when found.' },
      ]}
    >
      <div className="heads">
        {heads.map((h) => {
          const row = rowOf(trace.get(`${scope}.head.${h}.weights`).data, trace.tokens.length, selected)
          const [top] = topK(row, 1)
          const isOff = knockouts.includes(scope) || knockouts.includes(`${scope}.head.${h}`)
          return (
            <section key={h} className={isOff ? 'card head-card off' : 'card head-card'}>
              <div className="card-head">
                <h2>Head {h + 1}</h2>
                <PartSwitch unit={`${scope}.head.${h}`} />
              </div>
              <p>
                {isOff ? (
                  'Switched off, so what it finds is thrown away.'
                ) : (
                  <>
                    {word} looks most at <b>{top === selected ? 'itself' : `“${wordLabel(trace.tokens[top])}”`}</b>, with {formatPct(row[top])} of its attention.
                  </>
                )}
              </p>
            </section>
          )
        })}
      </div>
      <p className="hint">The model looks in two ways at once, called heads: one above the words, one below. Click a word to see its arrows, or a percentage to see how it was worked out.</p>
    </Page>
  )
}
