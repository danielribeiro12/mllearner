import { useIsNarrow } from '../../components/useIsNarrow'
import type { VizProps } from '../types'
import { ArchitectureDiagram } from './ArchitectureDiagram'
import { VerticalDiagram } from './VerticalDiagram'
import './model.css'

/** The architecture diagram: left to right, or top to bottom on a phone. Click a box to zoom into it. */
export function ModelView({ trace }: VizProps) {
  const narrow = useIsNarrow()
  return (
    <div className="model-view">
      {narrow ? <VerticalDiagram trace={trace} /> : <ArchitectureDiagram trace={trace} />}
    </div>
  )
}
