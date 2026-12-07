My Notes:

- Starting point is a thinking tool call for the model to use on itself. Cheapest and likely with a large effect. Can contain instructions on when to use, potentially automating many triggers but accepting a larger error rate from model calling judgement errors.
- Reasoning models with instruct mode available are probably the strongest because they are trained to reason.

- The below are very concrete, tightly controlled thinking would be much more powerful. Instruct models with managed thinking may still be able to get the thinking scratchpad training benefits during tool call chains (model interleaves) or with interjected (triggered: automated or human triggered) budgeted thinking at the right time, and on demand (model decides to do tool calls), and during sequences, like between a chain of tool calls and a response.
- May need to hijack think blocks, for best effect, which may not be compatible with the dominant API implementations, this is probably a model template modification though, rather than vllm patch. May or may not be necessary to modify harness for this.


LLM Research:

I've completed the research. Here's what I found, then my implementation plan.

## What the research says (Sept-2026 state of the art)

I used the REPL with Exa (the `/search` + `/contents` endpoints) and verified key claims with live arXiv + web lookups. The strongest signal is not "make a bigger CoT" — it's the opposite: **thinking is a resource to be modulated per-step, and externalizing it into a tool is the delivery mechanism.**

1. **Externalizing reasoning constructs it, not records it.** The *self-explanation effect* (Chi 1989/1994) + rubber-duck debugging converge: the chain is incomplete until written down, because writing is where the gaps become visible. (howtothink.ai, verified)

2. **The "reasoning-model tax" is the core 2026 problem** (tianpan.co, Apr 2026): at a *tool boundary*, a high thinking budget actively *hurts* — tool-selection is a classification problem, not a reasoning problem. High effort there over-specifies args, fabricates params, adds latency, and can *drop* tool-choice accuracy. So blanket-high thinking wastes budget and degrades the agent.

3. **Interleaved thinking's real value is mid-trajectory error recovery, not better planning** (dreaming.press, Jul 2026; arXiv 2510.11184, 2505.19640, DeepTool 2605.29568). The model should think hard *after* a tool returns something surprising, and barely at all for a deterministic step.

4. **"Thinking in a tool" is the distillation vehicle.** This is the post you meant — it's about treating a large model's reasoning as a *tool output* so a smaller/sibling model can consume it (I found the Aug-2026 "Stealing Reasoning Traces" thread and the earlier tianpan/Reasoning-Primitive-Induction line). The transferable idea for us: **if reasoning is emitted through a tool, it becomes capturable, replayable, and trainable** — i.e. the trace is a durable artifact, not transient tokens.

5. **Compiled cognition / reasoning-primitive induction** (arXiv 2606.02994, +44pp on RuleArena): recurring reasoning moves should be *compiled* out of the scratchpad into typed tools. A durable, inspectable thinking record is exactly the substrate that enables that later.

6. **The canonical 2026 pattern** (docker-agent's `think` toolset, Docker docs, and the CloudThat "Thinking Tool" post): a **scratchpad `think` tool for models with no native reasoning** — "think quietly, on demand, without it reaching the user." Cost is paid only when called, vs. a thinking model paying every turn.

**Synthesis for a *coding agent that modulates thinking*:** the best-practice thinking tool is a **deliberation/scratchpad tool that (a) lets the model commit its reasoning to the record in a structured way, and (b) can set the *next step's* thinking effort** — so hard reasoning is spent only at the steps that earn it (post-tool surprise, novel sub-problems, diagnosis), and cheap steps stay cheap. It doubles as a capturable trace for distillation.

## Implementation plan

One file: **`extensions/pi-think.ts`** (matches `pi-*.ts` naming + `ToolDefinition`/`registerTool`/TypeBox pattern from `replTool.ts`).

**The single tool — `think`**

- **`parameters`** (TypeBox):
  - `reasoning: string` (required) — the model's actual working-out for this step (hypothesis, constraints, decomposition, decision, or a post-tool-reaction check).
  - `level?: 'off' | 'minimal' | 'low' | 'medium' | 'high'` (optional) — the thinking effort the model wants *for the next step*; maps to pi's `ThinkingLevel`.
  - `kind?: 'plan' | 'react' | 'diagnose' | 'decide' | 'verify'` (optional) — a small discriminator so traces are structured/auditable (feeds the compiled-cognition / distillation story).
- **`promptSnippet` / `promptGuidelines`** — the modulating instruction: *"Before a hard or surprising step (a tool returned unexpected output, a new sub-problem, a non-trivial decision), call `think` to work it out and set the next-step `level`. Use `level: off|minimal` for deterministic steps — do not overthink tool calls."* This is where the tax-finding and interleaved-recovery guidance lives.
- **`execute`**: 
  1. If `level` is provided, `pi.setThinkingLevel(level)` (clamps to model support automatically, per agent-session) — this is the actual *modulation* lever.
  2. Return a `content` text block that **echoes the reasoning back** (so it's committed to the transcript = durable/capturable) with a short framing line (`[think · <kind> · next-level=<level>]`), plus a `details` object (`{ kind, level, reasoning }`) so downstream tooling / future distillation can mine it. Keep the echoed text compact (cap ~4k chars, truncate tail) to control context cost — consistent with the `bash-20kb` discipline in this repo.
- **`renderCall` / `renderResult`** — collapsible: `renderCall` shows `think (<kind>, →<level>)` + first line; `renderResult` shows the echoed reasoning, dimmed, collapsed by default.
- **Flag / opt-in**: register a boolean flag (like `replTool.ts` does `registerFlag("repl",...)`) so it can be toggled on without changing the default active-tool set, plus a settings entry documented in `extensions/README.md` under a `pi-think` config block.

**Why this specific shape (vs. the naive "sequential-thinking" MCP):** those MCPs are just a stateful numbered-scratchpad; they don't *modulate* anything and don't produce a distillable, level-tagged trace. Ours adds the two things the 2026 research actually calls for — **per-step effort control (`setThinkingLevel`) + a structured, auditable, capturable reasoning record** — while staying a single tool.

**Tests:** add `extensions/tests/pi-think.test.ts` — asserts the tool is registered, `execute` echoes reasoning + returns `details`, and that a provided `level` invokes `setThinkingLevel` (mock `pi`).

**Docs:** one bullet in `extensions/README.md` in the existing terse style.

## Open questions for you to weigh in on

1. **Level auto-reset?** When `think` sets the next-step `level` to `high`, should it automatically *reset to the previous level after that one turn* (true per-step modulation), or hold until changed? Auto-reset is cleaner but needs tracking the prior level + a `thinking_level_change`/`agent_start` hook.
2. **Should `think` require `level`, or make `reasoning` optional** (allow "think about X" without emitting text)? I lean: `reasoning` required (keeps it a real scratchpad), `level` optional.
3. **Echo-back length cap** — 4k chars ok, or do you want it uncapped for maximum trace fidelity?
4. **Name** — `think` (matches Docker/CloudThat convention) vs. something pi-idiomatic. I'll go `think`.

Give me your recommendations and I'll write it.
