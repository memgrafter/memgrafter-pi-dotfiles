---
id: mpd-iz4s
status: closed
open: false
deps: []
links: []
created: 2026-12-23T13:56:35Z
type: feature
priority: 2
assignee: memgrafter
---
# Archive completed Pi handoffs in closed tk tickets

After successful handoff compaction pipe the complete entry summary to tk create --stdin --status closed -t handoff -p 3. Skip non-handoff modes and directories without project tickets; never fail compaction on archive errors.

## Notes

**2026-12-23T14:01:14Z**

Owner correction: do not skip missing stores. Run tk from Pi cwd and let tk find or initialize its own store. Keep queue mirroring disabled for private handoffs.

**2026-12-23T14:07:44Z**

Handoff modes only: archive the saved summary via tr-vklu, with session tags and entry reference. The cwd fallback is delegated to tk. Queue mirroring disabled for creation only. 34 Bun tests passed including mock tk. Await compatible tk build and end-to-end verification.

**2026-12-23T14:11:14Z**

Verified bcf5546 with installed Pi RPC, a loopback stub provider and installed tk f619d73 in isolated directories. Both handoff modes wrote exactly one P3 closed handoff each. The 180,101-byte traced summary matched the session entry plus the ticket newline. Verified new and ancestor stores, tags, external refs, closed listings and absence from ready. Programmatic compaction created no ticket.
