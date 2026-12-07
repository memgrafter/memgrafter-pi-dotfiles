Here's the synthesis:

## Research Findings: Thinking Formats for LLMs (2025–2026)

### The core question is well-supported

**Select-then-Solve** (arXiv 2604.06753, Apr 2026) is the anchor paper. 18,000 runs across 6 reasoning paradigms (Direct, CoT, ReAct, Plan-Execute, Reflection, ReCode), 4 frontier models, 10 benchmarks. Key finding: **no single paradigm dominates**. Oracle per-task selection beats the best fixed paradigm by **17.1pp**. A lightweight embedding-based router recovers 37% of that oracle gap. This is direct evidence that "select a format per task" is the right architecture.

**Routed Graph Handoff** (arXiv 2608.25277, Aug 2026) confirms the pattern for format selection specifically: a 155-token router chooses between structured graph and NL for each delegation. +12.7pp at 3.2× compression. Without the router, the "wrong" format regresses 14.6pp.

### Which formats are strongest

| Format | Evidence | Key result |
|---|---|---|
| **Code** | ThinC (2605.07237, May 2026) | Code *is* the reasoner. 99.2% of answers grounded in interpreter output. 4B model beats 235B thinking model. |
| **Pseudocode** | PGPO (2506.01475, Jun 2025) | P-code plans outperform NL plans: better generalization, fewer action errors, more token-efficient. |
| **Structured GVR** | SCR (2601.07180, ICLR 2026) | Generate-Verify-Revise decomposition. 50% token reduction vs unstructured CoT. |
| **Heuristic-classified** | HCoT (2604.12390, Apr 2026) | Classification model controls reasoning trajectory. Pareto frontier on accuracy vs tokens. Beats ToT. |
| **Hierarchical** | Hi-CoT (2604.00130, Mar 2026) | Hierarchical substeps beat flat chains for multi-step reasoning. |

### The selection mechanism

**Learning When to Think** (2608.20256, Aug 2026): model learns to choose NoThink/Short/Long as the *first token* via GRPO. 41% token reduction while maintaining accuracy. The selection is cheap, learned, and per-task.

**Inducing Reasoning Primitives** (2606.02994, Jun 2026): mines successful agent traces, clusters recurrent reasoning moves, converts them into typed pseudo-tools. +44pp on RuleArena. The format catalog can be *induced from the model's own traces* rather than hand-authored.

### Practical prior art

- **thinking-toolkit** (GitHub, Jul 2026): 30 thinking models as a portable agent skill. Selection cues, contrast rules, anti-patterns per model. Progressive disclosure. Closest existing implementation of "select a thinking format."
- **quint-code** (GitHub, Feb 2026): structured reasoning for coding tools (hypothesize → check → test → decide). MCP server.
- **MemEx** (Databricks, May 2026): programmable scratchpad for LLM agents.

### What this means for the think-tool `format` parameter

1. **Per-call, not global.** The model selects the format each time it thinks. (Select-then-Solve, Routed Graph Handoff)
2. **Lightweight enum, not a router.** The model already has the context to choose. A 5–7 value enum is enough: `code`, `pseudocode`, `decision-tree`, `table`, `state-machine`, `freeform`.
3. **Orthogonal to `kind` and `level`.** `kind` = what phase (plan/react/diagnose/decide/verify). `level` = how much effort. `format` = how the reasoning is structured.
4. **Feeds distillation.** Structured traces are more mineable for the reasoning-primitives story (2606.02994). A `format` tag makes the trace taxonomy explicit.
5. **The format constrains structure, not content.** It tells the model *how to organize* the reasoning (code blocks with execution outputs, a decision tree with branches, a comparison table), not *what to think about*.

The research doesn't cover "thinking format" as a named concept — it's scattered across paradigm routing, code-as-reasoner, pseudocode planning, and structured CoT. But the convergence is clear: **the format matters, no single format wins, and the selection should be cheap and per-task.** That's exactly what a `format` parameter on the think tool would provide.
