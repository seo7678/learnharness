import type { PluginUi, PluginSurfaceTarget, PluginSurfaceProps, PluginWidgetHandle } from "learnharness-plugin-api";
import { Scope, button, element, example, family, note, readout, row } from "./dom.ts";

/** Shared ordinary overlays, always using the real host stack and keyboard policy. */
export function mountOverlayExamples(ui: PluginUi, body: HTMLElement, life: Scope, kind: "menus" | "dialogs"): void {
  let selection: string | null = null;
  let lastCallback = "없음";
  let opens = 0;
  const show = readout(body, kind);
  const render = () => show({ selection, opens, lastCallback });
  if (kind === "menus") {
    note(body, "활성·비활성 항목, 로컬 선택, 선호 열림 방향을 보여 줘요. 위치, 닫기, Escape, 포커스 복귀는 앱이 관리해요.");
    const actions = row(body);
    for (const preferredSide of ["down", "up"] as const) {
      const anchor = example(actions, `menu-${preferredSide}`);
      life.widget(ui.mountButton(anchor, { label: `메뉴 열기 (${preferredSide === "down" ? "아래" : "위"})`, variant: "outline", onClick() {
        if (life.signal.aborted) return;
        opens++; lastCallback = `openMenu (${preferredSide})`; render();
        life.widget(ui.openMenu(anchor.querySelector("button") ?? anchor, {
          label: `예시 메뉴 (${preferredSide === "down" ? "아래" : "위"})`, preferredSide,
          items: [
            { key: "first", label: "첫 번째 예시 선택", onSelect() { selection = "first"; lastCallback = "first.onSelect"; render(); } },
            { key: "disabled", label: "비활성화 예시", disabled: true, onSelect() { throw new Error("Disabled menu item must not run"); } },
            { key: "second", label: "두 번째 예시 선택", onSelect() { selection = "second"; lastCallback = "second.onSelect"; render(); } },
          ],
          onClose() { if (!life.signal.aborted) { lastCallback = "menu.onClose"; render(); } },
        }, { signal: life.signal }));
      } }, { signal: life.signal }));
    }
  } else {
    note(body, "일반, 긴 스크롤, 중첩 앱 대화상자예요. 가려진 상위 창도 로컬 텍스트와 스크롤을 유지해요. 플러그인이 설치한 키보드 핸들러나 포커스 덮어쓰기는 없어요.");
    const actions = row(body);
    for (const mode of ["ordinary", "long", "nested"] as const) {
      button(ui, actions, life, `dialog-${mode}`, { label: mode === "long" ? "긴 스크롤 대화상자 열기" : mode === "nested" ? "상위 대화상자 열기" : "일반 대화상자 열기", variant: "outline", onClick() {
        opens++; lastCallback = `openDialog (${mode})`; render();
        openDialog(ui, life, mode, () => { if (!life.signal.aborted) { lastCallback = `${mode}.onClose`; render(); } });
      } });
    }
  }
  render();
}

function openDialog(ui: PluginUi, owner: Scope, mode: "ordinary" | "long" | "nested", onClose: () => void): void {
  owner.widget(ui.openDialog({
    title: mode === "long" ? "긴 스크롤 예시" : mode === "nested" ? "상위 대화상자 예시" : "일반 대화상자 예시",
    content(container, signal) {
      const life = new Scope(signal);
      if (signal.aborted) return life.dispose;
      const root = element("div", undefined, "ui-showcase ui-showcase-overlay");
      root.dataset.showcase = `dialog-${mode}`;
      container.append(root); life.own(() => root.remove());
      note(root, "실제 대화상자에 표시된 플러그인 콘텐츠예요. X 또는 Escape로 닫을 수 있어요.");
      retainedField(ui, root, life, `dialog-${mode}`);
      if (mode === "ordinary") knowledgeExample(ui, root, life, "dialog-ordinary-knowledge");
      if (mode === "long") {
        for (let index = 1; index <= 32; index++) {
          note(root, `${index}번째 문단이에요. 대화상자를 스크롤할 수 있도록 넣은 내용이에요. 하위 창을 열어도 스크롤 위치가 유지돼요.`);
        }
      }
      if (mode !== "ordinary") {
        button(ui, root, life, `dialog-${mode}-child`, { label: "하위 대화상자 열기", onClick() { openDialog(ui, life, "ordinary", () => {}); } });
      }
      return life.dispose;
    },
    onClose,
  }, { signal: owner.signal }));
}

function retainedField(ui: PluginUi, root: HTMLElement, life: Scope, id: string): void {
  let value = "유지되는 텍스트";
  let lastCallback = "none";
  const show = readout(root, id);
  const schema = () => ({ rows: [{ key: "retained", type: "text" as const, label: "유지된 텍스트", description: "하위 창을 열기 전에 이 필드를 수정해 보세요. 하위 창을 닫아도 이 필드는 다시 만들어지지 않아요.", value,
    onChange(next: string) { if (!life.signal.aborted) { value = next; lastCallback = "retained.onChange"; field.update(schema()); render(); } },
  }] });
  const field = life.widget(ui.mountSettingsRows(example(root, `${id}-retained-field`), schema(), { signal: life.signal }));
  function render() { show({ value, lastCallback }); }
  render();
}

