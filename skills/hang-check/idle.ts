import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";

const DELAY = 5 * 60 * 1000;

export function install(pi: ExtensionAPI, pid: number, session: string) {
  // A terminal (including tmux) is not authorization. Only the owner's named session can run this.
  if (process.pid !== pid || !process.stdin.isTTY || !process.stdout.isTTY) return;

  const allowed = (ctx: ExtensionContext) =>
    ctx.mode === "tui" && ctx.hasUI && ctx.sessionManager.getSessionId() === session;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let unsubscribe: (() => void) | undefined;
  let enabled = false;
  let busy = false;

  function cancel() {
    clearTimeout(timer);
    timer = undefined;
  }

  function arm(ctx: ExtensionContext) {
    cancel();
    if (!enabled || busy || !allowed(ctx)) return;
    timer = setTimeout(() => {
      if (!enabled || !allowed(ctx)) return;
      arm(ctx);
      if (!ctx.isIdle() || ctx.hasPendingMessages() || ctx.ui.getEditorText() !== "") return;
      // Trigger a turn without injecting terminal keys or submitting a draft.
      pi.sendMessage({ customType: "hang-check", display: false, content: "Hang check. Use the hang-check skill." },
        { triggerTurn: true, deliverAs: "followUp" });
    }, DELAY);
    timer.unref?.();
  }

  function set(ctx: ExtensionContext, on: boolean) {
    enabled = on;
    ctx.ui.setStatus("hang-check", on ? "Hang check: 5 min idle" : undefined);
    arm(ctx);
  }

  pi.on("session_start", (_event, ctx) => {
    if (!allowed(ctx)) return;
    unsubscribe = ctx.ui.onTerminalInput(() => { if (timer) arm(ctx); return undefined; });
    busy = false;
    set(ctx, false);
  });
  pi.on("agent_start", () => { busy = true; cancel(); });
  pi.on("agent_settled", (_event, ctx) => { busy = false; arm(ctx); });
  pi.on("session_shutdown", () => {
    enabled = false;
    cancel();
    unsubscribe?.();
    unsubscribe = undefined;
  });
  function control(ctx: ExtensionContext, action: string) {
    if (!allowed(ctx)) throw new Error("Only the owner's interactive Pi session can control hang checks.");
    if (action === "off" || action === "on") set(ctx, action === "on");
    return enabled ? "Hang check on: 5 minutes idle" : "Hang check off";
  }

  pi.registerTool({
    name: "hang_check",
    label: "Hang check",
    description: "Control this interactive session's recurring 5-minute idle check. Off by default. Never use from a worker or headless agent.",
    parameters: Type.Object({ action: Type.Union([Type.Literal("on"), Type.Literal("off"), Type.Literal("status")]) }),
    async execute(_id, { action }, _signal, _update, ctx) {
      const text = control(ctx, action);
      return { content: [{ type: "text", text }], details: { enabled } };
    },
  });
  pi.registerCommand("hang-check", {
    description: "Show status or switch the recurring idle check on or off",
    handler: async (args, ctx) => {
      ctx.ui.notify(control(ctx, args.trim()), "info");
    },
  });
}
