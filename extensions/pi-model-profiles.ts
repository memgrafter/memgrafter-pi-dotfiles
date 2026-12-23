/** Per-model instructions, skills and tools. See extensions/model-profiles.md. */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { getAgentDir, stripFrontmatter } from "@earendil-works/pi-coding-agent";
import type { BeforeAgentStartEvent, ExtensionAPI, ExtensionContext, Skill } from "@earendil-works/pi-coding-agent";

const ENTRY = "pi-model-profile";
const USAGE = "/profile [off | auto | set <name> | list | inspect | reload | help]";
function profileHelp(fallback?: string) {
	return [
		"/profile — Show the selection for the next prompt.",
		"/profile off — Use no model profile. Pi’s global settings, project instructions and CLI restrictions still apply.",
		`/profile auto — Clear the override. Use the model binding if it matches; otherwise ${fallback ? `use the default profile (${fallback})` : "use no profile (default unset)"}.`,
		"/profile set <name> — Select a named profile. Both set and off persist on this branch across resumes.",
		"/profile list — List available profiles.",
		"/profile inspect — Show instructions, tools and skills.",
		"/profile reload — Reread the profile files.",
	].join("\n");
}
const NAME = /^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/;
type Filter = { include?: string[]; exclude?: string[] };
type Profile = {
	name: string;
	idleCompact?: boolean;
	instructions: { path: string; content: string }[];
	skills: Filter & { inject?: string[] };
	tools: Filter & { descriptions?: Record<string, string> };
};
type Registry = { profiles: Map<string, Profile>; bindings: [string, string][]; fallback?: string };

function object(value: unknown, where: string, fields?: string[]): Record<string, unknown> {
	if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`${where}: expected an object`);
	for (const key of Object.keys(value)) {
		if (fields && !fields.includes(key)) throw new Error(`${where}: unknown field ${key}`);
	}
	return value as Record<string, unknown>;
}

function json(path: string, fields: string[]) {
	try {
		return object(JSON.parse(readFileSync(path, "utf8")), path, fields);
	} catch (error) {
		throw new Error(`${path}: ${error instanceof Error ? error.message : error}`);
	}
}

function strings(value: unknown, where: string): Record<string, string> {
	const data = object(value, where);
	for (const [key, text] of Object.entries(data)) {
		if (!key.trim() || typeof text !== "string" || !text.trim()) throw new Error(`${where}: expected nonempty names and strings`);
	}
	return data as Record<string, string>;
}

function filter(value: unknown, where: string, extra: "inject" | "descriptions") {
	const fields = object(value === undefined ? {} : value, where, ["include", "exclude", extra]);
	for (const [key, list] of Object.entries(fields)) {
		if (key === "descriptions") strings(list, where);
		else if (!Array.isArray(list) || list.some((s) => typeof s !== "string" || !s.trim())) {
			throw new Error(`${where}.${key}: expected a list of names`);
		}
	}
	return fields as Filter & { inject?: string[]; descriptions?: Record<string, string> };
}

/** Only '*' is special. Treat dots, plus signs and other model ID characters literally. */
function matches(pattern: string, name: string) {
	return new RegExp(`^${pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replaceAll("*", ".*")}$`).test(name);
}

export function allowed(filter: Filter, name: string) {
	return (filter.include ?? ["*"]).some((p) => matches(p, name)) && !filter.exclude?.some((p) => matches(p, name));
}

