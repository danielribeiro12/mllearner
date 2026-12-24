# LLM Zoom

See inside a real language model. LLM Zoom runs a tiny GPT in your browser and lets you switch parts of it off, watch
its next-word guess change, and zoom from the whole model down to single multiplications.

![The opening challenge: a sentence, the model's guesses for the next word, and four parts to switch off](web/public/preview.png)

- **Every number is real.** The model was trained in PyTorch and runs live in the page. Tests check each step of its
  arithmetic against PyTorch.
- **Small on purpose.** It knows 54 words and uses 16 numbers per word, so nothing has to be hidden or simplified.
- **Break it to understand it.** Switch off an attention head, a feed-forward network or a skip connection and see what the
  model can no longer do.

## For teachers

**Copy link** saves the sentence, the switches and the view you are on, so students open exactly your experiment. For
example, this path opens the model with block 1's attention switched off:

```
/?text=the+mouse+ate+the&off=block1.attn
```

There are no accounts. Progress stays in the student's own browser.

## Run it

You need Node 22 or later.

```bash
cd web
npm ci
npm run dev
```

`npx vitest run` runs the tests, `npm run lint` the linter and `npm run build` makes the production site in `web/dist`.

## Put it online

It is a static site with no server.

- **Netlify:** import the repository. `netlify.toml` has all the settings.
- **Cloudflare Pages:** set the root directory to `web`, the build command to `npm run build` and the output directory to `dist`.

With your own domain, set the `SITE_URL` environment variable to its address (such as `https://example.com`) so that shared links
show the preview image.

## Retrain the model

Only needed if you change the model or its vocabulary. The commands are in [CLAUDE.md](CLAUDE.md), and the design and decisions
in [docs/PLAN.md](docs/PLAN.md).
