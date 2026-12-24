import type { CSSProperties } from 'react'

interface NeuronDotsProps {
  /** One output per neuron. */
  values: Float32Array
  picked?: number
  onPick?(neuron: number): void
}

/** Neurons as dots: the darker, the harder it fires. Clickable when `onPick` is given. */
export function NeuronDots({ values, picked, onPick }: NeuronDotsProps) {
  const max = Math.max(...values, 1e-6)
  const shade = (v: number) => ({ '--fire': Math.max(0, v) / max }) as CSSProperties
  return (
    <div className={onPick ? 'neuron-dots' : 'neuron-dots mini'} role={onPick ? 'group' : 'img'} aria-label={onPick ? 'Neurons' : `${values.length} neurons`}>
      {Array.from(values, (v, n) =>
        onPick ? (
          <button key={n} type="button" style={shade(v)} aria-pressed={n === picked} aria-label={`Neuron ${n + 1}, ${v > 0.05 ? `firing at ${v.toFixed(2)}` : 'quiet'}`} title={`Neuron ${n + 1}: ${v > 0.05 ? v.toFixed(2) : 'quiet'}`} onClick={() => onPick(n)} />
        ) : (
          <span key={n} style={shade(v)} />
        ),
      )}
    </div>
  )
}