function knowledgeExample(ui: PluginUi, root: HTMLElement, life: Scope, id: string): void {
  note(root, "선택은 이 예시 안에만 남아요. 실제 지식 선택 창에는 자료 관리 작업도 있고, 그 작업은 실제 자료에 적용돼요.");
  let value: readonly string[] = [];
  const show = readout(root, id);
  const picker = life.widget(ui.mountKnowledgePicker(example(root, `${id}-picker`, "지식 선택"), {
    value, onChange(next) {
      if (life.signal.aborted) return;
      value = [...next]; picker.update({ value }); show({ value });
    },
  }, { signal: life.signal }));
  show({ value });
}

/** The target is passed through unchanged from the native action context. */
export function openSurfaceDemo(ui: PluginUi, target: PluginSurfaceTarget, signal: AbortSignal, onClose?: () => void): PluginWidgetHandle<PluginSurfaceProps> {
  return openDemo(ui, signal, target, onClose);
}

/** Direct opening captures the current page body through the public host API. */
export function openPageSurfaceDemo(ui: PluginUi, signal: AbortSignal, onClose: () => void): PluginWidgetHandle<PluginSurfaceProps> {
  return openDemo(ui, signal, undefined, onClose);
}

function openDemo(ui: PluginUi, signal: AbortSignal, target?: PluginSurfaceTarget, onClose?: () => void): PluginWidgetHandle<PluginSurfaceProps> {
  const open = (surface: PluginSurfaceProps, lifetime: AbortSignal) => target === undefined
    ? ui.openSurface(surface, { signal: lifetime })
    : ui.openSurface(target, surface, { signal: lifetime });
  let handle: PluginWidgetHandle<PluginSurfaceProps> | undefined;
  handle = open({
    title: "UI Showcase 화면",
    content(container, contentSignal) {
      const scope = new Scope(contentSignal);
      if (contentSignal.aborted) return scope.dispose;
      const root = element("div", undefined, "ui-showcase ui-showcase-surface");
      root.dataset.showcase = "surface";
      container.append(root); scope.own(() => root.remove());
      family(ui, root, scope, "surfaces", "화면 예시", (body, life) => {
        note(body, "페이지 본문을 덮는 실제 비모달 앱 화면이에요. 페이지 상단 바나 떠 있는 사이드바 컨트롤은 화면 밖에 남고, 사이드바와 전역 대화상자는 계속 쓸 수 있어요. 보이는 제목은 이 플러그인의 것이고, 앱은 떠 있는 X와 접근성 이름만 제공해요. 중첩 화면이 덮고 있는 동안에도 로컬 텍스트는 유지돼요. 초기화하면 이 데모의 로컬 예시가 지워지고 어두운 배경으로 돌아가요.");
        retainedField(ui, body, life, "surface-parent");
        knowledgeExample(ui, body, life, "surface-knowledge");
        let opened = 0; let closed = 0; let lastCallback = "없음";
        let background: NonNullable<PluginSurfaceProps["background"]> = "dimmed";
        handle?.update({ background });
        const show = readout(body, "surfaces");
        const render = () => show({ background, nestedOpened: opened, nestedClosed: closed, lastCallback });
        const backgrounds = row(body);
        for (const preset of ["dimmed", "opaque"] as const) {
          button(ui, backgrounds, life, `surface-background-${preset}`, { label: preset === "dimmed" ? "어두운 배경" : "불투명 배경", variant: "outline", onClick() {
            if (life.signal.aborted) return;
            background = preset; handle?.update({ background }); lastCallback = `surface.update (${preset})`; render();
          } });
        }
        button(ui, body, life, "surface-nested", { label: "중첩 화면 열기", onClick() {
          if (life.signal.aborted) return;
          opened++; lastCallback = target === undefined ? "openSurface (현재 페이지 본문)" : "openSurface (같은 불투명 네이티브 대상)"; render();
          life.widget(open({
            title: "중첩 UI Showcase 화면",
            content(childContainer, childSignal) {
              const child = new Scope(childSignal);
              if (childSignal.aborted) return child.dispose;
              const content = element("div", undefined, "ui-showcase ui-showcase-surface");
              content.dataset.showcase = "surface-nested";
              childContainer.append(content); child.own(() => content.remove());
              note(content, "상위 화면은 아래에 그대로 남아 있어요. 앱의 X나 Escape로 이 화면을 닫은 뒤 상위 화면의 유지된 텍스트를 확인해 보세요. 아래의 메뉴와 대화상자는 이 화면 위에 열려요.");
              retainedField(ui, content, child, "surface-child");
              family(ui, content, child, "menus", "화면 위 메뉴", (area, lifetime) => mountOverlayExamples(ui, area, lifetime, "menus"));
              family(ui, content, child, "dialogs", "화면 위 대화상자", (area, lifetime) => mountOverlayExamples(ui, area, lifetime, "dialogs"));
              return child.dispose;
            },
            onClose() { if (!life.signal.aborted) { closed++; lastCallback = "중첩 화면 onClose"; render(); } },
          }, life.signal));
        } });
        family(ui, body, life, "menus", "화면 위 메뉴", (area, lifetime) => mountOverlayExamples(ui, area, lifetime, "menus"));
        family(ui, body, life, "dialogs", "화면 위 대화상자", (area, lifetime) => mountOverlayExamples(ui, area, lifetime, "dialogs"));
        render();
      });
      return scope.dispose;
    },
    onClose,
  }, signal);
  return handle;
}
