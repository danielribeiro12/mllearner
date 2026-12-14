"""Export golden traces: every intermediate tensor for a few fixed sentences.

Writes web/public/model/golden/<nn>-<slug>.json plus index.json. The web golden
tests run the TypeScript engine on the same sentences and compare every event
(op, inputs, shape, values) against these files.

Parameters are not repeated here; they live in weights.json. -inf (the causal
mask) is written as null, since JSON has no infinities.
"""

import json
import math
import re

import torch

from common import WEB_MODEL_DIR, encode
from export_weights import load_model
from model import Recorder

SENTENCES = [
    "the cat sat on the",
    "a dog saw the cat .",
    "the big dog chased the small",
    "the mouse ate the",
    "the cat chased the",
]

# Knockout traces: checked by the golden tests but not offered as example sentences.
KNOCKOUTS = [
    ("the cat chased the", ["block.1.attn.head.0"]),
    ("the mouse ate the", ["block.0.mlp", "block.1.attn.skip", "block.0.attn.head.1"]),
]


def to_list(t: torch.Tensor) -> list[float | None]:
    return [None if math.isinf(v) and v < 0 else v for v in t.flatten().tolist()]


def main() -> None:
    model, ckpt = load_model()
    vocab = ckpt["vocab"]
    out_dir = WEB_MODEL_DIR / "golden"
    out_dir.mkdir(parents=True, exist_ok=True)
    for old in out_dir.glob("*.json"):
        old.unlink()

    index = []
    runs = [(text, []) for text in SENTENCES] + KNOCKOUTS
    for n, (text, knockouts) in enumerate(runs):
        ids = encode(text, vocab)
        rec = Recorder()
        with torch.no_grad():
            model(torch.tensor([ids]), rec=rec, knockouts=frozenset(knockouts))
        events = [
            {"id": e["id"], "op": e["op"], "inputs": e["inputs"], "attrs": e["attrs"],
             "shape": list(e["tensor"].shape), "data": to_list(e["tensor"])}
            for e in rec.events
        ]
        slug = re.sub(r'[^a-z]+', '-', text).strip('-') + ("-knockout" if knockouts else "")
        name = f"{n:02d}-{slug}.json"
        tokens = [vocab[i] for i in ids]
        (out_dir / name).write_text(json.dumps(
            {"text": text, "ids": ids, "tokens": tokens, "knockouts": knockouts, "events": events},
            separators=(",", ":")))
        if not knockouts:
            index.append({"file": name, "text": text, "tokens": tokens})

        probs = next(e for e in events if e["id"] == "probs")["data"][-len(vocab):]
        top = sorted(range(len(vocab)), key=lambda i: -probs[i])[:4]
        guesses = ", ".join(f"{vocab[i]} {probs[i]:.2f}" for i in top)
        print(f"{name}: {len(events)} events; next after '{tokens[-1]}': {guesses}")

    (out_dir / "index.json").write_text(json.dumps(index, indent=1) + "\n")


if __name__ == "__main__":
    main()
