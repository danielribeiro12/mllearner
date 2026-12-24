import { useState } from 'react'
import { AttentionArcs } from '../components/AttentionArcs'
import { PartSwitch } from '../components/PartSwitch'
import { BlendDetail, MakersDetail, ScoresDetail } from '../details/attention'
import { useDetail } from '../details/useDetail'
import { useViewStore } from '../store/viewStore'
import { BlockPicker } from './BlockPicker'
import { useExperiment } from './experiment'
import { Page, Panel } from './Page'

/** Who looks at whom, for one block. */
export function AttentionPage({ block }: { block: number }) {
  const { trace, weights, selected } = useExperiment()
  const { setSelectedToken, setText, knockouts, toggleKnockout } = useViewStore()
  const scope = `block.${block}.attn`
  const { open } = useDetail()
  // The arrow being looked into: which head, and the word it points at.
  const [head, setHead] = useState(0)
  const [read, setRead] = useState<number | null>(null)
  return (
    <Page
      id="attention"
      title="Attention: words look back"
      lead="A word means little on its own. Attention lets each word look back at the words before it and pick up what it needs. That is how the last “the” finds out that something was eaten."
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
      <Panel
        title="Who looks at whom"
        hint="Each arrow points from a word to one it looks at. Thicker means it looks harder. The model looks in two ways at once, called heads: one is drawn above the words, one below. Click a word to see its arrows, or a percentage to see how it was worked out."
        aside={<BlockPicker page="attention" block={block} count={weights.config.n_layer} />}
      >
        <AttentionArcs trace={trace} scope={scope} selected={selected} onSelect={setSelectedToken} onPair={(h, k) => (setHead(h), setRead(k), open('scores'))} off={knockouts} />
        <div className="switch-row">
          {Array.from({ length: weights.config.n_head }, (_, h) => (
            <PartSwitch key={h} unit={`${scope}.head.${h}`} label={`Head ${h + 1}`} />
          ))}
        </div>
      </Panel>
    </Page>
  )
}
