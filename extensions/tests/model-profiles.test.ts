import { afterEach, expect, test } from "bun:test";
import { EventEmitter } from "node:events";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { getAgentDir } from "./pi-coding-agent.mock.ts";

let root: string;
getAgentDir.mockImplementation(() => root);
const { default: register, loadProfiles, selectProfile, allowed } = await import("../pi-model-profiles.ts");
const { default: registerIdle } = await import("../pi-idle-compact.ts");
const folders: string[] = [];
afterEach(() => {
	for (const dir of folders.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function file(name: string, value: unknown) {
	const path = join(root, name);
	mkdirSync(join(path, ".."), { recursive: true });
	writeFileSync(path, typeof value === "string" ? value : JSON.stringify(value));
	return path;
}

function fixture() {
	const dir = mkdtempSync(join(tmpdir(), "model-profiles-"));
	folders.push(dir);
	root = join(dir, "agent");
	file("profiles.json", { default: "base", bindings: { "mock/*": "base", "mock/fast.1": "fast" } });
	file("profiles/base/profile.json", { instructions: "AGENTS.md", tools: { exclude: ["mcp__*"] } });
	file("profiles/base/AGENTS.md", "BASE_POLICY");
	file("profiles/fast/profile.json", {
		extends: "base", instructions: "AGENTS.md",
		skills: { exclude: ["beta"], inject: ["alpha", "alpha", "beta"] },
		tools: { include: ["read", "edit", "mcp__*"], descriptions: { read: "CUSTOM_READ" } },
	});
	file("profiles/fast/AGENTS.md", "FAST_POLICY");
	const skills = ["alpha", "beta"].map((name) => ({
		name, baseDir: join(root, "skills", name),
		filePath: file(`skills/${name}/SKILL.md`, `---\nname: ${name}\ndescription: desc-${name}\n---\nBODY_${name}`),
	}));
	return { dir, skills };
}

test("exact provider/model precedes globs, explicit selection wins, filters inherit", () => {
	fixture();
	const registry = loadProfiles(root);
	const fast = selectProfile(registry, "mock/fast.1")!;
	expect(fast.instructions.map((f) => f.content)).toEqual(["BASE_POLICY", "FAST_POLICY"]);
	expect(selectProfile(registry, "mock/fast.1", "base")?.name).toBe("base");
	expect(selectProfile(registry, "different/fast.1")?.name).toBe("base");
	expect(allowed(fast.tools, "mcp__read")).toBe(false);
	expect(allowed(fast.tools, "read")).toBe(true);
	expect(allowed({ include: ["fast.1*"] }, "fastX1")).toBe(false);
	expect(allowed({ include: [] }, "read")).toBe(false);
});

test("invalid inheritance, paths and misspelled filters are rejected", () => {
	fixture();
	for (const bad of [{ extends: "fast" }, { extends: "../x" }, { instructions: "../bad.md" }, { idleCompact: "false" },
		{ tools: { exlude: ["read"] } }, { skills: { inject: "alpha" } }, { tools: { descriptions: { read: 123 } } }]) {
		file("profiles/base/profile.json", bad);
		expect(() => loadProfiles(root)).toThrow();
	}
});

function runtime(invalid = false) {
	const { skills } = fixture();
	if (invalid) file("profiles.json", { default: "missing" });
	const entries: any[] = [], notices: string[] = [];
	const handlers: Record<string, Function> = {};
	const ctx = {
		model: { provider: "mock", id: "fast.1" }, hasUI: true,
		ui: { notify: (line: string) => notices.push(line) }, sessionManager: { getBranch: () => entries },
		getSystemPromptOptions: () => ({ skills }),
	};
	const events = new EventEmitter();
	register({
		events,
		on: (name: string, cb: Function) => { handlers[name] = cb; },
		registerCommand: (name: string, command: any) => { handlers[name] = command.handler; },
		appendEntry: (customType: string, data: unknown) => entries.push({ type: "custom", customType, data }),
		getActiveTools: () => ["read", "bash"],
	} as any);
	const options = { selectedTools: ["read", "bash"], skills, toolSnippets: {}, forceSystemPrompt: undefined };
	const prompt = () => handlers.before_agent_start({
		systemPromptOptions: options,
		get systemPrompt() { return `${options.selectedTools} ${options.skills.map((s) => s.name)} PROJECT`; },
	}, ctx)?.systemPrompt;
	handlers.session_start({}, ctx);
	return { handlers, prompt, ctx, entries, events, notices, command: (s: string) => handlers.profile(s, ctx) };
}

test("profile disables only idle compaction, including a timer armed before switching", async () => {
	const { command, ctx, events, notices } = runtime();
	file("profiles/fast/profile.json", { extends: "base", idleCompact: false });
	file("profiles/child/profile.json", { extends: "fast" });
	file(".pi/settings.json", {
		"pi-idle-compact": { enabled: true, idleSeconds: 1, minTokens: 10, mode: "cached-handoff-tooltraces" },
		compaction: { keepRecentTokens: 5 },
	});
	const idle: Record<string, Function> = {};
	registerIdle({ events, on: (name: string, fn: Function) => { idle[name] = fn; } } as any);
	const modes: string[] = [];
	const session = { ...ctx, cwd: root, isIdle: () => true, hasPendingMessages: () => false,
		getContextUsage: () => ({ tokens: 100 }), sessionManager: { getLeafEntry: () => undefined },
		compact: ({ customInstructions }: { customInstructions: string }) => modes.push(customInstructions) };
	await command("reload");
	await command("inspect");
	expect(notices.at(-1)).toContain("Idle compaction: disabled by profile");
	idle.agent_settled({}, session);
	await command("set base");
	await Bun.sleep(1100);
	expect(modes).toEqual([]);
	idle.agent_settled({}, session);
	await command("set child");
	await Bun.sleep(1100);
	expect(modes).toEqual([]);
	await command("off");
	idle.agent_settled({}, session);
	await Bun.sleep(1100);
	expect(modes).toEqual(["cached-handoff-tooltraces"]);
}, 6000);

test("switching, compaction, session restore and atomic reload leave no stale profile", async () => {
	const { handlers, prompt, ctx, entries, notices, command } = runtime();
	const first = prompt();
	expect(first).toContain("FAST_POLICY");
	expect(first.match(/BODY_alpha/g)).toHaveLength(1);
	expect(first).not.toContain("beta");
	expect(prompt()).toBe(first);
	ctx.model.id = "slow";
	expect(prompt()).toContain("read,bash alpha,beta PROJECT");
	expect(prompt()).not.toContain("FAST_POLICY");
	await command("set fast");
	handlers.session_start({ reason: "resume" }, ctx);
	expect(prompt()).toBe(first);
	await command("inspect");
	expect(notices.at(-1)).toContain("Tools: read\n");
	await command("set unknown");
	expect(prompt()).toBe(first);
	await command("auto");
	expect(prompt()).not.toContain("FAST_POLICY");
	entries.pop();
	handlers.session_tree({}, ctx);
	expect(prompt()).toBe(first);
	file("profiles.json", "{");
	await command("reload");
	expect(notices.at(-1)).toContain("profiles.json");
	expect(prompt()).toBe(first);
	file("profiles.json", { default: "base" });
	file("profiles/fast/AGENTS.md", "RELOADED");
	await command("reload");
	expect(prompt()).toContain("RELOADED");
});

test("exclude direct and nested calls and historical auto-injections without modifying history", () => {
	const { handlers, prompt } = runtime();
	prompt();
	const messages = [
		{ role: "system", toolsAdded: [{ name: "read" }, { name: "bash" }] },
		{ role: "custom", customType: "skill-inject", content: '<skill name="beta">body</skill>\n\n<skill name="alpha">duplicate</skill>' },
		{ role: "user", content: "beta" },
	];
	const result = handlers.context_with_system({ messages });
	expect(result.messages).toEqual([{ role: "system", toolsAdded: [{ name: "read", description: "CUSTOM_READ" }] }, messages[2]]);
	expect(messages[0].toolsAdded).toHaveLength(2);
	expect(handlers.tool_call({ toolName: "bash" }).block).toBe(true);
	expect(handlers.tool_call({ toolName: "mcp__read", parentToolCallId: "test" }).block).toBe(true);
	expect(handlers.tool_call({ toolName: "read" })).toBeUndefined();
});

test("a bad initial profile blocks calls unless explicitly bypassed", async () => {
	const { prompt, handlers, command, notices, ctx } = runtime(true);
	expect(notices[0]).toContain("Tools and skills disabled");
	prompt();
	expect(handlers.tool_call({ toolName: "read" }).block).toBe(true);
	await command("off");
	handlers.session_start({ reason: "resume" }, ctx);
	expect(notices.at(-1)).toContain("Profiles remain off");
	expect(prompt()).toBeUndefined();
	await command("auto");
	prompt();
	expect(handlers.tool_call({ toolName: "read" }).block).toBe(true);
	file("profiles.json", { default: "fast" });
	await command("reload");
	expect(prompt()).toContain("FAST_POLICY");
	expect(handlers.tool_call({ toolName: "read" })).toBeUndefined();
});

test("off bypasses profiles on this branch across resume, model changes and reload", async () => {
	const { handlers, ctx, prompt, command, entries, notices } = runtime();
	expect(prompt()).toContain("FAST_POLICY");
	await command("off");
	expect(notices.at(-1)).toContain("profiles off");
	expect(prompt()).toBeUndefined();
	handlers.session_start({ reason: "resume" }, ctx);
	ctx.model.id = "slow";
	await command("reload");
	expect(prompt()).toBeUndefined();
	expect(handlers.context_with_system({ messages: [{ role: "system", toolsAdded: [{ name: "read" }] }] })).toBeUndefined();
	expect(handlers.tool_call({ toolName: "mcp__read" })).toBeUndefined();
	await command("auto");
	expect(entries.at(-1).data).toBeNull();
	expect(prompt()).toContain("BASE_POLICY");
	entries.pop();
	handlers.session_tree({}, ctx);
	expect(prompt()).toBeUndefined();
	entries.pop();
	handlers.session_tree({}, ctx);
	expect(prompt()).toContain("BASE_POLICY");
});

test("status explains selection and legacy 'off' names stay distinct from bypass", async () => {
	const { handlers, ctx, prompt, command, entries, notices } = runtime();
	file("profiles/off/profile.json", { extends: "fast" });
	await command("reload");
	await command("");
	expect(notices.at(-1)).toContain("binding mock/fast.1");
	expect(notices.at(-1)).toContain("/profile help");
	ctx.model.id = "slow";
	await command("");
	expect(notices.at(-1)).toContain("binding mock/*");
	ctx.model.provider = "other";
	await command("");
	expect(notices.at(-1)).toContain("configured default");
	await command("help");
	expect(notices.at(-1)).toContain("/profile off — Use no model profile");
	expect(notices.at(-1)).toContain("Pi’s global settings");
	expect(notices.at(-1)).toContain("/profile auto");
	expect(notices.at(-1)).toContain("default profile (base)");
	expect(entries).toHaveLength(0);
	await command("off");
	await command("set off");
	expect(entries.at(-1).data).toBe("off");
	handlers.session_start({ reason: "resume" }, ctx);
	await command("");
	expect(notices.at(-1)).toContain("off (manual)");
	expect(prompt()).toContain("FAST_POLICY");
	await command("auto");
	handlers.session_start({ reason: "resume" }, ctx);
	expect(prompt()).not.toContain("FAST_POLICY");
});

test("no profiles.json leaves Pi unchanged", async () => {
	const { handlers, ctx, prompt, command, notices } = runtime();
	root = join(root, "unconfigured");
	handlers.session_start({}, ctx);
	await command("");
	expect(notices.at(-1)).toContain("unset (native Pi)");
	await command("help");
	expect(notices.at(-1)).toContain("no profile (default unset)");
	expect(prompt()).toBeUndefined();
	expect(handlers.context_with_system({ messages: [] })).toBeUndefined();
	expect(handlers.tool_call({ toolName: "bash" })).toBeUndefined();
});

// Abort before dispatch. Only a dummy loopback endpoint is configured, never a real model.
function captureRequest(off: boolean) {
	const { dir } = fixture();
	file("AGENTS.md", "GLOBAL_POLICY");
	file("../AGENTS.md", "PROJECT_POLICY");
	file("settings.json", { retry: { enabled: false } });
	file("models.json", { providers: { mock: { baseUrl: "http://127.0.0.1:1/v1", api: "openai-completions", apiKey: "dummy", models: [{ id: "fast.1", name: "Test" }] } } });
	const probe = file("capture.ts", `export default function(pi) {
		if (${off}) pi.on('session_start', () => { pi.appendEntry('pi-model-profile', false); });
		pi.on('before_agent_start', () => ({ message: { customType: 'skill-inject', display: false,
			content: '<skill name="beta" location="fixture">INJECTED_BETA</skill>' } }));
		pi.on('before_provider_request', (e, ctx) => {
			console.log('CAPTURE ' + JSON.stringify(e.payload)); ctx.abort();
		});
	}`);
	const extension = (name: string) => resolve(import.meta.dir, "..", name);
	const run = spawnSync("pi", ["--offline", "--no-mcp", "--no-extensions", "--no-session", "--agent-dir", root,
		"--approve", "--model", "mock/fast.1", "--print", "-e", extension("flexible-role-agent.ts"),
		"-e", probe, "-e", extension("pi-model-profiles.ts"), "--coding", "--no-skills", "--skill", join(root, "skills"),
		"--exclude-tools", "edit", "test"], { cwd: dir, encoding: "utf8", timeout: 12000 });
	const capture = run.stdout.split("\n").find((line) => line.startsWith("CAPTURE "));
	if (!capture) throw new Error(`No request captured: ${run.error ?? run.stderr}`);
	return JSON.parse(capture.slice(8));
}

test.skipIf(!Bun.which("pi"))("installed Pi: actual provider payload respects --coding, project, CLI exclusions and skills", () => {
	const { tools, messages } = captureRequest(false);
	expect(tools.map((t: any) => t.function.name)).toEqual(["read"]);
	expect(tools[0].function.description).toBe("CUSTOM_READ");
	expect(JSON.stringify(messages)).not.toContain("INJECTED_BETA");
	const text = messages[0].content;
	for (const phrase of ["flexible-role agent", "BASE_POLICY", "FAST_POLICY", "GLOBAL_POLICY", "PROJECT_POLICY", "BODY_alpha", "desc-alpha"]) expect(text).toContain(phrase);
	for (const phrase of ["desc-beta", "BODY_beta", "- bash:", "- edit:"]) expect(text).not.toContain(phrase);
}, 15000);

test.skipIf(!Bun.which("pi"))("installed Pi: off preserves native instructions, skills and CLI restrictions", () => {
	const { tools, messages } = captureRequest(true);
	const names = tools.map((t: any) => t.function.name);
	expect(names).toContain("bash");
	expect(names).not.toContain("edit");
	expect(JSON.stringify(tools)).not.toContain("CUSTOM_READ");
	expect(JSON.stringify(messages)).toContain("INJECTED_BETA");
	const text = messages[0].content;
	for (const phrase of ["flexible-role agent", "GLOBAL_POLICY", "PROJECT_POLICY", "desc-beta"]) expect(text).toContain(phrase);
	for (const phrase of ["BASE_POLICY", "FAST_POLICY", "BODY_alpha", "- edit:"]) expect(text).not.toContain(phrase);
}, 15000);
