"""Generate the synthetic training corpus from a tiny English grammar.

Two sentence shapes keep attention patterns readable:
  intransitive:  <subject> <verb> <prep> the <place> .   "the cat sat on the mat ."
  transitive:    <subject> <verb> <object> .             "a dog chased the cat ."

Soft constraints give the model something real to learn (and attention something
to look back at): "ate" takes food, predators chase their prey, prepositions
prefer certain places, and the subject's kind decides its adjectives. There is
no "an", so no word that can follow "a" starts with a vowel sound.

Writes data/corpus.txt (one sentence per line) and data/vocab.json.
"""

import argparse
import json
import random

from common import DATA_DIR, SPECIALS, VOCAB_PATH, CORPUS_PATH

DETS = ["the", "a"]
ANIMALS = ["cat", "dog", "bird", "fox", "mouse", "frog"]
PEOPLE = ["girl", "boy", "man", "woman"]
PLACES = ["mat", "rug", "bed", "box", "tree", "hill", "chair", "table", "floor"]
FOODS = ["fish", "bread", "cheese", "cake", "pie"]
ADJ_ANIMATE = ["big", "small", "young", "happy", "lazy", "brown", "sleepy"]
ADJ_THING = ["big", "small", "red", "brown", "new"]
INTRANSITIVE = ["sat", "slept", "ran", "jumped", "stood", "waited"]
TRANSITIVE = ["saw", "chased", "liked", "found", "followed", "heard", "ate"]

PREP_PLACES = {
    "on": ["mat", "rug", "bed", "chair", "table", "hill", "floor", "box"],
    "under": ["tree", "table", "chair", "bed"],
    "in": ["box", "bed", "tree"],
    "near": PLACES,
    "by": PLACES,
}
PREY = {
    "cat": ["mouse", "bird"],
    "dog": ["cat", "fox"],
    "fox": ["bird", "mouse", "frog"],
}
FAVOURITE_FOOD = {"cat": "fish", "mouse": "cheese", "dog": "bread", "bird": "bread"}


def vocab() -> list[str]:
    words = [*DETS, *ADJ_ANIMATE, *[a for a in ADJ_THING if a not in ADJ_ANIMATE]]
    words += [*ANIMALS, *PEOPLE, *PLACES, *FOODS, *INTRANSITIVE, *TRANSITIVE, *PREP_PLACES]
    return [*SPECIALS, ".", *words]


def noun_phrase(rng: random.Random, noun: str, adjectives: list[str], adj_p: float = 0.3) -> list[str]:
    phrase = [rng.choice(DETS)]
    if rng.random() < adj_p:
        phrase.append(rng.choice(adjectives))
    return [*phrase, noun]


def sentence(rng: random.Random) -> list[str]:
    subject = rng.choice(ANIMALS + PEOPLE)
    words = noun_phrase(rng, subject, ADJ_ANIMATE)
    if rng.random() < 0.45:
        prep = rng.choice(list(PREP_PLACES))
        place = rng.choice(PREP_PLACES[prep])
        return [*words, rng.choice(INTRANSITIVE), prep, *noun_phrase(rng, place, ADJ_THING, 0.15), "."]
    verb = rng.choice(TRANSITIVE)
    if verb == "ate":
        food = FAVOURITE_FOOD.get(subject) if rng.random() < 0.6 else None
        obj = noun_phrase(rng, food or rng.choice(FOODS), ADJ_THING, 0.2)
    elif verb == "chased" and subject in PREY and rng.random() < 0.8:
        obj = noun_phrase(rng, rng.choice(PREY[subject]), ADJ_ANIMATE)
    else:
        obj = noun_phrase(rng, rng.choice([n for n in ANIMALS + PEOPLE if n != subject]), ADJ_ANIMATE)
    return [*words, verb, *obj, "."]


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--sentences", type=int, default=40_000)
    parser.add_argument("--seed", type=int, default=1337)
    args = parser.parse_args()

    rng = random.Random(args.seed)
    lines = [" ".join(sentence(rng)) for _ in range(args.sentences)]
    words = vocab()
    unknown = {w for line in lines for w in line.split()} - set(words)
    assert not unknown, f"grammar produced words missing from vocab: {unknown}"

    DATA_DIR.mkdir(exist_ok=True)
    CORPUS_PATH.write_text("\n".join(lines) + "\n")
    VOCAB_PATH.write_text(json.dumps(words, indent=1) + "\n")
    print(f"wrote {len(lines)} sentences, vocab size {len(words)}")
    for line in lines[:5]:
        print("  ", line)


if __name__ == "__main__":
    main()
