# Pi model profiles

`pi-model-profiles.ts` selects instructions, skills and tools by `provider/model` at the start of each prompt. No `profiles.json` means no automatic selection. The package loads the extension on Pi startup or `/reload`. It needs Pi's live `systemPromptOptions` renderer and `context_with_system` hook.

## Example

Under your Pi agent directory (`~/.pi/agent` unless overridden), create these files. Keep universal instructions in the shared `AGENTS.md` and put model-specific guidance in the profile files. Project instructions and role messages stay in place.

`profiles.json`:

```json
{
  "default": "base",
  "bindings": {
    "openai-codex/gpt-6.3-astra": "astra",
    "anthropic/*": "base"
  }
}
```

`profiles/base/profile.json`:

```json
{ "tools": { "include": ["*"] }, "skills": { "include": ["*"] } }
```

`profiles/astra/profile.json`:

```json
{
  "extends": "base",
  "instructions": "AGENTS.md",
  "skills": { "exclude": ["think-tool-formats"], "inject": ["replmux"] },
  "tools": { "exclude": ["think"] }
}
```

`profiles/astra/AGENTS.md`:

```markdown
Use short status updates. Include the path of each changed file.
```

## Operation

- `/profile` shows the model and selection for the next prompt. It identifies a manual choice, matching binding, or configured default. `unset` means no profile matched. `/profile help` lists commands. `/profile list` includes unbound profiles.
- `/profile off` bypasses profiles on this session branch, including on resume. Pi keeps its global and project defaults and CLI restrictions.
- `/profile set astra` selects a profile on this branch. Use `/profile set off` for a profile named `off`. `/profile auto` clears either override and restores configured matching.
- `/profile inspect` lists instruction paths, allowed active tools, advertised skills, profile injections and tool description overrides.
- `/profile reload` rereads the configuration and instruction files. A bad reload keeps the previous configuration. A bad initial load disables tools and skills while profiles are enabled. Use Pi's `/reload` for changes to installed extensions or skill discovery.

Exact model keys win, then the first matching wildcard in file order, then the optional `default`. Matching is case sensitive. Only `*` is special. With no match Pi keeps its usual behavior. Switching models or compacting does not require a command.

Each profile can extend one parent. Instructions use filenames in their own profile directories and accumulate parent first. Other fields inherit individually: a child list or `descriptions` map replaces that field. `include` defaults to `["*"]`, `exclude` wins, and `include: []` selects nothing. `skills.inject` takes exact loaded names. Missing skills produce a warning. Pi needs `read` or `bash` to advertise skill files. Injected bodies are part of the prompt, not new chat messages.

Set `"idleCompact": false` in a profile to suppress `pi-idle-compact` for that profile, including an already pending timer. Children inherit the setting. Set it to `true` to use the normal idle settings again. Manual `/compact`, context-limit compaction and the configured compaction method are unchanged. `/profile inspect` shows the idle policy.

`tools.descriptions` maps exact tool names to replacement descriptions, for example `{"read":"Read a local text file or image by path."}`. Keep parameter and safety guidance accurate. Profiles filter the declarations sent to the provider and veto excluded calls, including nested Pi calls. They never activate a tool, alter its schema, or rewrite Pi's underlying tool registry. CLI restrictions still apply.

Profiles are not a sandbox. They filter the skill catalog and this package's automatic `skill-inject` messages, not explicit user pastes, manual `/skill:` requests, files accessible through other tools, or previous conversation text. A model switch does not erase chat history. Prompt changes can invalidate provider caches.

## Check

Run `bun test extensions/tests/model-profiles.test.ts`. With `pi` on PATH the tests capture requests with profiles active and off. They use `--coding` and CLI exclusions in an isolated agent directory and abort before dispatch.
