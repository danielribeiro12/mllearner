import { useState } from 'react'
import type { VizProps } from '../types'
import { ArchitectureDiagram } from './ArchitectureDiagram'
import { InfoPanel } from './InfoPanel'
import type { Part } from './parts'
import './model.css'

/** The architecture diagram with a details panel for the hovered part. */
export function ModelView({ trace }: VizProps) {
  const [part, setPart] = useState<Part | null>(null)
  return (
    <div className="model-view">
      <ArchitectureDiagram trace={trace} onHover={setPart} />
      <InfoPanel part={part} trace={trace} />
    </div>
  )
}
