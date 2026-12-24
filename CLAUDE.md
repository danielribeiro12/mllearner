# LLM Zoom

A website that shows beginners how a language model works, using a tiny GPT that really runs in the browser. Seven short
pages, one idea each. Design notes and decisions are in [docs/PLAN.md](docs/PLAN.md).

## Principles (non-negotiable)

1. **Easy to understand comes first.** One idea per page, plain words. Matrices, calculations and other mechanics never show on
   a page itself: they go in a zoomed-in view (`details` in `Page`, components in `web/src/details/`), opened by a click.
   Explain those in plain words too. Technical terms go in a page's "The proper names" list.
2. **Every page has the same shape.** Use `Page` and `Panel` (`web/src/pages/Page.tsx`): title and idea, your sentence, one
   interactive panel, "Try this", "Zoom in", a quick question, the proper names, previous and next.
3. **Every page has something to do**, and it reacts at once to the sentence and the switches.
4. **Every number on screen is real.** It comes from the trace of a forward pass or the trained weights. New calculations go in
   the engine (`web/src/engine`) with a test, not in a component. Layout and rounding are fine in components.
5. **One set of building blocks.** One button (`.btn`), one bar chart (`GuessBars`), one switch, one stepper, one accent color for
   "look here". Styles live in `web/src/app/app.css`.
6. Each word in a sentence keeps one hue (by position) everywhere. Use `TokenChip` or `tokenColor()`. Show tokens through
   `wordLabel()`, so `<bos>` reads "start".
7. Animations can be stepped and paused (`Stepper`) and respect `prefers-reduced-motion`.
8. Wording that states a fact about the model needs a test (see `puzzle.test.ts`), so retraining can't make it false.

## Stack

- `training/`: Python 3.13 + PyTorch via uv (deps pinned in `pyproject.toml` / `uv.lock`).
- `web/`: Vite + React + TypeScript (strict), Zustand, React Router. SVG and CSS through React; GSAP only for the camera
  that flies between pages.
- Testing: Vitest (unit + golden), Ladle for components in isolation.
- Static hosting, no backend.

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
- A new page goes in `web/src/pages/routes.ts` and `Shell.tsx`. If a page's URL changes, add the old one to `movedTo()`.
- Keep files small and focused. Don't abstract before there are two uses.
- Ambiguous requirement: pick the simplest option, record it under "Decisions" in PLAN.md, and continue.
- Small commits, one logical change each.
