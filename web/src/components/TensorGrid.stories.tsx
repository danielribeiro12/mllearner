import { TensorGrid } from './TensorGrid'

const tokens = ['<bos>', 'the', 'cat', 'sat']
/** Deterministic wave pattern so the story never changes between runs. */
const wave = (rows: number, cols: number) =>
  Float32Array.from({ length: rows * cols }, (_, i) => Math.sin(i * 0.7) * (1 + (i % cols) / cols))

export const Activations = () => <TensorGrid label="Activations" data={wave(4, 16)} shape={[4, 16]} rowTokens={tokens} />

export const CausalScores = () => {
  const data = wave(4, 4).map((v, i) => (i % 4 > Math.floor(i / 4) ? -Infinity : v))
  return <TensorGrid label="Masked scores" data={data} shape={[4, 4]} rowTokens={tokens} cellSize={28} />
}

export const Vector = () => <TensorGrid label="Bias" data={wave(1, 16)} shape={[16]} />

export const Highlighted = () => (
  <TensorGrid label="Row 2 highlighted" data={wave(4, 8)} shape={[4, 8]} rowTokens={tokens} highlight={new Set([16, 17, 18, 19, 20, 21, 22, 23])} />
)
