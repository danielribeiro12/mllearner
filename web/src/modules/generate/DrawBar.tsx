import { gsap } from 'gsap'
import { useLayoutEffect, useRef } from 'react'
import type { Sample } from '../../engine'

/**
 * Probabilities laid end to end from 0 to 1. A random number u lands somewhere
 * on the bar; the word under it is the one picked.
 */
export function DrawBar({ sample, vocab, drawing, reduced }: { sample: Sample; vocab: readonly string[]; drawing: boolean; reduced: boolean }) {
  const marker = useRef<HTMLDivElement>(null)
  const kept = sample.ranked.filter((r) => r.kept)

  useLayoutEffect(() => {
    if (!drawing || !marker.current) return
    const to = { left: `${sample.u * 100}%`, autoAlpha: 1 }
    if (reduced) gsap.set(marker.current, to)
    else gsap.fromTo(marker.current, { left: '0%', autoAlpha: 0 }, { ...to, duration: 0.8, ease: 'power2.out' })
  }, [drawing, sample, reduced])

  return (
    <div className="draw">
      <div className="draw-bar">
        {kept.map(({ id, prob }, i) => (
          <div
            key={id}
            className={['draw-seg', i % 2 ? 'odd' : '', drawing && id === sample.chosen ? 'chosen' : ''].join(' ')}
            style={{ width: `${prob * 100}%` }}
            title={`${vocab[id]}: ${(prob * 100).toFixed(1)}%`}
          >
            {prob > 0.06 && <span>{vocab[id]}</span>}
          </div>
        ))}
        {drawing && (
          <div ref={marker} className="draw-marker" style={{ visibility: 'hidden' }}>
            <span>u = {sample.u.toFixed(2)}</span>
          </div>
        )}
      </div>
      <div className="draw-scale">
        <span>0</span>
        <span>1</span>
      </div>
    </div>
  )
}