export function loadProfiles(root: string): Registry {
	const index = join(root, "profiles.json");
	const profiles = new Map<string, Profile>();
	if (!existsSync(index)) return { profiles, bindings: [] };
	const config = json(index, ["default", "bindings"]);
	const folder = join(root, "profiles");
	const pending = new Set<string>();
	function load(name: unknown): Profile {
		if (typeof name !== "string" || !NAME.test(name)) throw new Error(`Invalid profile name: ${String(name)}`);
		const loaded = profiles.get(name);
		if (loaded) return loaded;
		if (pending.has(name)) throw new Error(`Circular profile inheritance: ${[...pending, name].join(" -> ")}`);
		pending.add(name);
		const dir = join(folder, name);
		const raw = json(join(dir, "profile.json"), ["extends", "instructions", "skills", "tools", "idleCompact"]);
		if (raw.idleCompact !== undefined && typeof raw.idleCompact !== "boolean") {
			throw new Error(`${name}.idleCompact: expected a boolean`);
		}
		const parent = raw.extends === undefined ? undefined : load(raw.extends);
		const instructions = [...(parent?.instructions ?? [])];
		if (raw.instructions !== undefined) {
			if (typeof raw.instructions !== "string" || !NAME.test(raw.instructions)) throw new Error(`${name}: expected an instruction filename`);
			const path = join(dir, raw.instructions);
			instructions.push({ path, content: readFileSync(path, "utf8").trim() });
		}
		const skills = { ...parent?.skills, ...filter(raw.skills, `${name}.skills`, "inject") };
		const tools = { ...parent?.tools, ...filter(raw.tools, `${name}.tools`, "descriptions") };
		const profile = { name, instructions, skills, tools, idleCompact: raw.idleCompact ?? parent?.idleCompact };
		profiles.set(name, profile);
		pending.delete(name);
		return profile;
	}
	const bindings = Object.entries(strings(config.bindings === undefined ? {} : config.bindings, index));
	for (const [, name] of bindings) load(name);
	const fallback = config.default === undefined ? undefined : load(config.default).name;
	// Unbound profiles are available for manual selection.
	if (existsSync(folder)) {
		for (const name of readdirSync(folder)) {
			if (NAME.test(name) && existsSync(join(folder, name, "profile.json"))) load(name);
		}
	}
	return { profiles, bindings, fallback };
}

function selection(registry: Registry, model: string, override?: string) {
	const match = registry.bindings.find(([pattern]) => pattern === model)
		?? registry.bindings.find(([pattern]) => matches(pattern, model));
	const name = override ?? match?.[1] ?? registry.fallback;
	const source = override ? "manual" : match ? `binding ${match[0]}` : "configured default";
	return { profile: name ? registry.profiles.get(name) : undefined, status: name ? `${name} (${source})` : "unset (native Pi)" };
}

export function selectProfile(registry: Registry, model: string, override?: string) {
	return selection(registry, model, override).profile;
}

function profileText(profile: Profile, skills: Skill[], warn: (message: string) => void) {
	const parts = profile.instructions.map((file) => file.content);
	for (const name of new Set(profile.skills.inject)) {
		if (!allowed(profile.skills, name)) continue;
		const skill = skills.find((item) => item.name === name);
		if (!skill) {
			warn(`Cannot inject '${name}': skill not loaded`);
			continue;
		}
		try {
			const body = stripFrontmatter(readFileSync(skill.filePath, "utf8")).trim();
			parts.push(`<skill name="${name}" location="${skill.filePath}">\nReferences are relative to ${skill.baseDir}.\n\n${body}\n</skill>`);
		} catch (error) {
			warn(`Cannot inject '${name}': ${error}`);
		}
	}
	return parts.filter(Boolean).join("\n\n");
}

/** Keep an earlier extension's framing and trimming (notably --frag). Only replace
 * complete native sections it left intact, never text inside project instructions. */
function reframe(forced: string, original: string, updated: string) {
	if (forced.includes(original)) return forced.replace(original, () => updated);
	for (const key of ["tools", "rules", "skills"]) {
		const pattern = new RegExp(`^<${key}>\\n[\\s\\S]*?^</${key}>`, "m");
		const old = original.match(pattern)?.[0];
		const next = updated.match(pattern)?.[0] ?? "";
		if (old && old !== next) forced = forced.replace(old, () => next);
	}
	return forced;
}

