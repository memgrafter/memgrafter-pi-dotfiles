import { afterEach, expect, mock, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import "../pi-coding-agent.mock.ts";
import { handoffPrompt } from "../../pi-compaction-modes/handoff.ts";

const { default: register, COMPACTION_MODES } = await import("../../pi-compaction-modes.ts");

const session = "019ff639-d80d-7ed3-bd55-186a7249d4bb";
const entry = "d31a7f68";
const originalEnv = { ...process.env };
let home: string;

afterEach(() => {
	for (const key of ["HOME", "PATH", "TICKETS_DIR", "TK_QUEUE_URL"]) {
		if (originalEnv[key] === undefined) delete process.env[key];
		else process.env[key] = originalEnv[key];
	}
	rmSync(home, { recursive: true, force: true });
});

function fixture(script = "echo test-ab12") {
	home = realpathSync(mkdtempSync(join(tmpdir(), "pi-handoff-")));
	const project = join(home, "project");
	const cwd = join(project, "src");
	mkdirSync(cwd, { recursive: true });
	mkdirSync(join(home, ".tickets"));
	process.env.HOME = home;
	process.env.PATH = home; // Never fall through to the installed tk.
	delete process.env.TICKETS_DIR;
	process.env.TK_QUEUE_URL = "https://queue.invalid";
	writeFileSync(join(home, "tk"), `#!/bin/sh
printf '%s\\n' "$PWD" "$@" >> "$HOME/call"
printf '%s' "\${TICKETS_DIR-unset}" > "$HOME/override"
if [ "\${TK_QUEUE_URL+x}" = x ]; then exit 2; fi
${script}
`, { mode: 0o755 });

	const handlers: Record<string, Function> = {};
	const notify = mock(() => {});
	const ctx = { cwd, ui: { notify }, sessionManager: { getSessionId: () => session } };
	const prompt = Promise.withResolvers<string>();
	register({
		on: (name: string, fn: Function) => { handlers[name] = fn; },
		sendUserMessage: prompt.resolve,
	} as any);
	handlers.session_start({}, ctx);
	const compact = (mode?: string, summary = "summary") => handlers.session_compact({
		compactionEntry: Object.freeze({ id: entry, summary, details: mode ? { mode } : undefined }),
	}, ctx);
	return { compact, notify, project, cwd, call: join(home, "call"), handlers, ctx, prompt: prompt.promise };
}

test("the summary turn and compaction preparation leave the archive untouched", async () => {
	const { handlers, ctx, call, prompt } = fixture();
	mkdirSync(join(ctx.cwd, ".pi"));
	writeFileSync(join(ctx.cwd, ".pi/settings.json"), JSON.stringify({ "pi-compaction-modes": { mode: "vanilla" } }));
	const mode = "cached-handoff-tooltraces";
	expect(await handlers.session_before_compact({ customInstructions: mode }, ctx)).toEqual({ cancel: true });
	expect(await prompt).toBe(handoffPrompt(mode));
	handlers.message_end({ message: { role: "assistant", content: "Saved text" } });
	const { compaction } = await handlers.session_before_compact({
		branchEntries: [],
		preparation: { tokensBefore: 100, fileOps: { read: new Set(["a.ts"]), written: new Set(), edited: new Set() } },
	}, ctx);
	expect(compaction.details.mode).toBe(mode);
	expect(compaction.summary).toBe("Saved text\n\n<read-files>\na.ts\n</read-files>\n\n# Programmatic\n\n## Ordered Tool Trace\n- none detected");
	expect(existsSync(call)).toBe(false);
});

for (const mode of ["programmatic", "cached-agentic-tooltraces", "cached-summary-tooltraces", "cached-handoff-tooltraces"]) {
	for (const previousCompaction of [false, true]) {
		test(`${mode} traces only the current segment (${previousCompaction ? "repeat" : "first"} compaction)`, async () => {
			const { handlers, ctx, prompt } = fixture();
			const toolEntry = (id: string) => ({
				id, type: "message", message: {
					role: "assistant", content: [{ type: "toolCall", name: "read", arguments: { path: `${id}.ts` } }],
				},
			});
			const compactionEntry = (id: string) => ({
				id, type: "compaction", firstKeptEntryId: "retained",
				summary: "## Ordered Tool Trace\n- read historical.ts",
				details: { programmatic: { toolCalls: ["read historical.ts"] } },
			});
			const branchEntries = [
				...(previousCompaction ? [toolEntry("historical"), compactionEntry("earlier"), toolEntry("retained"), compactionEntry("latest")] : []),
				toolEntry("current-a"), toolEntry("current-b"),
			];
			const preparation = {
				tokensBefore: 100,
				fileOps: { read: new Set(), written: new Set(), edited: new Set() },
				messagesToSummarize: [toolEntry("historical").message], turnPrefixMessages: [],
			};
			if (mode !== "programmatic") {
				expect(await handlers.session_before_compact({ customInstructions: mode }, ctx)).toEqual({ cancel: true });
				await prompt;
				handlers.message_end({ message: { role: "assistant", content: "Current state" } });
			}
			const { compaction } = await handlers.session_before_compact({ customInstructions: mode, branchEntries, preparation }, ctx);
			const trace = compaction.summary.split("## Ordered Tool Trace\n")[1];
			expect(trace).toBe("- read current-a.ts\n- read current-b.ts");
		});
	}

	test(`${mode} does not reuse a previous trace when the current segment has no tools`, async () => {
		const { handlers, ctx, prompt } = fixture();
		if (mode !== "programmatic") {
			await handlers.session_before_compact({ customInstructions: mode }, ctx);
			await prompt;
			handlers.message_end({ message: { role: "assistant", content: "Current state" } });
		}
		const { compaction } = await handlers.session_before_compact({
			customInstructions: mode,
			branchEntries: [{ id: "previous", type: "compaction", summary: "## Ordered Tool Trace\n- read old.ts" }],
			preparation: { tokensBefore: 100, fileOps: { read: new Set(), written: new Set(), edited: new Set() } },
		}, ctx);
		expect(compaction.summary.split("## Ordered Tool Trace\n")[1]).toBe("- none detected");
	});
}

for (const mode of ["cached-handoff", "cached-handoff-tooltraces"]) {
	test(`${mode} sends the complete saved entry to tk from ctx.cwd`, async () => {
		const { compact, notify, cwd, project, call } = fixture('/bin/cat > "$HOME/body"\necho test-ab12');
		mkdirSync(join(project, ".tickets"));
		mkdirSync(join(cwd, ".git"));
		const summary = "  $(echo 'π')\r\n" + "x".repeat(200_000) +
			"\n<read-files>\na.ts\n</read-files>" + (mode.endsWith("tooltraces") ? "\n## Ordered Tool Trace\n- read a.ts\n\n" : "  ");
		await compact(mode, summary);
		expect(readFileSync(join(home, "body"), "utf8")).toBe(summary);
		expect(readFileSync(call, "utf8").trimEnd().split("\n")).toEqual([
			cwd, "create", `Pi handoff 019ff639 (${entry})`, "--stdin", "--status", "closed", "-t", "handoff", "-p", "3",
			"--external-ref", `pi:${session}:${entry}`, "--tags", "pi,pi-019ff639",
		]);
		expect(notify).toHaveBeenCalledWith(expect.stringContaining("test-ab12"), "info");
	});
}

test("only exact handoff modes on the completed entry qualify", async () => {
	const { compact, notify, call } = fixture();
	for (const mode of [...COMPACTION_MODES, "cached-handoff-extra", undefined]) {
		if (mode !== "cached-handoff" && mode !== "cached-handoff-tooltraces") await compact(mode);
	}
	expect(existsSync(call)).toBe(false);
	expect(notify).not.toHaveBeenCalled();
});

test("tk can initialize a store in cwd when only the home queue exists", async () => {
	const { compact, notify, cwd, call } = fixture('test ! -e .tickets && /bin/mkdir .tickets && echo src-ab12');
	await compact("cached-handoff");
	expect(readFileSync(call, "utf8").split("\n")[0]).toBe(cwd);
	expect(readFileSync(join(home, "override"), "utf8")).toBe("unset");
	expect(existsSync(join(cwd, ".tickets"))).toBe(true);
	expect(notify).toHaveBeenCalledWith(expect.stringContaining("src-ab12"), "info");
});

test("an empty TICKETS_DIR is unset only for tk", async () => {
	const { compact } = fixture();
	process.env.TICKETS_DIR = "";
	await compact("cached-handoff");
	expect(readFileSync(join(home, "override"), "utf8")).toBe("unset");
	expect(process.env.TICKETS_DIR).toBe("");
});

test("tk receives a relative TICKETS_DIR unchanged and no queue URL", async () => {
	const { compact, notify, cwd, call } = fixture();
	process.env.TICKETS_DIR = "../custom store";
	await compact("cached-handoff");
	expect(readFileSync(call, "utf8").split("\n")[0]).toBe(cwd);
	expect(readFileSync(join(home, "override"), "utf8")).toBe("../custom store");
	expect(process.env.TK_QUEUE_URL).toBe("https://queue.invalid");
	expect(notify).toHaveBeenCalledWith(expect.stringContaining("test-ab12"), "info");
});

test("tk refusal at home only warns", async () => {
	const { compact, notify, ctx } = fixture('echo "private" >&2; exit 1');
	ctx.cwd = home;
	await compact("cached-handoff");
	expect(notify).toHaveBeenCalledWith(expect.not.stringContaining("private"), "warning");
});

for (const kind of ["absolute", "relative", "symlink"]) {
	test(`reject a ${kind} TICKETS_DIR pointing to the reserved home queue`, async () => {
		const { compact, notify, cwd, call } = fixture();
		const queue = join(home, ".tickets");
		if (kind === "symlink") symlinkSync(queue, join(cwd, "alias"));
		process.env.TICKETS_DIR = kind === "absolute" ? queue : kind === "relative" ? "../../.tickets" : "alias";
		await compact("cached-handoff");
		expect(existsSync(call)).toBe(false);
		expect(notify).toHaveBeenCalledWith(expect.stringContaining("reserved home queue"), "warning");
	});
}

for (const id of ["日本-ab12", "café-ab12", "🚀-ab12", "a b-ab12"]) {
	test(`show a generated ticket ID with a safe prefix (${id})`, async () => {
		const { compact, notify } = fixture(`echo '${id}'`);
		await compact("cached-handoff");
		expect(notify).toHaveBeenCalledWith(`Archived Pi handoff in ticket ${id}.`, "info");
	});
}

for (const [reason, script, body] of [
	["early exit", "echo private >&2; exit 1", "private".repeat(100_000)],
	["nonzero exit", "/bin/cat >&2; exit 2", "private"],
	["invalid ID", "echo 'private output'", "private"],
	["tab", "echo 'private\ttext-ab12'", "private"],
	["line separator", "echo 'private\u2028text-ab12'", "private"],
	["escape sequence", "echo 'private\x1b[31m-ab12'", "private"],
	["C1 control", "echo 'private\u009b-ab12'", "private"],
	["direction override", "echo 'private\u202e-ab12'", "private"],
	["multiple lines", "echo private; echo src-ab12", "private"],
	["excess output", "/bin/cat; echo test-ab12", " ".repeat(20_000)],
	["timeout", "exec /bin/sleep 10", "private"],
]) {
	test(`tk ${reason} only warns`, async () => {
		const { compact, notify } = fixture(script);
		await compact("cached-handoff", body);
		expect(notify).toHaveBeenCalledTimes(1);
		expect(notify).toHaveBeenCalledWith(expect.not.stringContaining("private"), "warning");
	});
}

test("missing tk only warns", async () => {
	const { compact, notify } = fixture();
	rmSync(join(home, "tk"));
	await compact("cached-handoff");
	expect(notify).toHaveBeenCalledWith(expect.stringContaining("tk"), "warning");
});
