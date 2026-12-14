"""A tiny nanoGPT-style transformer, written op by op so it can be traced.

Every intermediate tensor is passed to `rec(scope, op, inputs, tensor, **attrs)`.
Training uses a no-op recorder; export_traces.py passes a Recorder, so the golden
traces come from exactly the code that was trained. Scope names follow the
"Trace scopes" table in docs/PLAN.md and must match web/src/engine/forward.ts.

Parameter names (state_dict keys) are the trace scopes of the parameters,
e.g. "block.0.attn.q.weight".
"""

from dataclasses import asdict, dataclass

import torch
import torch.nn as nn
import torch.nn.functional as F


@dataclass
class Config:
    vocab_size: int
    block_size: int = 16
    n_layer: int = 2
    n_head: int = 2
    d_model: int = 16
    d_mlp: int = 64
    ln_eps: float = 1e-5

    @property
    def d_head(self) -> int:
        return self.d_model // self.n_head

    def to_dict(self) -> dict:
        return {**asdict(self), "d_head": self.d_head}


def no_record(scope, op, inputs, tensor, **attrs):
    return scope


class Recorder:
    """Collects batch item 0 of every recorded tensor, in execution order."""

    def __init__(self):
        self.events: list[dict] = []

    def __call__(self, scope, op, inputs, tensor, **attrs):
        self.events.append(
            {"id": scope, "op": op, "inputs": list(inputs), "attrs": attrs,
             "tensor": tensor[0].detach().clone()}
        )
        return scope


def layer_norm(ln: nn.LayerNorm, x, x_id, scope, rec):
    y = F.layer_norm(x, ln.normalized_shape, ln.weight, ln.bias, ln.eps)
    return y, rec(scope, "layernorm", [x_id, f"{scope}.weight", f"{scope}.bias"], y, eps=ln.eps)


def linear(lin: nn.Linear, x, x_id, scope, rec):
    """y = x @ W + b, traced as a matmul event then a bias add event."""
    m = x @ lin.weight.T
    m_id = rec(f"{scope}.matmul", "matmul", [x_id, f"{scope}.weight"], m)
    y = m + lin.bias
    return y, rec(scope, "add", [m_id, f"{scope}.bias"], y)


def add(a, a_id, b, b_id, scope, rec):
    y = a + b
    return y, rec(scope, "add", [a_id, b_id], y)


def row_norm(x, x_id, scope, rec):
    return rec(scope, "rownorm", [x_id], torch.linalg.vector_norm(x, dim=-1, keepdim=True))


def off(unit, x, x_id, knockouts, rec):
    """A knocked-out unit's tensor is replaced by zeros, recorded as `<unit>.off`."""
    if unit not in knockouts:
        return x, x_id
    z = torch.zeros_like(x)
    return z, rec(f"{unit}.off", "ablate", [x_id], z)


def residual(x, x_id, f, f_id, scope, rec, knockouts):
    """x + f(x), with the skip (x) or the branch (f) optionally knocked out, plus their sizes."""
    x, x_id = off(f"{scope}.skip", x, x_id, knockouts, rec)
    f, f_id = off(scope, f, f_id, knockouts, rec)
    y, y_id = add(x, x_id, f, f_id, f"{scope}.residual", rec)
    row_norm(f, f_id, f"{scope}.edit_size", rec)
    row_norm(y, y_id, f"{scope}.stream_size", rec)
    return y, y_id


def knockout_units(n_layer: int, n_head: int) -> list[str]:
    """Must match knockoutUnits() in web/src/engine/forward.ts."""
    units = []
    for b in range(n_layer):
        units += [f"block.{b}.attn.head.{h}" for h in range(n_head)]
        for s in ("attn", "mlp"):
            units += [f"block.{b}.{s}", f"block.{b}.{s}.skip"]
    return units


