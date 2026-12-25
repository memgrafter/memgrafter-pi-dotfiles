---
id: mpr-788r
status: open
open: true
deps: []
links: []
created: 2026-12-23T15:17:28Z
type: feature
priority: 2
assignee: memgrafter
tags: [pi, resume, prompt-cache]
---
# Preserve the session prompt on restart until the user refreshes it

When I resume a session, keep the system prompt and context that the session used. If the current configuration differs, tell me what changed and where. Let me decide when to refresh. Restarting Pi alone should not opt me into a new prompt.

Observed: a 20-character skill description edit changed the leading prompt on resume. The provider reported prefix_mismatch for all 50 earlier reasoning items on one branch. The originating responses reported 1,802 reasoning tokens in total, not 50,000 tokens. An unchanged restart reused 99.673% of input tokens and dropped no additional items. Repeated reports of the same item IDs do not represent fresh losses.

## Design

Investigate an extension first. Compare the saved effective prompt with what Pi would send now, including global and project instructions, skill descriptions, roles, profiles and tool declarations. Check the forced prompt paths in flexible-role-agent.ts and pi-model-profiles.ts: in an offline replay, native Pi appended the skill update, while either extension rewrote the leading prompt. Check whether an extension can preserve the original request prefix or needs a Pi hook. Do not promise a provider cache hit.

## Acceptance Criteria

- Resume the selected branch with the previous prompt by default. Do not silently refresh on restart. New sessions use current settings.
- Before the next request, show a persistent, non-chat notice for pending changes. Identify affected sections and source files or settings; offer an on-demand local diff. Do not inject the notice or diff into model context.
- Let the user keep the existing context or explicitly refresh. Explain potential cache and reasoning loss before applying changes. Refresh establishes the new baseline. No change means no warning.
- Never restore revoked permissions or unavailable tools. Surface any change that cannot safely be deferred. Keep private prompt snapshots out of version control.
- Test unchanged resume, a changed skill description, branch switching, deferral and explicit refresh. Compare the outgoing prefix and track cache reuse separately from newly removed reasoning items.
