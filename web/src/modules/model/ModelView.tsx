import type { VizProps } from '../types'
import { ArchitectureDiagram } from './ArchitectureDiagram'
import './model.css'

/** The architecture diagram. Click a box to zoom into it. */
export function ModelView({ trace }: VizProps) {
  return (
    <div className="model-view">
      <ArchitectureDiagram trace={trace} />
    </div>
  )
}
