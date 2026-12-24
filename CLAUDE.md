# LLM Zoom

A website that shows beginners how a language model works, using a tiny GPT that really runs in the browser. Visitors first
take a guided, animated journey, one small step at a time. Finishing it unlocks six pages for exploring the model with
their own sentences. Design notes and decisions are in [docs/PLAN.md](docs/PLAN.md).

## Principles (non-negotiable)

1. **Easy to understand comes first.** Plain words, one idea at a time. If something needs a paragraph of explanation, simplify it
   or leave it out.
2. **In the journey** (`web/src/journey/`), every step is one screen with one idea, one thing to do, and one sentence that says what
   it showed. Steps are listed in `steps.tsx`, in the order they build on each other. A calculation gets steps of its own,
   introduced by the simple picture it explains.
3. **In the open pages** (`web/src/pages/`), every page has the same shape. Use `Page` and `Panel`: title and idea, your sentence,
   one interactive panel, "Try this", "Zoom in", a quick question, the proper names, previous and next. Matrices and
   calculations never show on the page itself: they go in a zoomed-in view (`details`, components in `web/src/details/`).
4. **Every number on screen is real.** It comes from the trace of a forward pass or the trained weights. New calculations go in
   the engine (`web/src/engine`) with a test, not in a component. Layout and rounding are fine in components.
5. **One set of building blocks.** One button (`.btn`), one bar chart (`GuessBars`), one switch, one accent color for "look here".
   Shared styles live in `web/src/app/app.css`, the journey's scenes in `web/src/journey/journey.css`.
6. Each word in a sentence keeps one hue (by position) everywhere. Use `Word` in the journey and `TokenChip` elsewhere. Show
   tokens through `wordLabel()`, so `<bos>` reads "start".
7. **Motion explains.** Words glide between scenes (`morph()`), arrows grow from the reader, numbers travel to where they're used.
   Everything also works with `prefers-reduced-motion`.
8. Wording that states a fact about the model needs a test (`journey.test.ts`, `puzzle.test.ts`), so retraining can't make it
   false.

## Stack

- `training/`: Python 3.13 + PyTorch via uv (deps pinned in `pyproject.toml` / `uv.lock`).
- `web/`: Vite + React + TypeScript (strict), Zustand, React Router. SVG and CSS through React. Journey scenes
  change with the browser's view transitions; GSAP is only for the camera that flies between the open pages.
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
- A new journey step goes in `web/src/journey/steps.tsx`, with its scene in `journey/scenes/`.
- A new page goes in `web/src/pages/routes.ts` and `Shell.tsx`. If a page's URL changes, add the old one to `movedTo()`.
- Keep files small and focused. Don't abstract before there are two uses.
- Ambiguous requirement: pick the simplest option, record it under "Decisions" in PLAN.md, and continue.
- Small commits, one logical change each.
