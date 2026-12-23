#!/usr/bin/env python3
"""Export a Pi session to Markdown in log order, including chat before compaction.

Usage:
  export_pi_chat.py SESSION.jsonl -o OUT.md
  export_pi_chat.py SESSION_ID -o OUT.md
  export_pi_chat.py --latest -o OUT.md
"""
import argparse
import json
import os
from datetime import datetime, timezone
from pathlib import Path


SESSIONS = Path(os.environ.get('PI_CODING_AGENT_DIR', '~/.pi/agent')).expanduser() / 'sessions'


def resolve_session(spec):
    if spec is None:
        latest = max(SESSIONS.glob('*/*.jsonl'), key=lambda p: p.stat().st_mtime_ns, default=None)
        if latest is None:
            raise ValueError(f'no Pi sessions under {SESSIONS}')
        return latest
    path = Path(spec).expanduser()
    if path.is_file():
        return path
    matches = [p for p in SESSIONS.glob('*/*.jsonl') if p.stem.rpartition('_')[2] == spec]
    if len(matches) != 1:
        raise ValueError(f'expected one Pi session for {spec}, found {len(matches)}; give a JSONL path')
    return matches[0]


def utc(value):
    dt = datetime.fromisoformat(value.replace('Z', '+00:00'))
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def chat_text(message):
    content = message.get('content') or []
    if isinstance(content, str):
        return content.strip('\n')
    parts = []
    for block in content:
        if block.get('type') == 'text':
            parts.append(block['text'])
        elif block.get('type') == 'image' and message['role'] == 'user':
            parts.append(f"[Attachment: {block.get('mimeType', 'image')}]")
    return '\n\n'.join(parts).strip('\n')


def export(src, title, since=None, until=None, user_only=False):
    out = [f'# {title}', f'Session log: `{src}`. Tool calls, tool output, system messages, and thinking blocks are left out.']
    counts = {'user': 0, 'assistant': 0, 'compaction': 0}
    last = None
    with src.open(encoding='utf-8') as log:
        if json.loads(log.readline()).get('type') != 'session':
            raise ValueError(f'{src}: missing Pi session header')
        for number, line in enumerate(log, 2):
            if not line.strip():
                continue
            try:
                entry = json.loads(line)
            except json.JSONDecodeError as exc:
                raise ValueError(f'{src}:{number}: invalid JSON ({exc.msg})') from exc
            kind = entry.get('type')
            if kind == 'message':
                message = entry['message']
                role = message['role']
                if role not in ('user', 'assistant') or (user_only and role != 'user'):
                    continue
                text = chat_text(message)
                if not text.strip():
                    continue
            elif kind != 'compaction' or user_only:
                continue

            timestamp = utc(entry['timestamp'])
            if (since and timestamp < since) or (until and timestamp > until):
                continue
            stamp = timestamp.strftime('%Y-%m-%d %H:%M UTC')
            if kind == 'compaction':
                out.extend(['---', f'*{stamp}: context compacted here (summary not included).*'])
                counts['compaction'] += 1
                last = None
                continue
            if role == 'user' or last != 'assistant':
                heading = 'You' if role == 'user' else 'Assistant'
                out.extend(['---', f'## {heading} ({stamp})'])
            out.append(text)
            counts[role] += 1
            last = role
    return '\n\n'.join(out) + '\n', counts


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument('session', nargs='?', help='Pi JSONL path or full session ID')
    source.add_argument('--latest', action='store_true', help='most recently modified Pi log across projects')
    parser.add_argument('-o', '--output', required=True, type=Path, help='new Markdown file')
    parser.add_argument('--title', default='Pi conversation export')
    parser.add_argument('--since', type=utc, help='ISO timestamp (default timezone: UTC)')
    parser.add_argument('--until', type=utc, help='ISO timestamp (default timezone: UTC)')
    parser.add_argument('--user-only', action='store_true')
    args = parser.parse_args()
    if args.since and args.until and args.since > args.until:
        parser.error('--since is later than --until')
    try:
        src = resolve_session(args.session)
        text, counts = export(src, args.title, args.since, args.until, args.user_only)
        dest = args.output.expanduser()
        with dest.open('x', encoding='utf-8') as output:
            output.write(text)
    except (OSError, ValueError, KeyError) as exc:
        parser.error(str(exc))
    print(f"{dest}: {text.count(chr(10))} lines ({counts['user']} user, "
          f"{counts['assistant']} assistant, {counts['compaction']} compactions) from {src}")


if __name__ == '__main__':
    main()
