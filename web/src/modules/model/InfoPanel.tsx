import { KIND_COLORS } from '../../components/colors'
import { TensorGrid } from '../../components/TensorGrid'
import type { Trace } from '../../engine'
import { ZoomBox } from '../zoom/ZoomBox'
import type { Part } from './parts'

/** Details of the part last hovered in the diagram: what it does and its real output. */
export function InfoPanel({ part, trace }: { part: Part | null; trace: Trace }) {
  if (!part) {
    return (
      <aside className="info-panel">
        <h2>Explore the model</h2>
        <p>
          This is a real GPT-style model with 2 transformer blocks, trained on simple sentences. Every small heatmap is the
          actual output of that part for your sentence: <span className="neg">blue</span> is negative,{' '}
          <span className="pos">red</span> is positive.
        </p>
        <ul>
          <li>Hover a box to see its full output matrix here.</li>
          <li>Click a box to zoom in.</li>
          <li>Press ▶ below to watch the data flow up through the model.</li>
        </ul>
      </aside>
    )
  }
  const e = trace.get(part.tensor)
  const cols = e.shape[e.shape.length - 1]
  const c = KIND_COLORS[part.kind]
  const wide = cols > 20
  return (
    <aside className="info-panel" style={{ borderTopColor: c.border }}>
      <h2 style={{ color: c.ink }}>{part.title}</h2>
      <p>{part.blurb}</p>
      <TensorGrid
        label="Output"
        data={e.data}
        shape={e.shape}
        rowTokens={trace.tokens}
        colLabels={wide ? trace.vocab : undefined}
        cellSize={wide ? 5 : 14}
      />
      {wide && <p className="muted">One column per vocabulary word.</p>}
      <ZoomBox kind={part.kind} title={`Open ${part.title}`} to={part.to} />
    </aside>
  )
}
