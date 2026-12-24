import { AttentionArcs } from '../components/AttentionArcs'
import { PartSwitch } from '../components/PartSwitch'
import { useViewStore } from '../store/viewStore'
import { BlockPicker } from './BlockPicker'
import { useExperiment } from './experiment'
import { Page, Panel } from './Page'

/** Who looks at whom, for one block. */
export function AttentionPage({ block }: { block: number }) {
  const { trace, weights, selected } = useExperiment()
  const { setSelectedToken, setText, knockouts, toggleKnockout } = useViewStore()
  const scope = `block.${block}.attn`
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
      question="attention-focus"
      terms={[
        { term: 'Attention head', meaning: 'One set of arrows. Each block here has two heads, and they can look for different things.' },
        { term: 'Attention weight', meaning: 'The percentage on an arrow. Each word’s arrows from one head add up to 100%.' },
        { term: 'Query, key and value', meaning: 'What a word is looking for, what each word offers to be found by, and what it hands over when found.' },
      ]}
    >
      <Panel
        title="Who looks at whom"
        hint="Each arrow points from a word to one it looks at. Thicker means it looks harder. The model looks in two ways at once, called heads: one is drawn above the words, one below. Click a word to see its arrows."
        aside={<BlockPicker page="attention" block={block} count={weights.config.n_layer} />}
      >
        <AttentionArcs trace={trace} scope={scope} selected={selected} onSelect={setSelectedToken} off={knockouts} />
        <div className="switch-row">
          {Array.from({ length: weights.config.n_head }, (_, h) => (
            <PartSwitch key={h} unit={`${scope}.head.${h}`} label={`Head ${h + 1}`} />
          ))}
        </div>
      </Panel>
    </Page>
  )
}
