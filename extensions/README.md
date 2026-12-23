# extensions/

Place pi extensions here.

Current extensions:

- [pi-model-profiles.ts](model-profiles.md) → select instructions, advertised and injected skills, and tools by provider/model. Configure in `profiles.json`; `/profile inspect` shows the selection.

- `pi-codex-rotator.ts` → rotates `openai-codex` credentials on quota exhaustion using a shared account pool
- `pi-bash-20kb.ts` → overrides `bash` and fails when output exceeds 20KB (or is truncated), instructing the model to run narrower commands
- `flexible-role-agent.ts` → stable context-builder system prompt + post-history roles via `--frag` / `/frag set <role>` (role swaps never bust cache; mode swaps warn: Continue | Fork | Cancel). Roles: `coding-agent` (default), `analyst`, `pkm`, `cbt`, `dp`, `socratic-tutor`, `instruct-coding` (coding agent + repl/think/reasoning-skill guidelines). Launch flags: `--frag`, `--coding`, `--pkm`, `--cbt`, `--dp`, `--socratic-tutor`, `--instruct-coding`.
- `archived/pi-dp-mode.ts`, `archived/pi-socratic-tutor-mode.ts`, `archived/pi-pkm-mode.ts`, `archived/pi-cbt-mode.ts` → superseded by the `dp`, `socratic-tutor`, `pkm`, and `cbt` roles above.
- `pi-redraw-screen.ts` → `/redraw` command and optional keyboard shortcut to redraw the screen
- `pi-compaction-modes.ts` → compaction modes (`programmatic`, `cached`, `cached-agentic`, `cached-agentic-tooltraces`, `cached-handoff`, `cached-handoff-tooltraces`, `cached-summary-tooltraces`, `vanilla`) with settings-backed selection, ordered markdown tool traces, cwd/home-relative path display, and cache-friendly "dance" modes that produce the summary via a normal chat turn
- `pi-idle-compact.ts` → warm-cache auto compact on idle: when an agent run settles, a configurable idle timer is armed (default 240s, under Anthropic's 5-minute cache TTL even with clock skew); session start and `/tree` navigation cancel a pending timer but never start one, since they are intentional context choices. After the timer elapses with no user input or agent activity, compaction is triggered while the prompt cache is still warm, shrinking context for later turns; a completion notice fires when the compaction entry lands (`session_compact`), so it is still visible when you return — dance modes complete asynchronously via their summary turn. `/tree` back if you don't need it. Depends on `pi-compaction-modes.ts` (imports mode list, selection, and settings helpers; passes the mode like `/compact <mode>`). Skips when busy, when usage is unknown or at or below `minTokens`, and when the leaf is already a compaction entry. Extension-sourced input (dance summary turns) does not reset the clock.
- `timestamp-toolcalls.ts` → append local timestamp to every user message so the agent knows current time (format: `YYYY-MM-DDTHH:MM:SS`)
- `tps.ts` → show tokens-per-second and token usage summary after each agent run, vendored from pi-mono
- `pi-cache-miss-notice.ts` → persist significant prompt-cache misses to the session as `custom` entries (customType `cache-miss-notice`), so they survive resume/compaction and appear in session logs; renders in chat with the same wording as pi's built-in notice. Disable via `{ "cache-miss-notice": { "enabled": false } }` in `~/.pi/agent/settings.json`.
- `pi-qwen-reasoning-effort.ts` → adds a top-level `reasoning_effort` to provider requests for `qwen-chat-template` models that set `compat.supportsReasoningEffort: true` (e.g. local vLLM Qwen3), which released pi-ai never emits (it only sets `chat_template_kwargs.enable_thinking`). Maps pi thinking levels via `before_provider_request`: minimal/low → `low`, medium → `medium`, high/xhigh/max → `xhigh`; a model's `thinkingLevelMap` overrides the table, and unsupported levels (xhigh/max without a map entry) clamp to the nearest supported level, mirroring pi-ai's `clampThinkingLevel`.
- `think-tool.ts` → the `think` tool: a scratchpad the model writes its reasoning into. The text is recorded in the tool history and stays visible in context — use it to work out a hard or surprising step before acting (a tool returned unexpected output, a new sub-problem, a non-trivial decision). It does not control thinking effort (that is harness-managed); `level` (minimal/low/medium/high/xhigh/maximum) and `kind` (plan/react/diagnose/decide/verify or custom) are no-op tags echoed back in the result for a lightweight reminder + auditable trace. Enable with `--think_tool` (default off).
- `skill-injector.ts` → keeps a named list of skills permanently in context: each skill is expanded exactly like a typed `/skill:name` (frontmatter stripped, body in a `<skill name=… location=…>` block) and injected as one post-history custom message via `before_agent_start` — after the user message, and after the frag role message when frag is on. Injects at launch (first prompt, no extra LLM turn) and re-injects after every compaction, which is what drops the skill content from the live context. No system prompt changes, so no cache-bust flow. Config `{ "skill-inject": { "enabled": true, "skills": ["think-tool-formats"] } }` in `.pi/settings.json` (project → global); names, not paths, validated against the loaded skill registry. `/skill-inject [status|on|off|add <name>|remove <name>|list]`.
- `pi-video.ts` → video understanding, keyed on the model the way the pi catalog keys image support on `Model.input`: the `VIDEO_CAPABLE_MODELS` table (Qwen3.8 family: 27B, 9B, 2.4T-A95B) decides, matched case-insensitively with the provider prefix ignored, so local vLLM ids like `qwen3.8-27b` work. Add new models to that table. Attach via `/video <path>`, `@<path>.mp4` in typed input, or the model itself via the `video` tool (like `read` for images). The video is injected into the provider payload as a `video_url` part (data: URL) for the duration of the run, then dropped on `agent_settled`. Each request appends a unique `free` atom to mp4/mov bytes so vLLM's P0/P1 media caches never see a repeated hash (avoids the `Expected a cached item for mm_hash=...` desync). The session only stores a `[video: <path> #<id>]` text marker — never the bytes. Env: `PI_VIDEO_MAX_MB` (default 50). `PI_VIDEO_FPS` is unset by default — the server's own sampling (fps=2) is used and no `mm_processor_kwargs` is sent; setting it sends `mm_processor_kwargs.fps`, which requires the vLLM server to be launched with `--media-io-kwargs '{"video": {"num_frames": -1}}'` (otherwise vLLM 400s with "Failed to apply Qwen3VLProcessor").

Compaction mode setting:

```json
{
  "pi-compaction-modes": {
    "mode": "vanilla"
  }
}
```

Use `/compact set <mode>` to save one of `programmatic`, `cached`, `cached-agentic`, `cached-agentic-tooltraces`, `cached-handoff`, `cached-handoff-tooltraces`, `cached-summary-tooltraces`, or `vanilla`.

After `cached-handoff` or `cached-handoff-tooltraces` completes, Pi copies the full saved summary to a closed handoff ticket. This requires `tk create` with `--stdin` and `--status`. Pi keeps the original summary and shows the ticket ID or a warning. IDs can have non-ASCII prefixes. Pi rejects IDs with control characters.

Pi runs `tk` from the session working directory (`ctx.cwd`). `tk` uses `TICKETS_DIR` if set. Otherwise, it finds the nearest `.tickets/` or creates one in the working directory. `tk` skips the reserved home queue (`$HOME/.tickets`) and refuses to initialize it. Pi blocks overrides that point to the home queue and removes `TK_QUEUE_URL` from the child environment to disable mirroring.

Idle compact setting (all fields optional; project `.pi/settings.json` overrides global `~/.pi/agent/settings.json`):

```json
{
  "pi-idle-compact": {
    "enabled": true,
    "idleSeconds": 240,
    "minTokens": 90000,
    "mode": "cached"
  }
}
```

- `idleSeconds`: integer seconds before idle triggers compaction (default 240; invalid values fall back to 240)
- `minTokens`: compact only when the context is above this many tokens; at or below it the session is left alone (default 90000; invalid values fall back to 90000)
- `mode`: any mode from the list above (default: the mode configured for `pi-compaction-modes`)
- `enabled`: set `false` to disable the idle trigger

Patterns:

- `my-extension.ts`
- `my-extension/index.ts`

