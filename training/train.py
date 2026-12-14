"""Train the tiny GPT on the synthetic corpus and save out/model.pt.

Every training window starts at a sentence's <bos>, so position 0 always holds
<bos>, just like the inputs the web app shows. Windows are context+1 tokens
long and usually span two sentences.

    uv run python generate_corpus.py && uv run python train.py
"""

import argparse
import math
import time

import torch

from common import CHECKPOINT_PATH, CORPUS_PATH, decode, encode, load_vocab
from model import Config, TinyGPT


def encode_corpus(lines: list[str], vocab: list[str]) -> tuple[torch.Tensor, torch.Tensor]:
    ids, starts = [], []
    for line in lines:
        starts.append(len(ids))
        ids.extend(encode(line, vocab))
    return torch.tensor(ids), torch.tensor(starts)


class Batches:
    def __init__(self, ids: torch.Tensor, starts: torch.Tensor, window: int):
        self.ids, self.window = ids, window
        self.starts = starts[starts + window + 1 <= len(ids)]

    def sample(self, batch_size: int, gen: torch.Generator) -> tuple[torch.Tensor, torch.Tensor]:
        pick = self.starts[torch.randint(len(self.starts), (batch_size,), generator=gen)]
        rows = torch.stack([self.ids[s : s + self.window + 1] for s in pick.tolist()])
        return rows[:, :-1], rows[:, 1:]


@torch.no_grad()
def evaluate(model: TinyGPT, data: Batches, gen: torch.Generator, batches: int = 20) -> float:
    model.eval()
    losses = [model(*data.sample(256, gen))[1].item() for _ in range(batches)]
    model.train()
    return sum(losses) / len(losses)


def lr_at(step: int, steps: int, peak: float, warmup: int = 200) -> float:
    if step < warmup:
        return peak * (step + 1) / warmup
    progress = (step - warmup) / max(1, steps - warmup)
    return peak * (0.1 + 0.9 * 0.5 * (1 + math.cos(math.pi * progress)))


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--steps", type=int, default=6000)
    parser.add_argument("--batch-size", type=int, default=128)
    parser.add_argument("--lr", type=float, default=3e-3)
    parser.add_argument("--seed", type=int, default=1337)
    args = parser.parse_args()

    torch.manual_seed(args.seed)
    vocab = load_vocab()
    lines = CORPUS_PATH.read_text().splitlines()
    split = int(len(lines) * 0.9)
    cfg = Config(vocab_size=len(vocab))
    train = Batches(*encode_corpus(lines[:split], vocab), cfg.block_size)
    val = Batches(*encode_corpus(lines[split:], vocab), cfg.block_size)

    model = TinyGPT(cfg)
    n_params = sum(p.numel() for p in model.parameters())
    print(f"vocab {len(vocab)}, params {n_params:,}, train windows {len(train.starts):,}")
    opt = torch.optim.AdamW(model.parameters(), lr=args.lr, weight_decay=0.01)
    gen = torch.Generator().manual_seed(args.seed)
    eval_gen = torch.Generator().manual_seed(0)

    started = time.time()
    for step in range(args.steps):
        for group in opt.param_groups:
            group["lr"] = lr_at(step, args.steps, args.lr)
        _, loss = model(*train.sample(args.batch_size, gen))
        opt.zero_grad(set_to_none=True)
        loss.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        opt.step()
        if step % 500 == 0 or step == args.steps - 1:
            print(f"step {step:5d}  train {loss.item():.4f}  val {evaluate(model, val, eval_gen):.4f}")

    train_loss, val_loss = evaluate(model, train, eval_gen), evaluate(model, val, eval_gen)
    print(f"final  train {train_loss:.4f}  val {val_loss:.4f}  ({time.time() - started:.0f}s)")

    model.eval()
    bos, dot = vocab.index("<bos>"), vocab.index(".")
    torch.manual_seed(0)
    print("samples:")
    for _ in range(8):
        out = model.generate(torch.tensor([[bos]]), cfg.block_size - 1, stop_id=dot)
        print("  ", decode(out[0, 1:].tolist(), vocab))

    CHECKPOINT_PATH.parent.mkdir(exist_ok=True)
    torch.save({
        "config": cfg.to_dict(),
        "state_dict": model.state_dict(),
        "vocab": vocab,
        "metrics": {"train_loss": train_loss, "val_loss": val_loss, "steps": args.steps,
                    "params": n_params, "seed": args.seed},
    }, CHECKPOINT_PATH)
    print(f"saved {CHECKPOINT_PATH}")


if __name__ == "__main__":
    main()
