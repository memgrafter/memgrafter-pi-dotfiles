#!/usr/bin/env python3
"""Export a Claude Code session log (JSONL) to a readable Markdown conversation:
the user's messages and the assistant's chat replies, in time order, with no
tool calls or tool output.

Usage:
  export_chat.py SESSION.jsonl -o OUT.md [--title T] [--no-recaps] [--since ISO] [--until ISO]
  export_chat.py --latest [--project-dir DIR] -o OUT.md      # newest session for DIR (default: cwd)
"""
import argparse
import glob
import json
import os
import re
import sys

SYSTEM_TAGS = re.compile(r"<system-reminder>.*?</system-reminder>", re.S)
COMMAND_PREFIXES = ("<command-", "<local-command", "<task-notification>")


def find_latest(project_dir):
    slug = re.sub(r"[^A-Za-z0-9]", "-", os.path.abspath(project_dir))
    paths = []
    for root in glob.glob(os.path.expanduser("~/.claude*/projects")):
        paths += glob.glob(os.path.join(root, slug, "*.jsonl"))
    if not paths:
        sys.exit(f"no session logs found for {project_dir} (slug {slug})")
    return max(paths, key=os.path.getmtime)


def stamp(e):
    return e.get("timestamp", "")[:16].replace("T", " ") + " UTC"


def user_texts(content):
    blocks = [content] if isinstance(content, str) else [
        b.get("text", "") for b in content if isinstance(b, dict) and b.get("type") == "text"]
    for t in blocks:
        t = SYSTEM_TAGS.sub("", t).strip()
        if t and not t.startswith(COMMAND_PREFIXES):
            yield t


def tool_result_text(block):
    c = block.get("content")
    if isinstance(c, list):
        c = "\n".join(x.get("text", "") for x in c if isinstance(x, dict))
    return (c or "").strip()


def export(src, title, recaps, since, until, user_only=False):
    recaps = recaps and not user_only
    entries = [json.loads(l) for l in open(src) if l.strip()]
    ask_ids = set()  # AskUserQuestion calls: their results are the user's answers
    out = [f"# {title}\n", f"Session log: `{src}`. Tool calls and tool output are left out."
           + (" Recaps shown while the user was away are included, marked as such." if recaps else "") + "\n"]
    last = None

    def section(heading, e):
        nonlocal last
        out.append(f"\n---\n\n## {heading} ({stamp(e)})\n")
        last = heading

    for e in entries:
        ts = e.get("timestamp", "")
        if e.get("isSidechain") or (since and ts < since) or (until and ts > until):
            continue
        t = e.get("type")
        if t == "user" and not e.get("isMeta"):
            if e.get("isCompactSummary"):
                out.append(f"\n---\n\n*{stamp(e)}: context compacted here (summary not included).*\n")
                last = None
                continue
            content = (e.get("message") or {}).get("content")
            if isinstance(content, list):
                for b in content:
                    if isinstance(b, dict) and b.get("type") == "tool_result" and b.get("tool_use_id") in ask_ids:
                        section("You, answering a question", e)
                        out.append(f"\n{tool_result_text(b)}\n")
            for text in user_texts(content):
                section("You", e)
                out.append(f"\n{text}\n")
        elif t == "attachment" and (e.get("attachment") or {}).get("type") == "queued_command":
            a = e["attachment"]
            if (a.get("origin") or {}).get("kind", "human") != "human":
                continue
            for text in user_texts(a.get("prompt") or ""):  # a list when images were attached: keep its text blocks
                section("You, sent while the assistant was working", e)
                out.append(f"\n{text}\n")
        elif t == "system" and e.get("subtype") == "away_summary" and recaps:
            out.append(f"\n> **Recap shown while you were away ({stamp(e)}):** {str(e.get('content')).strip()}\n")
        elif t == "assistant":
            for b in (e.get("message") or {}).get("content") or []:
                if not isinstance(b, dict):
                    continue
                if b.get("type") == "tool_use" and b.get("name") == "AskUserQuestion":
                    ask_ids.add(b.get("id"))
                    if user_only:
                        continue
                    if last != "Claude":
                        section("Claude", e)
                    for q in (b.get("input") or {}).get("questions") or []:
                        opts = "\n".join(f"  - {o.get('label')}: {o.get('description', '')}" for o in q.get("options") or [])
                        out.append(f"\n**Question:** {q.get('question')}\n{opts}\n")
                elif b.get("type") == "text" and b.get("text", "").strip() and not user_only:
                    if last != "Claude":
                        section("Claude", e)
                    out.append(f"\n{b['text'].strip()}\n")
    return "\n".join(out)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("session", nargs="?", help="session JSONL path")
    ap.add_argument("--latest", action="store_true", help="use the newest session log for --project-dir")
    ap.add_argument("--project-dir", default=os.getcwd())
    ap.add_argument("-o", "--output", required=True)
    ap.add_argument("--title", default="Conversation export")
    ap.add_argument("--no-recaps", action="store_true", help="leave out the 'while you were away' recaps")
    ap.add_argument("--since", help="ISO timestamp (UTC), e.g. 2026-11-20T19:00")
    ap.add_argument("--until", help="ISO timestamp (UTC)")
    ap.add_argument("--user-only", action="store_true", help="only the user's messages and answers (no assistant text, no recaps)")
    a = ap.parse_args()
    if bool(a.session) == a.latest:
        ap.error("give a session path or --latest (not both)")
    src = find_latest(a.project_dir) if a.latest else os.path.expanduser(a.session)
    text = export(src, a.title, not a.no_recaps, a.since, a.until, a.user_only)
    with open(os.path.expanduser(a.output), "w") as f:
        f.write(text)
    print(f"{a.output}: {text.count(chr(10))} lines from {src}")


if __name__ == "__main__":
    main()
