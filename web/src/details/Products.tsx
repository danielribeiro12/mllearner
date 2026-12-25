import type { CSSProperties } from 'react'
import { divergingColor, maxAbsFinite } from '../components/colors'
import { formatNum } from '../components/display'
import type { DotProduct } from '../engine'

interface ProductsProps {
  dot: DotProduct
  /** What the two lists of numbers are, in words. */
  a: string
  b: string
  /** A learned number added at the end, if this calculation has one. */
  bias?: { value: number; result: number }
}

/** Multiply in pairs, then add up: the one calculation behind every matrix multiplication. */
export function Products({ dot, a, b, bias }: ProductsProps) {
  const ca = divergingColor(maxAbsFinite(dot.terms.map((t) => t.a)))
  const cb = divergingColor(maxAbsFinite(dot.terms.map((t) => t.b)))
  const cp = divergingColor(maxAbsFinite(dot.terms.map((t) => t.product)))
  // Strong cells need light text.
  const cell = (v: number, color: (v: number) => string, max: number) => (
    <span className={Math.abs(v) > 0.6 * max ? 'pr-num strong' : 'pr-num'} style={{ background: color(v) }}>
      {formatNum(v)}
    </span>
  )
  const max = (key: 'a' | 'b' | 'product') => maxAbsFinite(dot.terms.map((t) => t[key]))
  return (
    <div className="products">
      <p>
        Multiply {a} by {b}, pair by pair, then add up the results:
      </p>
      <ol>
        {dot.terms.map((t) => (
          <li key={t.k} style={{ '--i': t.k } as CSSProperties}>
            {cell(t.a, ca, max('a'))}
            <span aria-label="times">×</span>
            {cell(t.b, cb, max('b'))}
            <span aria-label="equals">=</span>
            {cell(t.product, cp, max('product'))}
          </li>
        ))}
      </ol>
      <p>
        Added up: <b>{formatNum(dot.sum)}</b>.
        {bias && (
          <>
            {' '}
            Plus a learned adjustment of {formatNum(bias.value)}: <b>{formatNum(bias.result)}</b>.
          </>
        )}
      </p>
    </div>
  )
}
