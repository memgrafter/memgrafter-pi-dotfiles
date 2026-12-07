---
id: mpd-5q85
status: open
open: true
deps: []
links: []
created: 2026-09-09T17:51:04Z
type: task
priority: 2
assignee: memgrafter
---
# In frag and skill injector, order injected entries before the user message on submit so the user message is last

## Notes

Not yet decided how to implement. Options determined (read-only investigation, pi 0.85.1):

### Root cause
`before_agent_start` messages are appended AFTER the user message in `agent-session.js` prompt():
user msg pushed first, then extension custom messages. No position option exists in
`BeforeAgentStartEventResult` — can't reorder from that hook.

### The hook that CAN reorder: `context` event
`transformContext` in `streamAssistantResponse` (agent-loop.js) fires before every LLM call,
receives the full message array, and can return a reordered array — the exact LLM payload.
Injected custom messages convert to `role:"user"` via `convertToLlm`, so moving them before
the submit user message yields `[..., role, skills, user]` — user last.

Reorder algorithm with guards (trailing-run match on customTypes `frag-role` + `skill-inject`,
only when they directly follow a user submit; no-op otherwise so mid-history injections on
later turns, compaction turns, retries, and other custom types are untouched):

```ts
const OUR_TYPES = new Set(["frag-role", "skill-inject"]);

pi.on("context", (event) => {
    // Find trailing run of our injected custom messages
    let cut = event.messages.length;
    while (cut > 0 &&
           event.messages[cut-1]?.role === "custom" &&
           OUR_TYPES.has(event.messages[cut-1].customType)) {
        cut--;
    }
    if (cut === event.messages.length) return;           // nothing trailing → no-op
    const prev = event.messages[cut - 1];
    if (!prev || prev.role !== "user") return;           // only when directly after a submit
    const trailing = event.messages.slice(cut);
    return { messages: [...event.messages.slice(0, cut - 1), ...trailing, prev] };
});
```

### Options

| # | Where | Notes |
|---|-------|-------|
| A | New extension (e.g. `inject-before-user.ts`) owning the `context` reorder for both custom types | Self-contained, imports neither file; ~40 lines. Recommended. |
| B | Handler in `skill-injector.ts` | Couples skill-injector to frag's `frag-role` type name. |
| C | Handler in `flexible-role-agent.ts` | Couples frag to skill-injector's `skill-inject` type name. |

Tradeoff: reordering changes the prompt prefix → one-time cache miss on the first submit
after change (same as any frag toggle); subsequent turns share the new prefix.

Not implemented. Decision pending.
