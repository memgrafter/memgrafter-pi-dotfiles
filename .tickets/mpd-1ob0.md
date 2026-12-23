---
id: mpd-1ob0
status: closed
open: false
deps: []
links: []
created: 2026-12-23T13:25:22Z
type: feature
priority: 1
assignee: memgrafter
---
# Add per-model Pi instruction, skill and tool profiles

Resolve provider/model bindings, inherit profiles, filter advertised and injected skills and active tools, support session overrides, inspection and reload. Keep shared and project instructions intact.

## Notes

**2026-12-23T13:34:12Z**

Added opt-in model profiles, /profile commands, inheritance, request-local tool and skill filtering, and a call-time veto. Bun: 7 tests passed, including installed Pi with an offline capture. No profile enabled.
