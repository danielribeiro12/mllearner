import { TokenChip } from './TokenChip'

const words = '<bos> the big dog chased the small cat . <bos> a bird sat on the mat .'.split(' ')

export const SixteenPositions = () => (
  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
    {words.map((w, i) => (
      <TokenChip key={i} token={w} position={i} />
    ))}
  </div>
)
