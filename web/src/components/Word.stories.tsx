import { Word } from './Word'

const WORDS = ['<bos>', 'the', 'mouse', 'ate', 'the', 'cheese']

export const States = () => (
  <div className="words">
    {WORDS.map((w, i) => (
      <Word key={i} token={w} position={i} state={([undefined, 'lit', 'picked', 'dim'] as const)[i]} />
    ))}
  </div>
)
