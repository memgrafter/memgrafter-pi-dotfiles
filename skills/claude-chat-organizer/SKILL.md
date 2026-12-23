---
name: claude-chat-organizer
description: Turn a Claude Code, Antigravity, or Pi session log into a readable Markdown conversation (the user's messages and the assistant's chat replies, in time order, no tool calls) in one command. Use when the user asks to export, extract, save or re-read "our conversation", "your earlier responses" or a past session.
---

One command turns a session's JSONL log into a Markdown file the user can open and read, without tool-call noise and without relaying the transcript through your context.

## Why use it

- The user gets the whole conversation, including messages that a plain `type: user` / text-block filter misses: messages queued while the assistant was working, answers to AskUserQuestion, and the "while you were away" recaps.
- Your context stays clean: the script reads the JSONL; you never load the raw log.
- Same output every time, so no one-off parsing script per session.

## When to use

- "Extract your responses into a markdown file", "export this chat", "save our conversation", "what did you tell me last week".
- Before or after a compaction, when the user wants to re-read replies the summary dropped.

## When NOT to use

- Writing a handoff: a handoff is a curated tk ticket, not a transcript.
- Reading a log yourself to find facts: use a targeted script on the JSONL instead of exporting everything.
- Subagent transcripts: the script skips sidechain entries; it does not read subagent JSONLs.

## Usage

```bash
S=~/code/memgrafter-pi-dotfiles/skills/claude-chat-organizer/export_chat.py

# A specific session (the path is in the compaction summary, or ls -t the project folder):
python3 -I $S ~/.claude/projects/<project-slug>/<session-id>.jsonl -o ~/Desktop/<topic>-conversation.md --title "Conversation export: <topic>"

# Newest session for a project folder (default: cwd):
python3 -I $S --latest --project-dir /path/to/project -o ~/Desktop/chat.md

# Antigravity (agy) session transcript (accepts full JSONL path, conversation ID, or --latest):
A=~/.agents/skills/claude-chat-organizer/export_agy_chat.py
python3 -I $A <conversation-id-or-transcript_full.jsonl> -o ~/Desktop/<topic>-agy-conversation.md --title "Conversation export: <topic>"
python3 -I $A --latest -o ~/Desktop/agy-chat.md

# Pi session (full JSONL path, full session ID, or newest across projects):
P=~/.pi/agent/skills/claude-chat-organizer/export_pi_chat.py
python3 -I "$P" <session-id-or-path> -o ~/Desktop/<topic>-pi-conversation.md
python3 -I "$P" --latest -o ~/Desktop/pi-chat.md
```

Pi logs live in `~/.pi/agent/sessions/<project>/`. Verify the project and latest user message before sharing an export. The Pi script keeps chat in file order across compactions and branches, marks compactions, and omits extension messages and summaries. For a full handoff, read `summary` from the matching `type: "compaction"` JSONL entry. The exported chat reply can omit the file lists and tool trace. Choose a new output name each time.

Options: `--no-recaps` (`export_chat.py` only: leave out the away recaps), `--since 2026-11-20T19:00` / `--until ...` (UTC, compared to entry timestamps), `--user-only` (user messages only).

Project logs live in `~/.claude/projects/<slug>/` and, for the other accounts, `~/.claude-workN/projects/<slug>/`; the slug is the project path with every non-alphanumeric character replaced by `-`. `--latest` searches all of them.

## What is included, and what is not

| Included | Left out |
|---|---|
| User messages (`<system-reminder>` blocks stripped) | Tool calls and tool output |
| Messages queued while the assistant worked (`attachment.type: queued_command`, human origin) | Task notifications, slash-command wrappers, `isMeta` entries |
| AskUserQuestion questions and the user's answers | Text the assistant wrote into files or tickets inside tool calls (it is in those files already; the user asked for it out) |
| Assistant chat text, consecutive blocks grouped under one heading | Thinking blocks |
| "Recap shown while you were away" (`system` `away_summary`) | Compaction summaries (only a "context compacted here" line marks them) |
| Pasted content inside a user message (it was part of their message) | Subagent (sidechain) messages |

Put the file where the user will open it (`~/Desktop/` by default), not in a repo, and say the path and line count.

## Pitfalls

- `--latest` takes the newest log by modification time. With two sessions open in the same project it can pick the other one, so pass the path when you know it (check the first user message in the output).
- The current session's log ends at the last finished entry, so the reply you are writing now is not in it.

Cost: one script run. Benefit: the full conversation in a readable file, with nothing relayed through your context.
