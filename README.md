# LLM Zoom

Learn how large language models work by stepping inside a real one. LLM Zoom runs a tiny GPT in your browser and takes you
through it on an animated journey, one small step at a time. No background needed.

![The introduction page: "Learn how LLMs work", with the buttons "Start learning" and "I know the basics"](web/public/preview.png)

- **Two ways in.** "Start learning" leads through 22 short steps, from guessing a word to attention, the math behind it, neurons and
  writing. "I know the basics" goes straight to the whole model, for trying your own sentences.
- **Every step is something you do.** Tap words, draw arrows, multiply numbers, wake neurons, solve the last puzzle.
- **Every number is real.** The model was trained in PyTorch and runs live in the page. Tests check each step of its
  arithmetic against PyTorch.
- **Small on purpose.** It knows 54 words, so you can see what every part does.

## For teachers

Links to the open pages work for everyone, including students who haven't finished the journey. **Copy link** saves the
sentence, the switches and the page you are on. For example, this path opens the overview with block 1's attention
switched off:

```
/overview?text=the+mouse+ate+the&off=block1.attn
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
