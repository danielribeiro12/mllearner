# LLM Zoom

See inside a real language model. LLM Zoom runs a tiny GPT in your browser and lets you switch parts of it off and watch
its next-word guess change. No background needed.

![The opening challenge: a sentence, the model's guesses for the next word, and four parts to switch off](web/public/preview.png)

- **Seven short pages, one idea each:** the challenge, the whole model, words, attention, neurons, prediction and writing.
- **Every number is real.** The model was trained in PyTorch and runs live in the page. Tests check each step of its
  arithmetic against PyTorch.
- **As deep as you like.** Every page has "Zoom in" buttons that open the real calculations: word order, matrix
  multiplications, the network of neurons and more.
- **Small on purpose.** It knows 54 words, so you can see what every part does.

## For teachers

**Copy link** saves the sentence, the switches and the page you are on, so students open exactly your experiment. For
example, this path opens the overview with block 1's attention switched off:

```
/?text=the+mouse+ate+the&off=block1.attn
```

There are no accounts, and nothing about the student is sent anywhere.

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
