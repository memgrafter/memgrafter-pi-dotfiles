---
id: mpd-hlll
status: open
open: true
deps: []
links: []
created: 2026-09-09T16:54:05Z
type: task
priority: 1
assignee: memgrafter
tags: [agents-md, documentation, multiloop]
---
# AGENTS.md for human-in-the-loop pi vs multiloop automated pi

The current AGENTS.md is written for a single human-in-the-loop pi agent. It needs a section (or split) that covers the divergent rules for multiloop automated pi runs. Only some parts diverge — the biggest one is whether to run validations such as builds. The current 'NEVER run build commands' rule is for human-in-the-loop pi and should not apply to multiloop automated pi, which should run builds/validations as part of its verify loop. Identify all rules that diverge between the two modes and document them.

## Design

Approach: add a 'Pi Agent Modes' section to AGENTS.md that lists the rules which differ between human-in-the-loop pi and multiloop automated pi. For each divergent rule, state the human-in-the-loop behavior and the multiloop behavior. Rules that are the same in both modes stay in the shared section. Known divergence: build/validate commands — human-in-the-loop pi must NEVER run build commands; multiloop automated pi should run them as part of verify. Audit the rest of AGENTS.md for other divergences (e.g., test execution, git commit behavior, ticket usage, scope of changes).

## Acceptance Criteria

AGENTS.md has a clear section distinguishing human-in-the-loop pi rules from multiloop automated pi rules. The build/validate rule is correctly scoped to human-in-the-loop only. All other divergent rules are identified and documented. Shared rules remain in the common section.