class Attention(nn.Module):
    """Pre-LN attention sublayer: x + proj(concat(heads(norm(x))))."""

    def __init__(self, cfg: Config):
        super().__init__()
        self.cfg = cfg
        d = cfg.d_model
        self.norm = nn.LayerNorm(d, eps=cfg.ln_eps)
        self.q, self.k, self.v, self.proj = (nn.Linear(d, d) for _ in range(4))

    def forward(self, x, x_id, scope, rec, knockouts):
        cfg = self.cfg
        h, h_id = layer_norm(self.norm, x, x_id, f"{scope}.norm", rec)
        qkv = {name: linear(getattr(self, name), h, h_id, f"{scope}.{name}", rec) for name in "qkv"}
        T = x.shape[1]
        causal = torch.tril(torch.ones(T, T, dtype=torch.bool, device=x.device))
        scale = cfg.d_head ** -0.5
        outs, out_ids = [], []
        for i in range(cfg.n_head):
            s = f"{scope}.head.{i}"
            cols = slice(i * cfg.d_head, (i + 1) * cfg.d_head)
            head = {}
            for name, (t, t_id) in qkv.items():
                part = t[..., cols]
                head[name] = (part, rec(f"{s}.{name}", "split", [t_id], part, head=i, size=cfg.d_head))
            (q, q_id), (k, k_id), (v, v_id) = head["q"], head["k"], head["v"]
            scores = q @ k.transpose(-2, -1)
            sc_id = rec(f"{s}.scores", "matmul", [q_id, k_id], scores, transposeB=True)
            scaled = scores * scale
            sl_id = rec(f"{s}.scaled", "scale", [sc_id], scaled, factor=scale)
            masked = scaled.masked_fill(~causal, float("-inf"))
            mk_id = rec(f"{s}.masked", "mask", [sl_id], masked, causal=True)
            weights = torch.softmax(masked, dim=-1)
            w_id = rec(f"{s}.weights", "softmax", [mk_id], weights)
            out = weights @ v
            out, out_id = off(s, out, rec(f"{s}.out", "matmul", [w_id, v_id], out), knockouts, rec)
            outs.append(out)
            out_ids.append(out_id)
        cat = torch.cat(outs, dim=-1)
        cat_id = rec(f"{scope}.concat", "concat", out_ids, cat)
        p, p_id = linear(self.proj, cat, cat_id, f"{scope}.proj", rec)
        return residual(x, x_id, p, p_id, scope, rec, knockouts)


class MLP(nn.Module):
    """Pre-LN MLP sublayer: x + down(gelu(up(norm(x))))."""

    def __init__(self, cfg: Config):
        super().__init__()
        self.norm = nn.LayerNorm(cfg.d_model, eps=cfg.ln_eps)
        self.up = nn.Linear(cfg.d_model, cfg.d_mlp)
        self.down = nn.Linear(cfg.d_mlp, cfg.d_model)

    def forward(self, x, x_id, scope, rec, knockouts):
        h, h_id = layer_norm(self.norm, x, x_id, f"{scope}.norm", rec)
        u, u_id = linear(self.up, h, h_id, f"{scope}.up", rec)
        g = F.gelu(u, approximate="tanh")
        g_id = rec(f"{scope}.gelu", "gelu", [u_id], g)
        d, d_id = linear(self.down, g, g_id, f"{scope}.down", rec)
        return residual(x, x_id, d, d_id, scope, rec, knockouts)


class Block(nn.Module):
    def __init__(self, cfg: Config):
        super().__init__()
        self.attn = Attention(cfg)
        self.mlp = MLP(cfg)

    def forward(self, x, x_id, scope, rec, knockouts):
        x, x_id = self.attn(x, x_id, f"{scope}.attn", rec, knockouts)
        return self.mlp(x, x_id, f"{scope}.mlp", rec, knockouts)


