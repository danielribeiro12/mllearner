import type { ReactNode } from 'react'
import './views.css'

/** A row of terms laid out like an equation: grid × grid = grid. */
export function Eq({ children, step }: { children: ReactNode; step?: string }) {
  return (
    <div className="eq" data-step={step}>
      {children}
    </div>
  )
}

/** An operator between terms; `note` adds a small caption under it. */
export function Sym({ children, note }: { children: ReactNode; note?: string }) {
  return (
    <span className="sym">
      <span className="sym-glyph">{children}</span>
      {note && <span className="sym-note">{note}</span>}
    </span>
  )
}

/** A numbered section of a view with a heading and explanation. */
export function Section({ n, title, children, step, intro }: { n?: number; title: string; intro?: ReactNode; children: ReactNode; step?: string }) {
  return (
    <section className="view-section" data-step={step}>
      <h2>
        {n !== undefined && <span className="section-n">{n}</span>}
        {title}
      </h2>
      {intro && <p className="section-intro">{intro}</p>}
      {children}
    </section>
  )
}
