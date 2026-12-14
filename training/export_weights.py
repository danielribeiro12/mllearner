"""Export out/model.pt to web/public/model/weights.json for the browser engine.

Layout: every nn.Linear weight is transposed to [in, out] so the browser computes
y = x @ W + b, which is the orientation the matmul visualization draws.
Embedding tables stay [rows, d_model]. Values are exact float32.
"""

import json

import torch
import torch.nn as nn

from common import CHECKPOINT_PATH, WEB_MODEL_DIR
from model import Config, TinyGPT


def load_model() -> tuple[TinyGPT, dict]:
    ckpt = torch.load(CHECKPOINT_PATH, weights_only=False)
    cfg_dict = {k: v for k, v in ckpt["config"].items() if k != "d_head"}
    model = TinyGPT(Config(**cfg_dict))
    model.load_state_dict(ckpt["state_dict"])
    return model.eval(), ckpt


def main() -> None:
    model, ckpt = load_model()
    linear_weights = {f"{name}.weight" for name, m in model.named_modules() if isinstance(m, nn.Linear)}
    params = {}
    for name, p in model.state_dict().items():
        t = p.detach().float()
        if name in linear_weights:
            t = t.T.contiguous()
        params[name] = {"shape": list(t.shape), "data": t.flatten().tolist()}

    out = {
        "format": "llm-zoom-weights/1",
        "config": ckpt["config"],
        "vocab": ckpt["vocab"],
        "metrics": ckpt["metrics"],
        "linearLayout": "in_out",
        "params": params,
    }
    path = WEB_MODEL_DIR / "weights.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(out, separators=(",", ":")))
    print(f"wrote {path} ({len(params)} tensors, {path.stat().st_size / 1024:.0f} KiB)")


if __name__ == "__main__":
    main()
