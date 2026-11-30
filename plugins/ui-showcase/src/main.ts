import type { PluginFrontendContext, PluginSurfaceTarget, PluginUi } from "learnharness-plugin-api";
import { Scope } from "./dom.ts";
import { mountGallery } from "./gallery.ts";
import { openSurfaceDemo } from "./surfaces.ts";

export const REQUIRED_UI_METHODS = [
  "mountModelPicker", "mountThinkingPicker", "mountKnowledgePicker", "mountComposer",
  "mountDictation", "mountStandardComposer", "mountButton", "mountBadge", "mountSettingsRows",
  "mountMarkdown", "mountTree", "mountWorkerResult", "openMenu", "openDialog", "openSurface",
] as const satisfies readonly (keyof PluginUi)[];

export function activate(ctx: PluginFrontendContext): () => void {
  const missing = REQUIRED_UI_METHODS.filter(method => typeof ctx.ui?.[method] !== "function");
  for (const method of ["registerView", "registerAction", "placeAction"] as const) {
    if (typeof ctx[method] !== "function") missingCapabilities(method);
  }
  if (missing.length) missingCapabilities(missing.map(method => `ui.${method}`).join(", "));
  const scope = new Scope(ctx.signal);
  if (scope.signal.aborted) return scope.dispose;
  // Targets identify mounted page lifetimes. Retired pages must not be retained.
  const surfaces = new WeakMap<PluginSurfaceTarget, ReturnType<typeof openSurfaceDemo>>();
  scope.own(ctx.registerView({ id: "gallery", name: "UI Showcase", mount: (root, signal) => mountGallery(root, ctx, signal) }));
  scope.own(ctx.registerAction({ id: "open-gallery", name: "UI Showcase", run: () => ctx.app.openView("gallery") }));
  scope.own(ctx.placeAction({ id: "gallery-sidebar", actionId: "open-gallery", location: "sidebar" }));
  scope.own(ctx.registerAction({
    id: "open-surface", name: "UI Showcase 화면",
    run(context) {
      if (context.placement !== "top-bar" || context.surface !== "session") {
        throw new Error("UI Showcase 화면은 대화 상단 바에서만 열 수 있어요.");
      }
      if (scope.signal.aborted) return;
      const target = context.surfaceTarget, existing = surfaces.get(target);
      if (existing) {
        surfaces.delete(target);
        existing.dispose();
        return;
      }
      const handle = openSurfaceDemo(ctx.ui, target, scope.signal, () => {
        if (surfaces.get(target) === handle) surfaces.delete(target);
      });
      // The host owns disposal on target retirement and scope abort; no strong
      // activation-wide handle list is needed for these page-owned surfaces.
      surfaces.set(target, handle);
    },
  }));
  scope.own(ctx.placeAction({ id: "surface-topbar", actionId: "open-surface", location: "top-bar", sessions: ["teaching", "practice"] }));
  return scope.dispose;
}

function missingCapabilities(names: string): never {
  throw new Error(`UI Showcase에는 현재 플러그인 UI API가 필요해요. 빠진 기능: ${names}. 대체 화면은 제공하지 않아요.`);
}
