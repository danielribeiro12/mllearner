import { gsap } from 'gsap'
import { useLayoutEffect, useRef } from 'react'
import { divergingColor, maxAbsFinite } from '../../components/colors'
import { usePrefersReducedMotion } from '../../components/usePrefersReducedMotion'
import type { DotProduct } from '../../engine'

const fmt = (v: number) => v.toFixed(3).replace('-', '−')

interface DotProductPanelProps {
  dot: DotProduct
  rowName: string
  colName: string
  /** The traced output value (the panel's sum must match it). */
  output: number
  bias?: { value: number; result: number }
}

/**
 * One output cell of a matmul as its dot product: each pair multiplies (the
 * products light up one by one), then the sum drops into the output cell.
 */
export function DotProductPanel({ dot, rowName, colName, output, bias }: DotProductPanelProps) {
  const root = useRef<HTMLDivElement>(null)
  const reduced = usePrefersReducedMotion()
  const maxProduct = maxAbsFinite(dot.terms.map((t) => t.product))
  const aColor = divergingColor(maxAbsFinite(dot.terms.map((t) => t.a)))
  const bColor = divergingColor(maxAbsFinite(dot.terms.map((t) => t.b)))
  const pColor = divergingColor(maxProduct)

  useLayoutEffect(() => {
    if (reduced || !root.current) return
    const ctx = gsap.context(() => {
      const tl = gsap.timeline()
      tl.fromTo('.dp-term', { opacity: 0, x: -16 }, { opacity: 1, x: 0, duration: 0.25, stagger: 0.06 })
      tl.fromTo('.dp-bar', { scaleX: 0 }, { scaleX: 1, duration: 0.3, stagger: 0.06, transformOrigin: 'left center' }, 0.1)
      tl.fromTo('.dp-sum', { opacity: 0, y: -14 }, { opacity: 1, y: 0, duration: 0.35, ease: 'back.out(2)' })
    }, root)
    return () => ctx.revert()
  }, [dot, reduced])

  return (
    <div className="dot-panel" ref={root}>
      <h3>
        Output cell = row “{rowName}” · column “{colName}”
      </h3>
      <ol className="dp-terms">
        {dot.terms.map((t) => (
          <li key={t.k} className="dp-term">
            <span className="dp-k">k={t.k}</span>
            <span className="dp-swatch" style={{ background: aColor(t.a) }} />
            <span className="dp-num">{fmt(t.a)}</span>
            <span className="dp-op">×</span>
            <span className="dp-swatch" style={{ background: bColor(t.b) }} />
            <span className="dp-num">{fmt(t.b)}</span>
            <span className="dp-op">=</span>
            <span className="dp-num">{fmt(t.product)}</span>
            <span className="dp-track">
              <span
                className="dp-bar"
                style={{
                  width: `${(Math.abs(t.product) / (maxProduct || 1)) * 50}%`,
                  [t.product < 0 ? 'right' : 'left']: '50%',
                  background: pColor(t.product),
                }}
              />
            </span>
          </li>
        ))}
      </ol>
      <div className="dp-sum">
        Sum of {dot.terms.length} products = <strong>{fmt(dot.sum)}</strong>
        <span className="muted"> (traced output: {fmt(output)})</span>
        {bias && (
          <div>
            then + bias {fmt(bias.value)} = <strong>{fmt(bias.result)}</strong>
          </div>
        )}
      </div>
    </div>
  )
}
