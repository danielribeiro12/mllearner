import { useZoomTo } from '../zoom/useZoomTo'
import { blockPath } from './routes'

/** Block 1 or 2, for the two pages that exist once per block. */
export function BlockPicker({ page, block, count }: { page: 'attention' | 'neurons'; block: number; count: number }) {
  const zoomTo = useZoomTo()
  return (
    <div className="segments" role="group" aria-label="Block">
      {Array.from({ length: count }, (_, b) => (
        <button key={b} type="button" aria-pressed={b === block} onClick={() => zoomTo(blockPath(page, b))}>
          Block {b + 1}
        </button>
      ))}
    </div>
  )
}
