# memgrafter-pi-dotfiles

Local pi package for personal extensions, skills, prompts, and themes. Registered through the `pi` block in `package.json`.

Updated: `2026-05-16T22:58:21`

## Install

```bash
pi install /home/archimedes/code/memgrafter-pi-dotfiles
# or project-local
pi install -l /home/archimedes/code/memgrafter-pi-dotfiles
```

### Symlinks on a new system

One global `AGENTS.md` and one `skills/` directory, linked into each harness. Existing paths are skipped, never overwritten.

```bash
DOT="$HOME/code/memgrafter-pi-dotfiles"
mkdir -p "$HOME/.pi/agent" "$HOME/.claude" "$HOME/.agents"
link() {  # link <target> <path>
  if [ -L "$2" ] && [ "$(readlink "$2")" = "$1" ]; then return; fi
  if [ -e "$2" ] || [ -L "$2" ]; then echo "skip $2 (exists)"; return; fi
  ln -s "$1" "$2" && echo "linked $2 -> $1"
}
link "$DOT/AGENTS.md" "$HOME/AGENTS.md"
link "$DOT/AGENTS.md" "$HOME/.pi/agent/AGENTS.md"
link "$DOT/AGENTS.md" "$HOME/.claude/AGENTS.md"
link "$DOT/skills"    "$HOME/.claude/skills"
link "$DOT/skills"    "$HOME/.pi/agent/skills"
link "$DOT/skills"    "$HOME/.agents/skills"
```

Note: symlinking one global `AGENTS.md` is a first step. Later options: consolidate `~/.claude/CLAUDE.md` into it, double symlinks, and resolution by model + harness.

## Layout

- `extensions/` — TypeScript/JavaScript pi extensions
- `skills/` — skills as `SKILL.md` folders or top-level markdown files
- `prompts/` — prompt templates
- `themes/` — JSON themes

## Extensions

- `pi-codex-rotator.ts` — quota-aware `openai-codex` account rotation using `~/.pi/agent/pi-codex-rotator/`
- `pi-bash-20kb.ts` — fails broad shell output so commands stay focused
- `flexible-role-agent.ts` — stable context-builder system prompt + post-history roles via `--frag` / `/frag set <role>` (`coding-agent`, `analyst`, `pkm`, `cbt`, `dp`, `socratic-tutor`, `instruct-coding`); role swaps never bust cache. Launch flags: `--frag`, `--coding`, `--pkm`, `--cbt`, `--dp`, `--socratic-tutor`, `--instruct-coding`. The former `pi-dp-mode.ts`, `pi-socratic-tutor-mode.ts`, `pi-pkm-mode.ts`, and `pi-cbt-mode.ts` are now roles and archived under `extensions/archived/`.
- `pi-redraw-screen.ts` — redraw command (`/redraw`)
- `pi-compaction-modes.ts` — compaction modes (`programmatic`, `agentic`, `full`, `vanilla`) with settings-backed selection, agentic summaries, ordered markdown tool traces, and cwd/home-relative path display
- `timestamp-toolcalls.ts` — append local timestamp to every user message so the agent knows current time (`YYYY-MM-DDTHH:MM:SS`)
- `tps.ts` — show tokens-per-second and token usage summary after each agent run, vendored from pi-mono
- `pi-prom-round.ts` — per-round metrics: appends one record per agent round to `~/.pi/agent/metrics/rounds.jsonl` (see `pi-prom-round.WIP.md`)

Draft or experimental extensions live in `extensions/draft/`.

### Compaction modes setting

```json
{
  "pi-compaction-modes": {
    "mode": "vanilla"
  }
}
```

Valid modes: `programmatic`, `agentic`, `full`, `vanilla`. Use `/compact set <mode>` to update the saved mode.

## Skills

- `skills/openrouter-typescript-sdk/SKILL.md`
  - vendored from openrouter
