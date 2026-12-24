# LLM Zoom

An interactive web app that teaches how a GPT-style LLM works by zooming from the generate loop down to single
multiply-adds, using real data from a tiny trained model. The plan, module graph, trace scope table and milestones are
in [docs/PLAN.md](docs/PLAN.md). Read it before adding a module or a traced op.

## Principles (non-negotiable)

1. **One real model, one sentence, all levels.** Every number on screen comes from a real forward pass of the tiny
   model. Zooming into a box shows that box's exact tensors.
2. **Never let a viz module compute values. Read the trace.** The engine (`web/src/engine`) runs the forward pass and
   records every op; modules only replay it. If a view needs a number that isn't in the trace (a norm, a sampled
   token, a LayerNorm mean), add a traced event to the engine and its golden test. Don't compute it in the component.
   Layout and display transforms (color scale range, positions) are fine.
3. Tensors are grids of cells on a diverging scale (blue negative, white zero, red positive) with a shape badge such
   as `[3 × 16]`. Use `TensorGrid`.
4. Each token keeps one hue (by position) at every level. Use `TokenChip` or `tokenColor()`.
5. Motion means something: slide = data moves, flash = computed, fade = masked. Every animation can be stepped,
   paused, reversed and scrubbed, and respects `prefers-reduced-motion`.
6. Hovering a cell shows its value and, from M2, its provenance.
7. Modularity: each visualization is a self-contained `VizModule`. A variant (RoPE, RMSNorm, SwiGLU, KV cache, MoE)
   is a new module, not an edit to existing ones.

## Stack

- `training/`: Python 3.13 + PyTorch via uv (deps pinned in `pyproject.toml` / `uv.lock`).
- `web/`: Vite + React + TypeScript (strict), Zustand, React Router (zoom path = URL).
- Rendering: SVG through React. D3 only for math helpers (d3-scale, d3-scale-chromatic, d3-shape); React owns the
  DOM. No Three.js. PixiJS only if profiling demands it.
- Animation: GSAP timelines with one label per step (the label marks the state after the step), plus Flip for zoom
  morphs.
- Content: MDX lessons with KaTeX (`$...$` works in MDX).
- Testing: Vitest (unit + golden), Ladle for developing components in isolation, Playwright later.
- Static hosting, no backend. Progress goes in localStorage.

## Commands

Training (from `training/`):

```sh
uv run python generate_corpus.py   # data/corpus.txt + data/vocab.json
uv run python train.py             # out/model.pt; prints loss and samples (~20 s on CPU)
uv run python export_weights.py    # web/public/model/weights.json
uv run python export_traces.py     # web/public/model/golden/*.json
```

Web (from `web/`):

```sh
npm run dev        # dev server; the demo is at /
npm test           # Vitest in watch mode; `npx vitest run` runs once
npm run ladle      # component workbench
npm run build      # tsc -b + production build
npm run lint       # oxlint; keep it free of warnings
```

## Conventions

- **Run the golden tests (`npx vitest run` in `web/`) before claiming anything in the engine works.** They compare
  every traced tensor with PyTorch within 1e-4.
- Changing the model, its forward pass or the tokenizer means changing `training/model.py` (or `common.py`) **and**
  `web/src/engine/forward.ts` (or `tokenizer.ts`) together, then re-exporting weights and goldens.
- Scope names follow the table in docs/PLAN.md §3. New traced values get a row there.
- A module's `timeline` selects targets only inside the `root` it is given, through `gsap.utils.selector(root)`.
- Register new modules in `web/src/modules/index.ts`. A module's `children` must name registered modules (a test
  checks this).
- Keep files small and focused. Don't abstract beyond the interfaces in PLAN.md.
- Ambiguous requirement: pick the simplest option, record it under "Decisions" in PLAN.md, and continue.
- Small commits, one logical change each.
