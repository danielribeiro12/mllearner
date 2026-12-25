# LLM Zoom: plan

> **The site was simplified in December 2026.** "The simple version", "Zooming in" and "The journey" at the end describe it as it
> is now. Sections about
> the engine, trace, training and links (§3, and "Experiment links" and "Attention arrows" below) still apply. The module
> graph, the milestones and the sections on lessons, the overview diagram, data flow and the matrix views describe
> the earlier, more technical version, which is in the git history before this change.

An interactive web app that teaches complete beginners how a GPT-style model works. Learners zoom from the whole
generate loop down to single multiply-adds. Every number on screen comes from one real forward pass of a tiny model
trained for this purpose.

Status: **M0 done**, plus most of the M1 navigation (branch `m0-foundation`). See [M0 results](#m0-results) and
[Architecture explorer](#architecture-explorer-m1-redesign).

## 1. Architecture

```
training/ (Python, offline, run once)
  generate_corpus.py ─► data/corpus.txt, data/vocab.json
  train.py           ─► out/model.pt                       (model.py: traceable TinyGPT)
  export_weights.py  ─► web/public/model/weights.json
  export_traces.py   ─► web/public/model/golden/*.json     (every intermediate, 5 sentences)

web/ (static site, no backend)
  engine/   forward(weights, ids) ─► Trace  (every op recorded, golden-tested against PyTorch)
  modules/  VizModule registry; each module only reads the Trace
  components/  TensorGrid, TokenChip, ShapeBadge, TimelineControls
  store/    Zustand: loaded model, view state (sentence; later zoom path, selection, knockouts)
  app/      pages and routing
```

Data flow at runtime: load `weights.json` → tokenize the sentence → `forward()` produces a `Trace` → the router
resolves the URL to `(module, scope)` → `ModuleHost` renders `module.Component({trace, scope})`, builds
`module.timeline({trace, scope, root})` and attaches the shared `TimelineControls`.

The engine runs in the browser (it takes well under a millisecond at this size). Golden traces exist only to test it.
This makes learner-typed input (M3) and live knockouts (M2) cheap.

### Core interfaces (as built)

```ts
type TensorId = string                     // equals the scope, e.g. "block.0.attn.head.1.scores"
interface TraceEvent {
  id: TensorId; op: string; inputs: TensorId[]; shape: number[]
  data: Float32Array; scope: string        // scope === id
  attrs: Record<string, AttrValue>         // what a viz needs to draw the op: { transposeB: true }, { factor }, { ids }
}
interface Trace { tokens: string[]; ids: number[]; events: Map<TensorId, TraceEvent>
                  get(id): TraceEvent; byScope(scope): TraceEvent[] }   // byScope matches whole segments

interface VizModule {
  id: string; title: string
  children: string[]                       // zoom targets; the graph is a DAG (no `parent`, see Flags)
  scopes: string[]                         // scope patterns read, relative to the instance scope
  Component: React.ComponentType<{ trace: Trace; scope: string }>
  timeline(ctx: { trace; scope; root: HTMLElement }): gsap.core.Timeline
  lesson?: string
}
```

## 2. Folder structure

```
CLAUDE.md                 conventions for anyone (or any agent) working here
docs/PLAN.md              this file
training/
  common.py               paths + word-level tokenizer (mirrors web/src/engine/tokenizer.ts)
  generate_corpus.py      grammar → corpus + vocab
  model.py                TinyGPT, op-by-op, with a recorder hook
  train.py                training loop, logs loss, prints samples
  export_weights.py       → web/public/model/weights.json
  export_traces.py        → web/public/model/golden/
  pyproject.toml, uv.lock pinned deps (Python 3.13, torch 2.15.0, numpy 2.5.5)
web/
  public/model/           weights.json, golden/<nn>-<slug>.json, golden/index.json
  src/engine/             tensor.ts, ops.ts, trace.ts, weights.ts, tokenizer.ts, forward.ts, *.test.ts
  src/components/         shared visual building blocks + stories
  src/modules/            types.ts, registry.ts, ModuleHost.tsx, index.ts (registers all), <module>/
  src/store/              modelStore.ts, viewStore.ts
  src/app/                pages (DemoPage)
  src/lessons/            MDX lessons (from M2)
  .ladle/                 Ladle global provider
```

## 3. Trace scopes

Rules:

- A scope is a dot path. The **output** of a step lives at the step's own name, and its internals live underneath it.
  `block.0.attn.q` is the Q projection's output; `block.0.attn.q.matmul` is its pre-bias product; `block.0.attn.q.weight`
  is its parameter.
- Every linear layer is two events, `S.matmul` (`x @ W`) then `S` (`+ b`), so the Level 4 matmul view shows exactly
  `x @ W`. Weights are stored `[in, out]`.
- A sublayer owns its residual add: `block.b.attn.residual` is the stream after attention.
- Parameters are events with `op: "param"`, named exactly like PyTorch `state_dict` keys.
- Derived numbers that a visualization shows (norms, sampling, LayerNorm statistics) are added as events too, never
  computed in the viz.

`T` = tokens (≤ 16), `V` = 56, `b` ∈ {0, 1}, `h` ∈ {0, 1}.

| Scope | op | inputs | shape |
|---|---|---|---|
| `embed.tok` | embedding | `embed.tok.weight` (attrs.ids) | T×16 |
| `embed.pos` | embedding | `embed.pos.weight` (attrs.ids = positions) | T×16 |
| `embed.out` | add | `embed.tok`, `embed.pos` | T×16 |
| `block.b.attn.norm` | layernorm | stream in, `.weight`, `.bias` | T×16 |
| `block.b.attn.{q,k,v}.matmul` | matmul | `block.b.attn.norm`, `.weight` | T×16 |
| `block.b.attn.{q,k,v}` | add | `.matmul`, `.bias` | T×16 |
| `block.b.attn.head.h.{q,k,v}` | split | `block.b.attn.{q,k,v}` (attrs.head, size) | T×8 |
| `block.b.attn.head.h.scores` | matmul | `head.h.q`, `head.h.k` (attrs.transposeB) | T×T |
| `block.b.attn.head.h.scaled` | scale | `scores` (attrs.factor = 1/√8) | T×T |
| `block.b.attn.head.h.masked` | mask | `scaled` (future = −∞) | T×T |
| `block.b.attn.head.h.weights` | softmax | `masked` | T×T |
| `block.b.attn.head.h.out` | matmul | `weights`, `head.h.v` | T×8 |
| `block.b.attn.concat` | concat | `head.0.out`, `head.1.out` | T×16 |
| `block.b.attn.proj.matmul`, `block.b.attn.proj` | matmul, add | `concat` | T×16 |
| `block.b.attn.residual` | add | stream in, `proj` | T×16 |
| `block.b.mlp.norm` | layernorm | `block.b.attn.residual` | T×16 |
| `block.b.mlp.up.matmul`, `block.b.mlp.up` | matmul, add | `mlp.norm` | T×64 |
| `block.b.mlp.gelu` | gelu (tanh) | `mlp.up` | T×64 |
| `block.b.mlp.down.matmul`, `block.b.mlp.down` | matmul, add | `mlp.gelu` | T×16 |
| `block.b.mlp.residual` | add | `block.b.attn.residual`, `mlp.down` | T×16 |
| `final.norm` | layernorm | `block.1.mlp.residual` | T×16 |
| `unembed.matmul`, `unembed` | matmul, add | `final.norm` | T×V (logits) |
| `probs` | softmax | `unembed` | T×V |
| `embed.stream_size`, `block.b.{attn,mlp}.stream_size` | rownorm | the stream at that point | T×1 |
| `block.b.{attn,mlp}.edit_size` | rownorm | the branch output added to the stream | T×1 |
| `lens.P.norm` | layernorm | the stream at point P, `final.norm.weight`, `.bias` | T×16 |
| `lens.P.logits.matmul`, `lens.P.logits` | matmul, add | `lens.P.norm`, `unembed.weight`, `.bias` | T×V |
| `lens.P.probs` | softmax | `lens.P.logits` | T×V |
| `U.off` (knockouts only) | ablate (zeros) | the unit's tensor | same |

P ∈ `embed`, `block.b.attn`, `block.b.mlp` (the logit lens: what the model would predict if the stream stopped
there). Knockout units U are `block.b.attn.head.h` (replaces `head.h.out` in the concat), `block.b.attn` /
`block.b.mlp` (replaces the branch in the residual add) and `block.b.{attn,mlp}.skip` (replaces the stream in the
residual add); `knockoutUnits()` lists them. Python's `forward(..., knockouts=...)` mirrors it, and two golden
traces run with knockouts.

104 computed events plus 38 parameters per sentence (more with knockouts). The residual stream is
`embed.out → block.0.attn.residual → block.0.mlp.residual → block.1.attn.residual → block.1.mlp.residual`.

Planned additions (each one golden-tested when added): `*.norm.{mean,var,centered,normed}` (M3), `grad.*` (M4).
Sampling is a separate engine function over `probs` (see Decisions).

## 4. Module graph

Every zoom level is a module. The instance scope comes from the URL. A module may be reached from several parents
(all the op modules are), so the graph is a DAG.

| Module | Level | Scope example | Children | Milestone |
|---|---|---|---|---|
| `loop` | 0 | `` (whole trace) | `tokenizer`, `stack`, `sampling` | M1 (sampling, tokenizer M3) |
| `tokenizer` | 0.5 | `` (`trace.tokens`, `ids`) | none | M3 |
| `sampling` | 0.5 | `probs` | `op.softmax` | M3 |
| `stack` | 1 | `` | `embed`, `block`, `op.layernorm` (final.norm), `unembed` | M1 |
| `embed` | 1.5 | `embed` | `op.embedding`, `op.add` | **M0** (built) |
| `unembed` | 1.5 | `unembed` | `op.matmul`, `op.softmax` | M2 |
| `block` | 2 | `block.1` | `attention`, `mlp`, `op.layernorm`, `op.add` | M1 (basic), M2 (complete) |
| `attention` | 3 | `block.1.attn` | `attention.head`, `op.matmul`, `op.add` | M1 |
| `attention.head` | 3.5 | `block.1.attn.head.0` | `op.matmul`, `op.softmax` | M1 |
| `mlp` | 3 | `block.1.mlp` | `op.matmul`, `op.gelu`, `op.add` | M3 |
| `op.matmul` | 4 | `block.1.attn.q.matmul` | `op.dot` | M1 |
| `op.dot` | 4.5 | a matmul scope + cell | none | M3 |
| `op.softmax` | 4 | `block.1.attn.head.0.weights` | none | M3 |
| `op.layernorm` | 4 | `block.0.attn.norm` | none | M3 |
| `op.gelu` | 4 | `block.0.mlp.gelu` | none | M3 |
| `op.add` | 4 | `block.0.attn.residual` | none | M3 |
| `op.embedding` | 4 | `embed.tok` | none | M3 |
| `kvcache` | variant | per generation step | `attention` | M5 |
| `heads.compare` | variant | `block.b.attn` | `attention.head` | M5 |
| `rope`, `op.rmsnorm`, `mlp.swiglu`, `moe` | variant | per variant model | ops | M5 |

`block` draws the residual highway and two copies of a shared `SublayerBranch` component (copy → norm → f → add),
one at scope `block.b.attn` and one at `block.b.mlp`. The branch is a component, not a zoom level.

**URLs (M1).** URL segments mirror the zoom path, for example `/loop/stack/block/1/attention/head/0/scores`. Each
module declares a route pattern (`block/:b`, `head/:h`) and how its params extend the scope. Op leaves name the event
they explain, relative to the parent scope (`…/attention/q/matmul` → `block.1.attn.q.matmul`). One resolver maps a path
to a list of `(module, scope)` and back; breadcrumbs come from that list. It needs round-trip tests.

**Timelines.** Each module returns a paused timeline. Every label marks the state **after** a step (`start` at 0).
`ModuleHost` shows the finished picture; the animation plays only when the learner presses play, steps or scrubs. See "Live data flow" below. Motion vocabulary: slide = data moves, flash = computed, fade = masked.
Under `prefers-reduced-motion`, `TimelineControls` seeks instead of tweening.

## 5. Milestones

### M0: Foundation ✅

| Task | Acceptance criteria | Status |
|---|---|---|
| Repo scaffold | `npm run dev/build/test/ladle` work; `uv run` works in `training/` | ✅ |
| Corpus + tokenizer | Deterministic corpus; vocab 50–80; Python and TS tokenizers agree (golden ids) | ✅ 56 tokens |
| Model + training | Spec dims; generates grammatical sentences; final loss logged | ✅ val 1.412 |
| Weight export | `weights.json` loads in the engine; linear weights `[in, out]` | ✅ 178 KiB |
| Golden export | Every intermediate for 5 fixed sentences; −∞ encoded as null | ✅ 75 events each |
| TS engine | Ops, tracer, forward with §3 scopes; tracer rejects duplicate ids and unknown inputs | ✅ |
| Golden tests | Every event matches PyTorch in op, inputs, shape and values within 1e-4 | ✅ worst 3.8e-6 |
| Components | TensorGrid (diverging, badge, hover value), TokenChip, ShapeBadge, TimelineControls | ✅ |
| Registry + host | Modules register by id; `ModuleHost` works for any module | ✅ |
| Demo page | `/` renders the embedding output for a test sentence | ✅ |

### M1: Vertical slice (inference, one sentence)

| Task | Acceptance criteria |
|---|---|
| Route resolver | Path ↔ `[(module, scope)]`, round-trip unit tests for every M1 path; unknown paths show a 404 with a link up |
| Breadcrumbs | Built from the resolved path; each crumb is a link; the browser back button walks back up |
| Zoom morph | Clicking a `data-zoom-to` box flies a camera into it (see "Camera zoom"), and the reverse on back; instant under reduced motion |
| `loop` module | Tokens → black box → top-5 next-token bars from `probs` → append; timeline steps through one generation step |
| `stack` module | Embedding, 2 block slabs, final norm, unembed, on a horizontal residual highway colored per token |
| `block` module (basic) | Highway + two `SublayerBranch` instances; attention box zooms in |
| `attention`, `attention.head` | Q/K/V projections, per-head split, scores → scaled → masked (fade) → weights → weighted sum → concat → proj |
| `op.matmul` | Row sweeps column, products light up, sum drops into the output cell; works for any matmul event, including transposeB |
| Fixture trace | `fixtures.ts` builds a Trace from golden sentence 0 for Ladle stories and component tests; one story per module |
| View store | Zoom path, timeline position and selected token in Zustand; the selected token is highlighted at every level |
| Trace-only check | A unit test renders each module and asserts every number shown appears in the trace (or is an index) |

### M2: Level 2 complete

| Task | Acceptance criteria |
|---|---|
| Residual highway | The stream is drawn continuously through both blocks; reads `*.residual` only |
| `SublayerBranch` | One component for attention and MLP (copy → norm → f → add) |
| Knockouts ✅ | Engine option `forward(w, ids, { knockouts })` zeroes a head's output, a whole sublayer or a skip; golden ablation traces from PyTorch for 2 cases pass; a live next-token bar updates on toggle |
| Edit-size meter ✅ | New traced events `block.b.{attn,mlp}.edit_size` (per-token L2 norm of the update), golden-tested, drawn per token |
| Cell provenance | Engine `provenance(event, index)` → input cells per op (index math only), unit-tested per op; hovering highlights the sources across grids |
| Block picker | Switch block 0/1 from the block view; the URL updates |
| Predict checkpoints ✅ | MDX `<Checkpoint>` component; the answer is revealed by stepping the timeline; the result is saved in localStorage |
| `unembed` module | Logits grid → probabilities, top-k bar |

### M3: Breadth

| Task | Acceptance criteria |
|---|---|
| `mlp` internals | Up (64-wide), GELU, down; GELU curve via d3-shape with the actual points marked |
| Op math views | `op.layernorm` (needs new traced mean/var/centered/normed events), `op.softmax`, `op.gelu`, `op.add`, `op.embedding`, `op.dot`; each golden-tested where new events are added |
| Sampling ✅ | Engine `sampleNext()` (was: traced `sample.*` events) (temperature, top-k, seeded draw); temperature/top-k sliders re-run the engine |
| Multi-step generation ✅ | `/generate` generates up to the context limit; one trace per step |
| Tokenizer level | Shows split → lookup → ids; unknown words visibly become `<unk>` |
| Learner input ✅ | Free text, clamped to 16 tokens, with a warning for `<unk>` |

### M4: Training mode

| Task | Acceptance criteria |
|---|---|
| Engine backward | Manual vector-Jacobian product per op (~10 ops); traced `grad.<scope>` events |
| Golden gradients | PyTorch gradients for one fixed batch match within 1e-4 |
| Loss view | Cross-entropy at each position from the trace |
| Backward animation | Reverse flow along the same modules; weight-update step (SGD, then Adam) |

### M5: Variants

| Task | Acceptance criteria |
|---|---|
| Variant training | `train.py --variant {postln,rope,rmsnorm,swiglu,moe}` exports to `model/variants/<name>/` with its own goldens |
| Engine config switches | `forward` picks ops from the model config; all variant goldens pass |
| KV cache | Same weights; traced cache across generation steps; equals the uncached output (test) |
| Multi-head comparison | Side-by-side heads with shared color scales |
| Modules | `rope`, `op.rmsnorm`, `mlp.swiglu`, `moe` (router + experts), Post-LN block layout |

### M6: Polish

| Task | Acceptance criteria |
|---|---|
| Lesson flow | see → poke → predict → unlock per level |
| Progress | Saved in localStorage; resume where the learner left off |
| Accessibility | Keyboard-navigable grids, screen reader summaries, color checks (RdBu is color-blind safe; token hues need checking) |
| Performance | Profile the largest views; PixiJS only if SVG is measurably too slow |
| Playwright | Screenshot tests of key timeline frames |
| Deploy | Static host with SPA fallback (Cloudflare Pages or Netlify). Config and README are ready; see "Launch version" |

## 6. Flags: where I'd change the brief

1. **`VizModule.parent` dropped.** Ops are reached from many parents (matmul from Q/K/V, scores, MLP, unembed), so a
   single parent is wrong. `children` defines the DAG, and breadcrumbs come from the URL path.
2. **`timeline(trace, scope)` needs a DOM root.** GSAP has to target the elements the Component rendered. It now
   takes `{ trace, scope, root }`, and `ModuleHost` runs it inside a `gsap.context` scoped to that root.
3. **Compute knockouts live instead of precomputing traces.** The browser engine is instant, and learner-typed input
   (M3) would need live computation anyway. Keep a couple of PyTorch ablation goldens to test it.
4. **Post-LN, RoPE, RMSNorm, SwiGLU and MoE need their own trained weights.** Toggling Post-LN on Pre-LN weights
   produces garbage, not a lesson. M5 needs per-variant training and goldens (budgeted above).
5. **Numbers derived for display are model values too.** The edit-size meter, sampling with temperature and
   LayerNorm statistics would otherwise be computed inside a viz, which violates principle 2. They become traced,
   golden-tested events.
6. **Cell-level provenance needs more than `inputs`.** Event inputs say which tensors, not which cells. The engine
   should own a per-op `provenance(index)` (index math, no values), tested per op.
7. **M4 is the biggest risk.** A browser backward pass means writing and golden-testing VJPs for every op. It is
   feasible at this size, but plan it as its own milestone after M3 (as the brief already does) and don't promise
   variants' backward passes.
8. **Token hue is per position, not per word.** "the" at positions 1 and 5 gets two hues, because they are different
   rows of the residual stream. Lesson text must say that colors follow positions.
9. **Hosting:** BrowserRouter URLs need an SPA fallback. GitHub Pages doesn't have one, so prefer Cloudflare Pages or
   Netlify (or a 404.html redirect).

## 7. Decisions

Simplest options taken where the brief was open:

- The repo root is the `llm-zoom/` project.
- Separate Q, K, V projections rather than one fused `c_attn`, to match Level 3.
- Biases on every linear layer, including the unembedding. LayerNorm ε = 1e-5.
- GELU uses the tanh approximation (as in GPT-2), so TS and PyTorch compute the same formula.
- Linear weights are exported as `[in, out]` and every linear layer is traced as matmul + bias add.
- Trace event `id` equals its `scope`. `byScope` matches whole dot segments (`block.1` ≠ `block.10`).
- Golden JSON encodes −∞ as `null` and omits parameters (they are in `weights.json`).
- The model's recorder hook lives in `training/model.py`, so goldens come from the trained code path and not a
  re-implementation.
- Corpus: 40k sentences from a grammar with two shapes and soft constraints. There is no "an", so no word that can
  follow "a" starts with a vowel sound. Vocab: `<bos>`, `<unk>`, `.`, 53 words.
- Each training window starts at a `<bos>`, so position 0 always holds `<bos>`, as in the app.
- Python 3.13 (via uv) rather than the system's 3.15, which PyTorch may not ship wheels for yet.
- Ladle rather than Storybook (lighter, Vite-native). Stories don't import Ladle's types, which don't pass strict tsc.
- Test files have their own `tsconfig.test.json` with Node types, so app code can't use Node APIs by accident.
- Grids default to their own color range. Modules that compare grids pass a shared `maxAbs` (the embed module does).
- The demo runs the engine in the browser on the golden sentences. It does not replay golden data.
- Knockouts run live in the browser (zeros replace the unit, no mean ablation); PyTorch checks two of them.
- The logit lens reuses the trained final LayerNorm and unembedding; it is only recorded when tracing, so training
  doesn't pay for it.

## M0 results

- **Model:** 8,696 parameters. After 6,000 steps (21 s on CPU): train loss 1.410, validation loss 1.412 nats/token.
  A 2× wider model (29.6k params) reaches only 1.409, so ~1.41 is the grammar's own randomness, not a capacity
  limit.
- **Samples:** "a mouse sat under a tree ." · "the dog sat under the red chair ." · "a bird saw the sleepy dog ." ·
  "the lazy cat ran by a new box ." · "a boy ate a fish ."
- **Learned constraints** (next-token probabilities): "the cat chased the" → mouse 0.35, bird 0.24;
  "the mouse ate the" → cheese 0.53; "the big dog chased the small" → fox 0.46, cat 0.35.
- **Tests:** 400 passing (386 golden checks, 11 op/tracer unit tests, 3 registry tests). Worst engine-vs-PyTorch error
  3.8e-6. Deliberately changing a GELU constant makes 6 golden tests fail.

## Architecture explorer (M1 redesign)

After reviewing M0, the user asked for the top level to be a clickable architecture diagram (like a textbook GPT
figure) with real matrices and network diagrams at each zoom level. That replaces the planned `loop`/`stack`
levels for now.

Routes (`web/src/modules/routes.ts`; block numbers are 1-based in URLs, 0-based in scopes):

| URL | Module | Scope | Shows |
|---|---|---|---|
| `/` | `model` | `` | Architecture diagram: tokens → embeddings → blocks (LayerNorm → attention → ⊕, LayerNorm → FFN → ⊕ on the residual lane) → final norm → output → top-4 prediction. Each box has a thumbnail of its real output (attention boxes show the focused token's attention instead); click zooms (no hover panel: hovering only highlights the box). ▶ lights up the forward pass left to right |
| `/embed` | `embed` | `embed` | Vocabulary table with the used rows outlined → token vectors; position table → position vectors; sum |
| `/block/:b` | `block` | `block.{b-1}` | Both sublayers as matrix flows with a measured skip-connection arc; LayerNorm, attention and FFN boxes zoom further |
| `/block/:b/attention` | `attention` | `block.{b-1}.attn` | X × W_Q/K/V = Q/K/V; per head: Q·Kᵀ = scores → scaled → masked → weights, weights × V; the arrow diagram on top (see "Attention arrows"); concat × W_O |
| `/block/:b/mlp` | `mlp` | `block.{b-1}.mlp` | 16 → 64 → 64 → 16 node-and-edge network for one token (edges = weights), GELU scatter of real points, all-token matrices |
| `/block/:b/norm/{attn,mlp}`, `/final-norm` | `layernorm` | `…norm` | Input and output matrices, γ and β, one token's row before and after |
| `/output` | `output` | `` | Final vectors × W_out = logits → softmax → probabilities; top-10 next words for any position |

Navigation: breadcrumbs come from the resolvable prefixes of the URL. `useZoomTo` records the clicked box's rectangle,
and the camera flies into it (see "Camera zoom"). There is no
animation on a fresh page load or with reduced motion. Clicking a token chip in the header focuses that token in
every view that shows a single token.

Level 4 and provenance (done after the redesign):

- **Op views.** Any view path plus `/op/<event>` opens one traced operation (e.g.
  `/block/1/attention/op/head.0.scores`); the event is relative to the parent view's scope. Operator symbols in the
  views (×, +, ⊕, the scale/mask/softmax/GELU arrows) are `OpLink`s that zoom there. Matmuls get `MatmulOp`: A × B
  (Bᵀ drawn when the op uses transposeB) = C, a timeline that fills C one row per step, and a click-a-cell dot-product
  panel whose terms come from the engine's `dotProduct()`; for linear layers it also shows the bias step from the next
  traced event. Other ops get `GenericOp` (inputs → output with formula). Parameter "ops" are rejected.
- **Cell provenance.** `engine/provenance.ts` maps an output cell to its input cells per op (index math only), tested
  by rebuilding sampled cells of every event from their sources. `displayProvenance` also looks through a linear
  layer's bias add to its matmul's sources. Grids given a `traceId` publish hovers to a shared store and outline the
  cells that feed the hovered one in yellow; the tooltip names the sources.
- **Ladle.** `Modules.stories.tsx` renders every module and several op views on a fixture trace
  (`src/fixtures/fixtureTrace.ts`). Ladle bundles its own Vite 6, so `.ladle/config.mjs` points it at a minimal Vite
  config with the automatic JSX runtime; without it every story fails with "React is not defined".

Still open: the "every number shown is in the trace" test, op views for LayerNorm internals (needs traced
mean/variance), and Playwright screenshots.

Decisions made here:

- The trace carries `vocab` so views can label logits without reading the model store.
- Display transforms (transposing Kᵀ for layout, top-k ordering, choosing a color range) live in
  `components/display.ts`. They reorder or scale traced values and never compute new ones.
- The GELU curve is drawn from the real (before, after) pairs in the trace, not from a formula.

## Experiments: input, generation, knockouts, logit lens

Built after M1, pulling forward the parts of M2/M3 that let learners experiment:

| Feature | Where | What it reads |
|---|---|---|
| Build your own sentence | Header word picker (add, change or remove words) and examples menu | `tokenize()` (engine) reports `<unk>` words and words past the 16-token context |
| Generate text | `/generate` (from the prediction box and the header) | `sampleNext()` (engine): temperature, top-k, a seeded draw `u`; the picked word is appended to the sentence, which reruns the model |
| Knockouts | Switches on every branch and skip in the overview, per head in the attention view; header status with Restore all | `forward(w, ids, { knockouts })`; the header compares against a second, untouched run |
| Follow a token | `/token` (header) | `*.stream_size`, `*.edit_size`, `lens.*.probs` for the focused token |

Decisions made here:

- Sampling is a pure engine function over the `unembed` row, not traced events: it has no PyTorch counterpart to
  golden-test, so it is unit-tested instead (temperature 1 with every word kept equals the traced `probs`).
- The sentence lives in the view store; the URL mirrors it (see "Launch version"). Generation appends to it, so every
  view follows the text.
- A knockout replaces the unit's tensor with zeros (`op: "ablate"`), not its mean. Units: each head, each sublayer
  branch, each skip connection.
- The logit lens reuses the trained final LayerNorm and unembedding. On "the mouse ate the" it shows the guess
  jumping from adjectives to "cheese" at block 1's attention; switching off head 1 there drops "cheese" from 53% to
  under 1%.

## Lessons and checkpoints

Views with a `lesson` id get a foldable lesson card above them (rendered by the Shell, so Ladle needs no MDX setup).
Lessons are short MDX files in `web/src/lessons/`; each holds a `<Checkpoint id="…" />`. Checkpoints live in
`lessons/checkpoints.ts` as question, options, answer and explanation functions of the current trace, so they work for
any sentence the learner types (tested on five, including `<unk>` and one-word input). Answering locks the choice and
reveals the real numbers; some offer a "try it" action (switching the head off). Progress is stored in localStorage
under `llm-zoom-progress`.

Lessons: the whole model (knockout question), attention (which token does the last one attend to), follow a token
(when the answer first becomes the top guess), generate (greedy decoding).

Decisions made here:

- The answer is revealed on click rather than by stepping the timeline: simpler, and it works on views without
  meaningful steps.
- Only the first guess per checkpoint is recorded; "Ask me again" lets learners retry without changing the record.

Every view has a lesson (`web/src/lessons/*.mdx`) written for beginners: **The idea** (plain words and an analogy,
such as the library search for queries, keys and values), **Step by step** in the order of the view's numbered
sections, and **Words to know**. `<Live fact="…" />` drops in one sentence about the learner's current sentence
(`lessons/facts.ts`), read from the trace for the block of the view the lesson sits above. Facts only read and
order traced values; `facts.test.ts` runs each one on several sentences and every view's scope.

## Live data flow

Every view can animate data moving through it. Nothing plays by itself: views open on the finished picture and
the flow runs when the learner presses play, steps or scrubs.

- **Packets.** `FlowDots` draws one dot per token, in the token's color, on a wire. A flow timeline moves the train
  from the start of the wire to its end (slide = data moves). Wires are drawn in the direction data travels.
- **Flow timelines.** `shared/flowTimeline.ts` builds a timeline from markup: `data-flow="<step>"` and
  `data-order="<n>"`. Packets travel, other elements brighten from dim, and `.flash-ring` / `data-flash` elements
  flash amber as data arrives (flash = computed). Each group starts when the head of the previous train arrives, so
  data streams. Used by the overview (tokens → embeddings → each sublayer → output) and the block view (stream →
  LayerNorm → f → update → ⊕ with the skip copy → stream out).
- **Equations.** `revealTimeline` now moves data left to right through each `.eq`: terms slide in, operators pulse.
- **Timeline build.** `ModuleHost` builds the timeline just after mount (views that measure layout, like the skip
  arc, must render their packets first) and shows its end state.
- **Knockouts.** Switched-off branches and skips carry no packets, so playing the flow shows where data no longer goes.
- **Generate loop.** Picking a word (a learner action) sends packets probabilities → pick → back to the text, then
  text → model → probabilities. Loading the view or typing doesn't animate it.

Decisions made here:

- Packet position is the only animated property: `stroke-dashoffset` on a path with `pathLength=1`, so one tween
  works for any wire, and an offset outside [−1, 0] puts the dot off the wire (not drawn). Separate opacity tweens
  broke when a finished timeline was replayed. The offset is animated as an SVG attribute because GSAP's CSS route
  rounds px values, start values included. The dot is a 0.001-long dash with round caps, since not every browser
  draws zero-length dashes.
- No autoplay: the finished picture shows until the learner asks for the animation.
- One dot per token rather than one per vector element: it keeps the token hue rule and stays readable at 16 tokens.

## Horizontal overview

The overview diagram runs left to right so the whole model fits on one screen: tokens (a column of chips),
embeddings, the blocks side by side, then the final LayerNorm and output layer, with the prediction above them. In a
block the residual stream is a horizontal lane; attention branches up and the feed-forward network down (LayerNorm
nearest the lane), each returning into its ⊕. Branching both ways keeps the diagram about 2.7:1, so it fills a
laptop window instead of a thin strip; the canvas is capped at the window height. Decision: the overview's lesson sits under the diagram
(`VizModule.lessonAfter`) so the diagram shows first; other views keep their lesson above.

## Visual style

Neutral, quiet chrome so the data stands out: a stone-gray palette (`--ink`, `--line` in `index.css`), white boxes with
hairline borders, one small color key per part kind (`KIND_COLORS`, muted oklch hues at equal lightness), dark
switches, light wires, and a floating pill for the step/play/scrub controls. Color is kept for data: the diverging
value scale and the token hues.

## Camera zoom

Every view is a box inside its parent, and navigating flies a camera between them (`modules/zoom/Camera.tsx`). This
replaces `ZoomStage`'s colored panel.

- **Zooming in** (a click, or a URL inside the current one): the old view stays mounted, frozen in a window below the
  header, and scales up around the clicked box while the new view grows out of it, clipped to the box until the camera
  lands. The camera aims at the middle of the box: its center glides to the center of the window. The zoom rate is
  geometric, so the flight feels steady, and both views are placed from one box rect at every
  frame (`flight.ts`, tested), so the new view stays glued inside the box.
- **Zooming out** (breadcrumbs, back): the reverse. The parent is scrolled so the box the camera lands on sits
  mid-window.
- **Finding the box:** every zoom link carries `data-zoom-to="<path>"`. A click passes its own rect; back, forward
  and breadcrumbs pick the deepest `data-zoom-to` on screen that leads toward the destination.
- **No box between the views** (Follow a token, Generate text): a short cross-fade. Reduced motion: instant.
- Views that measure their layout (the block's skip arc) divide screen rects by the in-flight scale.
- Decision: the camera uses CSS transforms on the two live views, not GSAP Flip, because the two views are different
  DOM trees, so there is no shared element for Flip to morph. Browser scroll restoration is off; the camera owns
  scrolling.

## Launch version

What a first-time visitor needs, built before M4 and M5:

- **Opening challenge** (`/challenge`, `web/src/challenge/`). "the mouse ate the" → cheese (53%). Of the four sublayers,
  only block 1's attention changes the top guess when switched off. `challenge.test.ts` checks every claim the page's
  wording makes, so retraining can't quietly break it. It is a page of its own in the Shell, not a `VizModule`: it has
  no scope or timeline. A first load of the bare `/` goes there until the learner finishes or skips it; links to a view
  or an experiment go straight to it.
- **Experiment links** (`web/src/store/shareUrl.ts`). `?text=…&off=block1.attn,block2.attn.head1`, with 1-based numbers like the
  zoom paths. The URL is read once, on load; then the store is the truth and the URL follows it, so going back a zoom
  level keeps the sentence and switches. Temperature and top-k are not in the link.
- **Word picker** instead of a text box. Free typing mostly produced `<unk>`, because the model knows 54 words. The picker
  offers only those, grouped (`app/wordGroups.ts`, tested against the vocabulary), and says why there are so few. A
  hand-written link can still contain unknown words; they become `<unk>` with a note.
- **Default sentence:** "the mouse ate the", because its prediction is confident and depends visibly on attention.
- **Phones** (up to 760 px). The overview is drawn top to bottom (`VerticalDiagram`, sharing `diagramParts.tsx` with the wide
  one and using the same flow steps), the header scrolls away, and wide grids scroll inside their section.
- **Link preview.** `web/public/preview.png` with Open Graph tags; `SITE_URL` makes the image address absolute.

## Attention arrows

`components/AttentionArcs.tsx` draws attention between tokens: an arrow from the reading token (query) to each token it reads
(key), with thickness and the printed percentage from `head.*.weights`. It replaces the attention view's line list and
redraws with every new trace, so it follows the sentence, the switches and generation.

| Where | What it shows |
|---|---|
| Attention view | Leads the view, above the matrices. Click a token to focus it, hover to preview. The lesson moved below (`lessonAfter`) |
| Overview | `MiniArcs`: the focused token's links, as the thumbnail in each attention box |
| Challenge | After solving: block 1's attention with nothing switched off. A test checks the caption's claim |
| Generate | What the last token reads in block 1, updated after every picked word |

Decisions made here:

- One arc row per head (head 1 above the words, head 2 below), never an average: an average isn't in the trace. A model
  with more than two heads needs another layout.
- Arrows point from reader to read, as "looks at" does. Information moves the other way.
- Arrows take the color of the token they point at, so arrows from one reader can be told apart.
- A switched-off head keeps its arrows, gray and dashed: its weights are still computed, only its output is zeroed.
- The attention checkpoint asks about the last token but one, because the last one's arrows are on screen already.
- The copy says "reads" rather than "related": attention weights aren't a measure of how close two meanings are.

## The simple version

Goal: someone with no background should understand every page. The earlier site showed everything the model does, down
to single multiplications. That was accurate but hard to follow: up to 1,370 words on a page, and a different layout on each.

| Page | The one idea | What you do |
|---|---|---|
| Challenge | The model guesses the next word, and one part matters most | Switch parts off |
| Overview (`/`) | Words go in, two blocks of attention and neurons, a guess comes out | Walk through it, flip switches, open a part |
| Words | Words become numbers; similar words get similar numbers | Look up words, follow the closest matches |
| Attention (`/attention/:block`) | Words look back at earlier words | Click words, switch heads off |
| Neurons (`/neurons/:block`) | Neurons react to patterns | Click a neuron to see what it reacts to |
| Prediction | The guess builds up step by step | Step through it |
| Write | Writing is guessing over and over | Write words, change the risk |

Decisions made here:

- **Removed:** the block, LayerNorm, output and single-operation views, all matrices and formulas, the MDX lessons, the
  timeline bar and top-k. Overview's "What this map leaves out" says that LayerNorm and skip connections exist.
- **Old links still work:** `movedTo()` sends them to the closest page.
- **Plain names on screen:** "neurons" for the feed-forward network, "start" for `<bos>`, "word" for token.
- **Closest words** (`nearestWords`) uses cosine similarity of the token embeddings. A 2D map of the words was tried and
  dropped: two dimensions keep only 44% of the variation, and the groups overlapped.
- **What a neuron reacts to** (`neuronResponses`) runs the learner's sentence once per known word, in place of the selected
  one. A theme such as "Mostly actions" is named only when at least 5 of its top 6 words share a group.
- **Prediction** hides later guesses until their step is reached, so the question can be answered before the reveal.

## Zooming in

The mechanics are one click deeper: positional embedding, matrix multiplications, the MLP diagram and the rest. Nothing of
them shows on a page until someone asks for it.

| Page | Zoomed-in views (`?zoom=`) |
|---|---|
| Overview | `adding` (skip connections), `steady` (LayerNorm) |
| Words | `order` (positional embedding), `table` (the embedding table) |
| Attention | `makers` (Q, K and V), `scores` (Q × K to percentages), `blend` (weights × V) |
| Neurons | `network` (MLP diagram), `neuron` (weighted sum and GELU), `neuron-matrix` |
| Prediction | `word-scores` (output layer), `softmax` |
| Write | `risk` (temperature) |

Decisions made here:

- **One way in.** A page lists its views in `Page`'s `details`, shown as a "Zoom in" row of buttons with a magnifying glass.
  Clicking a percentage on an arrow, or "Look inside neuron N", opens the matching view on that exact number.
- **One window.** `DetailDialog` is a native `<dialog>`, full screen on phones. The open view is in the URL, so the back
  button zooms out and "Copy link" shares it. Changing page closes it.
- **One matrix component.** `MatMul` shows any traced matmul: click a result to outline its row and column and list the
  products (`Products`, from the engine's `dotProduct`). Grids use `NumberGrid`.
- The word picked in a view is the page's own selected word, so zooming out keeps the place.

## The journey

Visitors start on a guided path (`/journey/<step>`, `web/src/journey/`) and see one step at a time. Finishing it unlocks the open
pages. It replaces the challenge page, whose puzzle is now the second-to-last step.

| Chapter | Steps |
|---|---|
| The guess | Finish the sentence |
| Words | Words become numbers → similar words → word order |
| Looking back | A word looks back → the attention graph → two heads |
| The math of attention | Query, key and value → one score → all scores (matrix multiplication) → the mask → percentages → the mix → adding it |
| Neurons | Which ones fire → what makes one fire → inside one |
| The answer | The second block → a score for every word → writing |
| The finish | The puzzle → everything unlocks |

Decisions made here:

- **Simple picture first, calculation after.** Attention is something the visitor does by hand, then a graph, then a sum.
- **Every step asks for one action.** Until it's done the way on says "Skip"; then a sentence says what it showed and "Next" lights
  up. Nobody gets stuck, and doing the step is the inviting choice.
- **Locked means locked.** A later step's address leads back to the furthest open one, and the open pages' tabs stay hidden.
  Shared links to an open page or experiment still work, so teachers can use them. "All steps" has a link that skips the
  journey and opens everything.
- **Fixed sentences.** The story is "the mouse ate the" throughout, plus "the cat ate the" for the two heads, so every claim
  can be tested against the model (`journey.test.ts`).
- **View transitions** (`morph.ts`) move the words between scenes: elements with the same `view-transition-name` glide, everything
  else flies past or comes closer. The router runs without React transitions so a step changes in one go. Browsers without
  view transitions show the next step at once.
- **Addresses:** the overview moved to `/overview`. Older `/?text=…` links still go there. `/` is the introduction (below).

## The introduction and one look

`/` is an introduction page (`web/src/landing/`): the title "Learn how LLMs work", two big buttons, and the model writing live below
them. The open pages, the bar and the zoomed-in views now share the journey's look and motion.

| Button | First visit | Partway through | Everything open |
|---|---|---|---|
| Journey | Start learning | Continue learning (names the step) | Take the journey again |
| Open pages | I know the basics | I know the basics | Explore the model |

Decisions made here:

- **"I know the basics" unlocks everything.** Someone who says so shouldn't meet locked tabs. The journey stays one click away
  in the bar.
- **The introduction shows the real thing.** `LiveSentence` lets the model write (`writeSentence`), so every sentence and arrow is
  real. It pauses on request and stands still with reduced motion.
- **One set of parts.** `Word`, `ArcRow` (arrows on the sentence itself) and `Road` serve the journey and the open pages. They replace
  `TokenChip` and `AttentionArcs`. The attention and write pages draw their arrows on the learner's sentence instead of a copy.
- **The camera is gone, and GSAP with it.** Screens change with view transitions everywhere. A card on the overview grows into the
  page it opens and shrinks back on return (`data-leads-to`).
- **Only words take part when the sentence changes** (`morph` with `wordsOnly`). Browsers don't deliver clicks to anything in a view
  transition, so "Stop" and "Remove last" went unheard for half a second after every word.
- **The guess is always in view**, in the foot of every open page, so an experiment shows its effect wherever you are.
