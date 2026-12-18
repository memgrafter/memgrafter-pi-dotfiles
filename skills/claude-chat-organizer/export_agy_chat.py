#!/usr/bin/env python3
"""Export an Antigravity (agy) session transcript JSONL to a readable Markdown
conversation: the user's messages and the assistant's chat replies, in time
order, with no tool calls, thinking blocks, or tool output.

Usage:
  export_agy_chat.py TRANSCRIPT.jsonl -o OUT.md [--title T] [--since ISO] [--until ISO] [--user-only]
  export_agy_chat.py CONVERSATION_ID -o OUT.md [...]
  export_agy_chat.py --latest -o OUT.md [...]
"""
import argparse
import glob
import json
import os
import re
import sys

USER_REQ_RE = re.compile(r"<USER_REQUEST>\s*(.*?)\s*</USER_REQUEST>", re.S)
STRIP_TAGS_RE = re.compile(
    r"<(?:ADDITIONAL_METADATA|USER_SETTINGS_CHANGE|SYSTEM_MESSAGE|ARTIFACT_[^>]+)>.*?</(?:ADDITIONAL_METADATA|USER_SETTINGS_CHANGE|SYSTEM_MESSAGE|ARTIFACT_[^>]+)>",
    re.S,
)
BRAIN_DIR = os.path.expanduser("~/.gemini/antigravity-cli/brain")


def resolve_session(spec, latest):
    if latest:
        paths = glob.glob(os.path.join(BRAIN_DIR, "*", ".system_generated", "logs", "transcript_full.jsonl"))
        if not paths:
            paths = glob.glob(os.path.join(BRAIN_DIR, "*", ".system_generated", "logs", "transcript.jsonl"))
        if not paths:
            sys.exit(f"no agy session transcripts found under {BRAIN_DIR}")
        return max(paths, key=os.path.getmtime)
    expanded = os.path.expanduser(spec)
    if os.path.isfile(expanded):
        return expanded
    # Treat as a conversation ID under BRAIN_DIR
    for fname in ("transcript_full.jsonl", "transcript.jsonl"):
        cand = os.path.join(BRAIN_DIR, spec, ".system_generated", "logs", fname)
        if os.path.isfile(cand):
            return cand
    sys.exit(f"agy transcript not found: {spec}")


def stamp(e):
    ts = e.get("created_at") or e.get("timestamp") or ""
    return (ts[:16].replace("T", " ") + " UTC") if ts else "unknown time"


def extract_user_requests(content):
    if not isinstance(content, str) or not content.strip():
        return []
    matches = [m.strip() for m in USER_REQ_RE.findall(content) if m.strip()]
    if matches:
        return matches
    cleaned = STRIP_TAGS_RE.sub("", content).strip()
    return [cleaned] if cleaned else []


def export(src, title, since, until, user_only=False):
    out = [
        f"# {title}\n",
        f"Session log: `{src}`. Tool calls, tool output, system wakeups, and thinking blocks are left out.\n",
    ]
    last = None
    n_user = 0
    n_asst = 0
    n_compact = 0

    def section(heading, e):
        nonlocal last
        out.append(f"\n---\n\n## {heading} ({stamp(e)})\n")
        last = heading

    with open(src, "r", encoding="utf-8") as f:
        for line in f:
            if not line.strip():
                continue
            e = json.loads(line)
            ts = e.get("created_at") or e.get("timestamp") or ""
            if (since and ts < since) or (until and ts > until):
                continue
            src_kind = e.get("source")
            typ = e.get("type")

            if typ == "CHECKPOINT" and src_kind == "SYSTEM":
                out.append(f"\n---\n\n*{stamp(e)}: context compacted here (summary not included).*\n")
                last = None
                n_compact += 1
                continue

            if typ == "USER_INPUT" and src_kind == "USER_EXPLICIT":
                texts = extract_user_requests(e.get("content", ""))
                media = e.get("media") or []
                if texts or media:
                    section("You", e)
                    for t in texts:
                        out.append(f"\n{t}\n")
                    for m in media:
                        if isinstance(m, dict):
                            mt = m.get("mime_type", "attachment")
                            uri = m.get("uri", "")
                            out.append(f"\n[Attachment: {mt} (`{uri}`)]\n")
                    n_user += 1
                continue

            if typ == "PLANNER_RESPONSE" and src_kind == "MODEL" and not user_only:
                tcs = e.get("tool_calls") or []
                for tc in tcs:
                    if isinstance(tc, dict) and tc.get("name") == "ask_question":
                        args = tc.get("args") or {}
                        qs = args.get("questions") or []
                        if qs:
                            if last != "Assistant":
                                section("Assistant", e)
                            for q in qs:
                                opts = "\n".join(f"  - {o}" for o in (q.get("options") or []))
                                out.append(f"\n**Question:** {q.get('question')}\n{opts}\n")
                text = (e.get("content") or "").strip()
                if text:
                    if last != "Assistant":
                        section("Assistant", e)
                    out.append(f"\n{text}\n")
                    n_asst += 1

    return "\n".join(out), (n_user, n_asst, n_compact)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("session", nargs="?", help="transcript JSONL path or agy conversation ID")
    ap.add_argument("--latest", action="store_true", help="use the newest agy transcript under ~/.gemini/antigravity-cli/brain")
    ap.add_argument("-o", "--output", required=True)
    ap.add_argument("--title", default="Antigravity conversation export")
    ap.add_argument("--since", help="ISO timestamp (UTC), e.g. 2026-12-17T00:00")
    ap.add_argument("--until", help="ISO timestamp (UTC)")
    ap.add_argument("--user-only", action="store_true", help="only the user's messages (no assistant text)")
    a = ap.parse_args()
    if bool(a.session) == a.latest:
        ap.error("give a session path/ID or --latest (not both)")
    src = resolve_session(a.session, a.latest)
    text, (n_user, n_asst, n_compact) = export(src, a.title, a.since, a.until, a.user_only)
    out_path = os.path.expanduser(a.output)
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(text)
    print(f"{out_path}: {text.count(chr(10))} lines ({n_user} user, {n_asst} assistant, {n_compact} compactions) from {src}")


if __name__ == "__main__":
    main()