function render(event: BeforeAgentStartEvent, profile: Profile, warn: (message: string) => void) {
	const opts = event.systemPromptOptions;
	const { selectedTools, skills, toolSnippets, forceSystemPrompt } = opts;
	// Use Pi's own live prompt renderer. Keep the underlying tool set and session
	// transcript unmodified so a restrictive profile cannot stick after resume.
	try {
		opts.forceSystemPrompt = undefined;
		const original = event.systemPrompt;
		opts.selectedTools = selectedTools.filter((name) => allowed(profile.tools, name));
		opts.skills = skills.filter((skill) => allowed(profile.skills, skill.name));
		opts.toolSnippets = { ...toolSnippets, ...profile.tools.descriptions };
		const updated = event.systemPrompt;
		const prompt = forceSystemPrompt === undefined ? updated : reframe(forceSystemPrompt, original, updated);
		const text = profileText(profile, opts.skills, warn);
		if (!text) return prompt;
		const block = `<model_profile>\n${text}\n</model_profile>`;
		const project = prompt.indexOf("<project_context>\n");
		return project < 0 ? `${prompt}\n\n${block}` : `${prompt.slice(0, project)}${block}\n\n${prompt.slice(project)}`;
	} finally {
		Object.assign(opts, { selectedTools, skills, toolSnippets, forceSystemPrompt });
	}
}

// A broken file on first load must not silently grant the full tool set.
const INVALID: Profile = { name: "(configuration error)", instructions: [], tools: { include: [] }, skills: { include: [] } };

function modelKey(ctx: ExtensionContext) {
	return ctx.model ? `${ctx.model.provider}/${ctx.model.id}` : "(no model)";
}

