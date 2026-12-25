import { execFile } from "node:child_process";
import { realpathSync } from "node:fs";
import { homedir } from "node:os";
import { resolve } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export const HANDOFF_MODES = ["cached-handoff", "cached-handoff-tooltraces"] as const;
const SESSION_PREFIX_LENGTH = 8;
const TK_TIMEOUT_MS = 3_000;
const TK_MAX_OUTPUT_BYTES = 8 * 1024;
const HANDOFF_MESSAGE =
	"Write a handoff message for a new agent to continue the session. Ensure the handoff is standalone and contains all details necessary to continue where we left off. Budget: 2000 tokens. do not use tools, do not do any work.";

function isHandoffMode(mode: unknown): boolean {
	return HANDOFF_MODES.some((name) => name === mode);
}

export function handoffPrompt(mode: string): string | undefined {
	return isHandoffMode(mode) ? HANDOFF_MESSAGE : undefined;
}

// tk skips the home queue during discovery, but an explicit TICKETS_DIR bypasses that check.
function targetsHomeQueue(cwd: string, override: string): boolean {
	const queue = resolve(process.env.HOME || homedir(), ".tickets");
	const target = resolve(cwd, override);
	if (target === queue) return true;
	try {
		return realpathSync.native(target) === realpathSync.native(queue);
	} catch {
		// Either directory may not exist yet.
		return false;
	}
}

function createHandoffTicket(cwd: string, session: string, entry: string, summary: string): Promise<string> {
	const prefix = session.slice(0, SESSION_PREFIX_LENGTH);
	const args = [
		"create", `Pi handoff ${prefix} (${entry})`, "--stdin", "--status", "closed", "-t", "handoff", "-p", "3",
		"--external-ref", `pi:${session}:${entry}`, "--tags", `pi,pi-${prefix}`,
	];
	const env = { ...process.env };
	if (env.TICKETS_DIR === "") delete env.TICKETS_DIR;
	delete env.TK_QUEUE_URL;

	return new Promise((resolve, reject) => {
		const options = { cwd, env, timeout: TK_TIMEOUT_MS, killSignal: "SIGKILL", maxBuffer: TK_MAX_OUTPUT_BYTES } as const;
		const child = execFile("tk", args, options, (error, stdout) => {
			// Never echo stderr or the command in Pi. They may contain private session content.
			if (error) {
				reject(new Error(error.killed ? "tk timed out" : `tk failed (${error.code ?? error.signal})`));
				return;
			}
			// tk uses characters from the working directory and a four-character random suffix.
			const id = stdout.replace(/\r?\n$/, "");
			if (/^(?:[^\s\p{Cc}\p{Cf}/]| )+-[a-z0-9]{4}$/u.test(id)) resolve(id);
			else reject(new Error("tk returned no valid ticket ID"));
		});
		// An incompatible tk can exit before reading the summary.
		child.stdin?.on("error", () => reject(new Error("tk closed stdin early")));
		child.stdin?.end(summary);
	});
}

export function registerHandoffArchive(pi: ExtensionAPI) {
	pi.on("session_compact", async ({ compactionEntry }, ctx) => {
		const details = compactionEntry?.details as { mode?: unknown } | undefined;
		if (!isHandoffMode(details?.mode)) return;

		try {
			if (process.env.TICKETS_DIR && targetsHomeQueue(ctx.cwd, process.env.TICKETS_DIR)) {
				ctx.ui.notify("Could not archive Pi handoff. TICKETS_DIR points to the reserved home queue.", "warning");
				return;
			}
			const { id: entry, summary } = compactionEntry;
			const id = await createHandoffTicket(ctx.cwd, ctx.sessionManager.getSessionId(), entry, summary);
			ctx.ui.notify(`Archived Pi handoff in ticket ${id}.`, "info");
		} catch (error) {
			ctx.ui.notify(`Could not archive Pi handoff. ${error instanceof Error ? error.message : "Ticket creation failed."}`, "warning");
		}
	});
}
