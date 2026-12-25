# LLM Zoom

A website that shows beginners how a language model works, using a tiny GPT that really runs in the browser. The introduction
page (`web/src/landing/`) offers two ways in: a guided, animated journey, one small step at a time, or straight to six open
pages for exploring the model with your own sentences. Finishing the journey opens those pages too. Design notes and decisions are in [docs/PLAN.md](docs/PLAN.md).

## Principles (non-negotiable)

1. **Easy to understand comes first.** Plain words, one idea at a time. If something needs a paragraph of explanation, simplify it
   or leave it out.
2. **In the journey** (`web/src/journey/`), every step is one screen with one idea, one thing to do, and one sentence that says what
   it showed. Steps are listed in `steps.tsx`, in the order they build on each other. A calculation gets steps of its own,
   introduced by the simple picture it explains.
3. **In the open pages** (`web/src/pages/`), every page has the same shape. Use `Page`: title and idea, your sentence, one interactive
   part, then three cards ("Try this", "Zoom in", a quick question), the proper names, previous and next. Matrices and
   calculations never show on the page itself: they go in a zoomed-in view (`details`, components in `web/src/details/`).
4. **Every number on screen is real.** It comes from the trace of a forward pass or the trained weights. New calculations go in
   the engine (`web/src/engine`) with a test, not in a component. Layout and rounding are fine in components.
5. **One set of building blocks.** One button (`.btn`), one bar chart (`GuessBars`), one switch, one accent color for "look here".
   The whole site shares the journey's look: the light behind the screen (`.glow`, with a `--hue` per page), the bar, the foot, words,
   cards and arrows. Shared styles live in `web/src/styles/base.css`, zoomed-in views in `styles/details.css`, and what only one
   part needs in `journey/journey.css`, `pages/pages.css` and `landing/landing.css`.
6. Each word in a sentence keeps one hue (by position) everywhere. Always use `Word`. Show
   tokens through `wordLabel()`, so `<bos>` reads "start".
7. **Motion explains.** Words glide between screens, arrows grow from the reader, numbers travel to where they're used. Change
   screens with `useGoTo()`. For a change within a screen use `morph(change, { wordsOnly: true })`: buttons that take part in a
   view transition don't receive clicks until it ends. Everything also works with `prefers-reduced-motion`.
8. Wording that states a fact about the model needs a test (`journey.test.ts`, `puzzle.test.ts`), so retraining can't make it
   false.

## Stack

- `training/`: Python 3.13 + PyTorch via uv (deps pinned in `pyproject.toml` / `uv.lock`).
- `web/`: Vite + React + TypeScript (strict), Zustand, React Router. SVG and CSS through React. Journey scenes
  change with the browser's view transitions; there is no animation library.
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
