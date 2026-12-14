import { ShapeBadge } from './ShapeBadge'
import { TokenChip } from './TokenChip'

const words = '<bos> the big dog chased the small cat . <bos> a bird sat on the mat .'.split(' ')

export const SixteenPositions = () => (
  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
    {words.map((w, i) => (
      <TokenChip key={i} token={w} position={i} />
    ))}
  </div>
)

export const Shapes = () => (
  <div style={{ display: 'flex', gap: 8 }}>
    <ShapeBadge shape={[16]} />
    <ShapeBadge shape={[6, 16]} />
    <ShapeBadge shape={[6, 6]} />
  </div>
)