export default function modelProfiles(pi: ExtensionAPI) {
	let registry: Registry = { profiles: new Map(), bindings: [] };
	// Stored strings are always names (including "off"). Null means auto, false bypasses profiles.
	let override: string | false | undefined;
	let current: Profile | undefined;
	let error: string | undefined;
	let loaded = false;
	const warned = new Set<string>();

	function resolve(ctx: ExtensionContext) {
		if (override === false) return { profile: undefined, status: "profiles off (native Pi)" };
		if (!loaded || (override && !registry.profiles.has(override))) return { profile: INVALID, status: INVALID.name };
		return selection(registry, modelKey(ctx), override);
	}

	function notify(ctx: ExtensionContext, text: string, level: "info" | "error" | "warning" = "info") {
		if (ctx.hasUI) ctx.ui.notify(text, level);
		else console.error(text);
	}

	function reload(ctx: ExtensionContext) {
		try {
			const next = loadProfiles(getAgentDir());
			if (override && !next.profiles.has(override)) throw new Error(`Missing session profile '${override}'. Use /profile auto.`);
			registry = next;
			loaded = true;
			error = undefined;
			warned.clear();
			return true;
		} catch (reason) {
			error = `Profiles: ${reason instanceof Error ? reason.message : reason}`;
			const effect = loaded ? "Keeping the previous configuration." : "Tools and skills disabled. Fix the configuration and run /profile reload.";
			notify(ctx, `${error}\n${override === false ? "Profiles remain off." : effect}`, "error");
			return false;
		}
	}

	function restore(ctx: ExtensionContext) {
		override = undefined;
		for (const entry of ctx.sessionManager.getBranch()) {
			if (entry.type === "custom" && entry.customType === ENTRY) {
				override = typeof entry.data === "string" || entry.data === false ? entry.data : undefined;
			}
		}
	}

	pi.on("session_start", (_event, ctx) => {
		current = undefined;
		restore(ctx);
		reload(ctx);
	});
	pi.on("session_tree", (_event, ctx) => restore(ctx));

	// Resolve at timer checks, not from the last prompt: /profile can change while idle.
	pi.events.on("pi-idle-compact:check", (data) => {
		const { ctx, veto } = data as { ctx: ExtensionContext; veto: () => void };
		if (resolve(ctx).profile?.idleCompact === false) veto();
	});

	// Resolve on every prompt, including the first prompt after model changes,
	// compaction, /reload or a restored session. Keep one policy for the run.
	pi.on("before_agent_start", (event, ctx) => {
		current = resolve(ctx).profile;
		if (!current) return;
		return { systemPrompt: render(event, current, (message) => {
			if (warned.has(message)) return;
			warned.add(message);
			notify(ctx, `Profiles: ${message}`, "warning");
		}) };
	});

	pi.on("context_with_system", (event) => {
		const profile = current;
		if (!profile) return;
		const messages: typeof event.messages = [];
		for (const message of event.messages) {
			if (message.role === "system" && message.toolsAdded) {
				const toolsAdded = message.toolsAdded.filter((tool) => allowed(profile.tools, tool.name)).map((tool) => {
					const description = profile.tools.descriptions?.[tool.name];
					return typeof description === "string" ? { ...tool, description } : tool;
				});
				messages.push({ ...message, toolsAdded });
			} else if (message.role === "custom" && message.customType === "skill-inject" && typeof message.content === "string") {
				// Project old and new automatic injections without editing user messages.
				const blocks = message.content.split(/\n\n(?=<skill name=")/).filter((block) => {
					const name = block.match(/^<skill name="([^"]+)"/)?.[1];
					return name && allowed(profile.skills, name) && !profile.skills.inject?.includes(name);
				});
				if (blocks.length) messages.push({ ...message, content: blocks.join("\n\n") });
			} else messages.push(message);
		}
		return { messages };
	});

	pi.on("tool_call", (event) => {
		if (current && !allowed(current.tools, event.toolName)) {
			return { block: true, reason: `Tool '${event.toolName}' is disabled by profile '${current.name}'.` };
		}
	});

	pi.registerCommand("profile", {
		description: `Model profile: ${USAGE}`,
		handler: async (args, ctx) => {
			const cmd = args.trim();
			if (cmd === "help") return notify(ctx, profileHelp(registry.fallback));
			if (cmd === "list") {
				notify(ctx, [...registry.profiles.keys()].sort().join(", ") || "No profiles configured. See profiles.json in your Pi agent directory.");
				return;
			}
			if (cmd === "auto" || cmd === "off" || cmd.startsWith("set ")) {
				const next = cmd === "auto" ? undefined : cmd === "off" ? false : cmd.slice(4).trim();
				if (next && !registry.profiles.has(next)) return notify(ctx, `Unknown profile: ${next}`, "error");
				pi.appendEntry(ENTRY, next ?? null);
				override = next;
				if (cmd === "auto" && error && !reload(ctx)) return;
			} else if (cmd === "reload") {
				if (!reload(ctx)) return;
			} else if (cmd && cmd !== "inspect") {
				return notify(ctx, `Usage: ${USAGE}`, "error");
			}
			const { profile, status } = resolve(ctx);
			const lines = [`${modelKey(ctx)} → ${status}`];
			if (!cmd) lines.push("Use /profile help for commands.");
			if (error) lines.push(error);
			if (cmd === "inspect") {
				const opts = ctx.getSystemPromptOptions?.();
				const tools = pi.getActiveTools().filter((name) => allowed(profile?.tools ?? {}, name));
				const skills = opts?.skills?.filter((s) => allowed(profile?.skills ?? {}, s.name));
				const advertised = tools.includes("read") || tools.includes("bash")
					? skills?.filter((s) => !s.disableModelInvocation).map((s) => s.name) : [];
				const injected = new Set(profile?.skills.inject?.filter((name) => skills?.some((s) => s.name === name)));
				lines.push(`Idle compaction: ${profile?.idleCompact === false ? "disabled by profile" : "use Pi idle settings"}`,
					`Instructions: ${profile?.instructions.map((f) => f.path).join(", ") || "(no profile files)"}`,
					`Tools: ${tools.join(", ") || "(none)"}`,
					`Skills: ${advertised ? advertised.join(", ") || "(none)" : "registry unavailable"}`,
					`Inject: ${[...injected].join(", ") || "(none)"}`);
				for (const [name, description] of Object.entries(profile?.tools.descriptions ?? {})) {
					if (tools.includes(name)) lines.push(`${name}: ${description}`);
				}
			}
			notify(ctx, lines.join("\n"));
		},
	});
}
