---
name: hang-check
description: Wake the owner's interactive Pi session every 5 minutes of inactivity to check for stalled work without submitting drafts. Use when the owner asks for a hang check or on a scheduled wake. Never start one from a worker or headless agent, even in tmux.
---

# Hang check

**Off by default, including after `/reload`.** Only the owner's interactive agent may turn it on or off. The owner may use tmux. A worker, delegated agent, or headless process must never install, invoke, or relay a hang check, even if it has a TTY or a visible tmux pane. Do not send keystrokes to another session.

## Controls

- The interactive agent calls `hang_check` with `action: "on"`, `"off"`, or `"status"`. Never enable it automatically at startup or reload.
- The owner can also use `/hang-check`, `/hang-check off`, or `/hang-check on`.
- The timer repeats after each 5 minutes of inactivity. No renewal, job ID, or progress test. Typing resets the delay. Drafts, queued messages, and active turns suppress delivery.
- When the owner ends monitoring, always stop the check to conserve inference. Closing the session also stops it. A frozen Pi process cannot wake itself.

## At a wake

Check current work for stalls. Compare progress with the last reading. Use bounded status and log checks. A quiet log alone does not prove a hang. Continue only authorized work. Report problems, decisions, due readouts, or meaningful changes. Do not repeat unchanged status, spawn another timer, or treat a wake as approval to restart jobs or spend more compute.

## Setup in the owner's session

Use the existing command if available. Otherwise verify the parent Pi PID with `ps -p "$PPID" -o pid,tty,lstart,comm` and the session ID from the active Pi log header. Do not guess from focus or log recency. Create a dedicated `~/.pi/agent/extensions/session-hang-check-<pid>.ts` with the verified values:

```ts
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { install } from "../skills/hang-check/idle.ts";
export default function (pi: ExtensionAPI) {
  install(pi, 12345, "replace-with-owner-session-id"); // replace the example PID too
}
```

Ask the owner to run `/reload` once. Check that `hang_check` reports off. Only an explicit `on` starts the timer. The active status line shows `Hang check: 5 min idle`. Never simulate Enter. The loader binds to one Pi process and session. It does not authorize other terminals or workers.
