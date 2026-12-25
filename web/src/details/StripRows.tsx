import { maxAbsFinite } from '../components/colors'
import { NumberStrip } from '../components/NumberStrip'

interface StripRow {
  /** "+" or "=" in front of the row. */
  op?: string
  name: string
  values: Float32Array
}

/** Rows of numbers that add up, on one color scale so they can be compared. */
export function StripRows({ rows }: { rows: readonly StripRow[] }) {
  const maxAbs = Math.max(...rows.map((r) => maxAbsFinite(r.values)))
  return (
    <div className="strip-sum unroll">
      {rows.map((r) => (
        <div key={r.name} className="strip-sum-row">
          <span className="mm-op">{r.op}</span>
          <span>{r.name}</span>
          <NumberStrip values={r.values} maxAbs={maxAbs} label={r.name} />
        </div>
      ))}
    </div>
  )
}
