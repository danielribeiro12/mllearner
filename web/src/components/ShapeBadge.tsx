import './components.css'

/** A tensor's shape, written like [3 × 16]. */
export function ShapeBadge({ shape }: { shape: readonly number[] }) {
  return (
    <span className="shape-badge" aria-label={`shape ${shape.join(' by ')}`}>
      [{shape.join(' × ')}]
    </span>
  )
}
