"""Paths and the word-level tokenizer shared by every training script.

The tokenizer must stay identical to web/src/engine/tokenizer.ts; the golden
traces check that both produce the same token ids.
"""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA_DIR = ROOT / "data"
CORPUS_PATH = DATA_DIR / "corpus.txt"
VOCAB_PATH = DATA_DIR / "vocab.json"
CHECKPOINT_PATH = ROOT / "out" / "model.pt"
WEB_MODEL_DIR = ROOT.parent / "web" / "public" / "model"

BOS = "<bos>"
UNK = "<unk>"
SPECIALS = [BOS, UNK]


def load_vocab() -> list[str]:
    return json.loads(VOCAB_PATH.read_text())


def split_words(text: str) -> list[str]:
    return text.lower().replace(".", " . ").split()


def encode(text: str, vocab: list[str]) -> list[int]:
    """Text to ids, always starting with <bos>. Unknown words become <unk>."""
    stoi = {w: i for i, w in enumerate(vocab)}
    return [stoi[BOS], *(stoi.get(w, stoi[UNK]) for w in split_words(text))]


def decode(ids: list[int], vocab: list[str]) -> str:
    return " ".join(vocab[i] for i in ids)
