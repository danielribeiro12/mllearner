import { useState } from 'react'
import { fixtureTrace } from '../fixtures/fixtureTrace'
import { AttentionArcs } from './AttentionArcs'

const short = fixtureTrace('the mouse ate the')
const long = fixtureTrace('the big dog chased the small cat . the sleepy bird sat on the')

function Arcs({ trace, off }: { trace: typeof short; off?: string[] }) {
  const [selected, setSelected] = useState(trace.tokens.length - 1)
  return <AttentionArcs trace={trace} scope="block.0.attn" selected={selected} onSelect={setSelected} off={off} />
}

export const Short = () => <Arcs trace={short} />
export const LongSentence = () => <Arcs trace={long} />
export const HeadOff = () => <Arcs trace={short} off={['block.0.attn.head.0']} />
