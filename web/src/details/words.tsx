import { NumberGrid } from '../components/NumberGrid'
import { rowOf, wordLabel } from '../components/display'
import { useExperiment } from '../pages/experiment'
import { StripRows } from './StripRows'
import { WordChoice } from './WordChoice'

/** Positional embedding: a second list of numbers for where the word is. */
export function OrderDetail() {
  const { trace, selected } = useExperiment()
  const [tok, pos, out] = ['embed.tok', 'embed.pos', 'embed.out'].map((id) => trace.get(id))
  const width = tok.shape[1]
  const word = wordLabel(trace.tokens[selected])
  const twin = trace.ids.findIndex((id, i) => id === trace.ids[selected] && i !== selected)
  const place = (i: number) => (i === 0 ? 'the first place' : `place ${i + 1}`)
  return (
    <>
      <WordChoice />
      <StripRows
        rows={[
          { name: `the word “${word}”`, values: rowOf(tok.data, width, selected) },
          { op: '+', name: `being in ${place(selected)}`, values: rowOf(pos.data, width, selected) },
          { op: '=', name: 'what the model reads', values: rowOf(out.data, width, selected) },
        ]}
      />
      <p className="panel-note">
        {twin >= 0
          ? `“${word}” is also in ${place(twin)}. Pick it: the first row stays the same, but the other two change.`
          : 'Put the same word in your sentence twice and compare the two: the first row stays the same, but the other two change.'}
      </p>
    </>
  )
}

/** The whole embedding table, with the sentence's words picked out. */
export function TableDetail({ picked, onPick }: { picked: number; onPick(id: number): void }) {
  const { trace, weights } = useExperiment()
  const table = weights.params.get('embed.tok.weight')!
  return (
    <>
      <NumberGrid
        label={`“${wordLabel(trace.vocab[picked])}” is row ${picked + 1}`}
        data={table.data}
        rows={table.shape[0]}
        cols={table.shape[1]}
        rowNames={trace.vocab}
        cell={16}
        litRow={picked}
        onPick={(row) => onPick(row)}
      />
      <p className="panel-note">
        Click a row to look that word up. Neighbouring rows often match: the table lists words of the same kind together, and the
        model learned similar numbers for many of them.
      </p>
    </>
  )
}
