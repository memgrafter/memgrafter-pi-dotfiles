---
id: mpd-jrd3
status: open
open: true
deps: []
links: []
created: 2026-12-23T15:20:41Z
type: bug
priority: 2
assignee: memgrafter
tags: [pi, tui, scroll]
---
# Keep Pi scroll position when new responses arrive

When I scroll up to read an earlier part of the Pi conversation, a new response takes me back to the bottom. Keep my reading position until I choose to return to the latest output.

## Acceptance Criteria

- Scroll up during a response or between turns. The same passage stays at the same screen position when a new response starts, streams and finishes, including tool output and redraws.
- Keep following new output when the view is already at the bottom.
- Resume following when I scroll back to the bottom or explicitly jump to the latest output.
- Verify both behaviors with a transcript longer than the viewport. Check whether the fix belongs in a Pi extension or the TUI.