class TinyGPT(nn.Module):
    def __init__(self, cfg: Config):
        super().__init__()
        self.cfg = cfg
        self.embed = nn.ModuleDict({
            "tok": nn.Embedding(cfg.vocab_size, cfg.d_model),
            "pos": nn.Embedding(cfg.block_size, cfg.d_model),
        })
        self.block = nn.ModuleList(Block(cfg) for _ in range(cfg.n_layer))
        self.final = nn.ModuleDict({"norm": nn.LayerNorm(cfg.d_model, eps=cfg.ln_eps)})
        self.unembed = nn.Linear(cfg.d_model, cfg.vocab_size)
        self.apply(self._init)

    @staticmethod
    def _init(m: nn.Module) -> None:
        if isinstance(m, (nn.Linear, nn.Embedding)):
            nn.init.normal_(m.weight, std=0.02)
        if isinstance(m, nn.Linear):
            nn.init.zeros_(m.bias)

    def forward(self, idx, targets=None, rec=no_record, knockouts=frozenset()):
        B, T = idx.shape
        unknown = set(knockouts) - set(knockout_units(self.cfg.n_layer, self.cfg.n_head))
        assert not unknown, f"unknown knockouts {unknown}"
        assert T <= self.cfg.block_size, f"sequence of {T} exceeds context {self.cfg.block_size}"
        positions = torch.arange(T, device=idx.device)
        tok = self.embed["tok"](idx)
        tok_id = rec("embed.tok", "embedding", ["embed.tok.weight"], tok, ids=idx[0].tolist())
        pos = self.embed["pos"](positions).expand(B, T, -1)
        pos_id = rec("embed.pos", "embedding", ["embed.pos.weight"], pos, ids=positions.tolist())
        x, x_id = add(tok, tok_id, pos, pos_id, "embed.out", rec)
        row_norm(x, x_id, "embed.stream_size", rec)
        streams = [("embed", x, x_id)]
        for b, block in enumerate(self.block):
            x, x_id = block.attn(x, x_id, f"block.{b}.attn", rec, knockouts)
            streams.append((f"block.{b}.attn", x, x_id))
            x, x_id = block.mlp(x, x_id, f"block.{b}.mlp", rec, knockouts)
            streams.append((f"block.{b}.mlp", x, x_id))
        h, h_id = layer_norm(self.final["norm"], x, x_id, "final.norm", rec)
        logits, logits_id = linear(self.unembed, h, h_id, "unembed", rec)
        rec("probs", "softmax", [logits_id], torch.softmax(logits, dim=-1))
        if rec is not no_record:
            self._logit_lens(streams, rec)
        loss = None
        if targets is not None:
            loss = F.cross_entropy(logits.reshape(-1, logits.size(-1)), targets.reshape(-1))
        return logits, loss

    def _logit_lens(self, streams, rec):
        """What the model would predict if the stream stopped at each point."""
        for point, x, x_id in streams:
            s = f"lens.{point}"
            ln = self.final["norm"]
            n = F.layer_norm(x, ln.normalized_shape, ln.weight, ln.bias, ln.eps)
            n_id = rec(f"{s}.norm", "layernorm", [x_id, "final.norm.weight", "final.norm.bias"], n, eps=ln.eps)
            m = n @ self.unembed.weight.T
            m_id = rec(f"{s}.logits.matmul", "matmul", [n_id, "unembed.weight"], m)
            logits = m + self.unembed.bias
            l_id = rec(f"{s}.logits", "add", [m_id, "unembed.bias"], logits)
            rec(f"{s}.probs", "softmax", [l_id], torch.softmax(logits, dim=-1))

    @torch.no_grad()
    def generate(self, idx, max_new_tokens: int, stop_id: int | None = None, temperature: float = 1.0):
        for _ in range(max_new_tokens):
            logits, _ = self(idx[:, -self.cfg.block_size:])
            probs = torch.softmax(logits[:, -1] / temperature, dim=-1)
            nxt = torch.multinomial(probs, 1)
            idx = torch.cat([idx, nxt], dim=1)
            if stop_id is not None and nxt.item() == stop_id:
                break
        return idx
