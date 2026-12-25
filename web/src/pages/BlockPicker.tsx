import { useNavigate } from 'react-router'
import { blockPath } from './routes'

/** Block 1 or 2, for the two pages that exist once per block. */
export function BlockPicker({ page, block, count }: { page: 'attention' | 'neurons'; block: number; count: number }) {
  const navigate = useNavigate()
  return (
    <div className="segments" role="group" aria-label="Block">
      {Array.from({ length: count }, (_, b) => (
        // The same page with other numbers: they change in place, without a trip to another screen.
        <button key={b} type="button" aria-pressed={b === block} onClick={() => void navigate({ pathname: blockPath(page, b), search: window.location.search })}>
          Block {b + 1}
        </button>
      ))}
    </div>
  )
}
