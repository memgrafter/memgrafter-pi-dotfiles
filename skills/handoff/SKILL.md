---
name: handoff
description: Write an exceptional quality handoff to pick up where you've left off with no context.
---

One command turns a session's JSONL log into a Markdown file the user can open and read, without tool-call noise and without relaying the transcript through your context.

## Why use it



# Handoff Format

Write a comprehensive handoff as a tk ticket of type handoff, closed when it's created. It must stand alone, because the compaction is inconsistent. It must include:
- all technical details and filepath or other references needed to continue where you left off;
- every live background agent, what it will hand back and the next action each result triggers;
- any scheduled hang check, with its job ID, exact prompt and schedule, and a note that it exists only in this session;
- the user's reasons, preferences and corrections, with their key instructions quoted word for word rather than paraphrased;
- every decision you made that the user hasn't confirmed, to keep repeating until they acknowledge it;
- every open question waiting on the user;
- each stage's done check and what triggers the next stage;
- treat all claims as reported, not verified. this is a new context;
- where the full record lives: the session log path, the export command, and the report and log folders.

I will then compact, read the handoff in full and continue. Assume the compaction is lost for simplicity, don't factor it in.
Send me a message telling the agent the metadata needed and instruction to continue on the last line so I may review and tweak it: After reading this handoff and the previous handoff, the agent should use chat export skill then search the chat for anything important from the handoffs.

