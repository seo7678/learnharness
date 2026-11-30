import type { PluginTreeProps, PluginTreeRow, PluginUi, PluginUiContent, PluginWidgetHandle } from "learnharness-plugin-api";
import { Scope, button, element, example, note, readout } from "./dom.ts";

/** Synthetic controlled values only; the host owns row presentation and keyboard behavior. */
export function mountTreeDemo(ui: PluginUi, body: HTMLElement, life: Scope): void {
  note(body, "앱 트리로 만든 작은 예시 디렉터리예요. 공유 항목은 두 폴더 아래에 각각 독립된 키로 나타나요. 선택은 선택 사항이며 폴더에서 하위 항목으로 번지지 않아요. 선택을 숨겨도 유지되고, 초기화하면 이 예시의 상태가 지워져요.");
  note(body, "행을 클릭한 뒤 앱의 화살표 행 이동을 쓰세요. Space는 활성화된 앱 체크박스를 선택해요. 편집 가능한 초안 입력은 원래 입력 키를 그대로 써요. 이 예시는 36rem 최소 너비와 가로 스크롤을 직접 쓰고, 반응형 트리 엔진은 쓰지 않아요.");
  let selectionEnabled = false;
  const selectedOccurrenceKeys = new Set<string>();
  const expanded: Record<string, boolean> = { "example-folder": true, "another-folder": true };
  let draft = "로컬 초안";
  let lastCallback = "없음";
  const show = readout(body, "tree");
  let tree: PluginWidgetHandle<PluginTreeProps>;
  const toggle = button(ui, body, life, "toggle-tree-selection", { label: "선택 사용", variant: "outline", onClick() {
    if (life.signal.aborted) return;
    selectionEnabled = !selectionEnabled;
    lastCallback = selectionEnabled ? "선택 켜짐" : "선택 꺼짐";
    render();
  } });

  // One factory per family lifetime: controlled updates retain this content's
  // DOM, while disclosure unmounts it and a later mount restores the local draft.
  const draftContent: PluginUiContent = (container, signal) => {
    const content = new Scope(signal);
    if (life.signal.aborted || content.signal.aborted) { content.dispose(); return content.dispose; }
    const root = element("div");
    root.append(element("div", "초안 메모", "ui-showcase-label font-ui text-xs"));
    const input = element("input", undefined, "font-ui text-sm");
    input.type = "text";
    input.setAttribute("aria-label", "디렉터리 초안");
    input.value = draft;
    const change = () => {
      if (life.signal.aborted || content.signal.aborted) return;
      draft = input.value; lastCallback = "draft.onInput"; render();
    };
    input.addEventListener("input", change);
    root.append(input); container.append(root);
    content.own(() => { input.removeEventListener("input", change); root.remove(); });
    return content.dispose;
  };
  const selection = (key: string, label: string): Pick<PluginTreeRow, "selection"> => selectionEnabled ? { selection: {
    label, checked: selectedOccurrenceKeys.has(key), onChange(value) {
      if (life.signal.aborted || !selectionEnabled) return;
      if (value) selectedOccurrenceKeys.add(key); else selectedOccurrenceKeys.delete(key);
      lastCallback = `selection.onChange: ${key}`; render();
    },
  } } : {};
  const folder = (key: string, title: string, children: readonly PluginTreeRow[]): PluginTreeRow => ({
    key, content: title, cells: { kind: "폴더", state: expanded[key] ? "펼침" : "접힘" }, children,
    ...selection(key, `${title} 선택`),
    disclosure: { label: `${title} 펼치기/접기`, expanded: expanded[key]!, onChange(value) {
      if (life.signal.aborted) return;
      expanded[key] = value; lastCallback = `disclosure.onChange: ${key}`; render();
    } },
  });
  const rows = (): PluginTreeRow[] => [
    folder("example-folder", "예시 폴더", [
      { key: "example-folder/shared-item", content: "공유 항목", cells: { kind: "메모", state: "중복" }, ...selection("example-folder/shared-item", "예시 폴더의 공유 항목 선택") },
      { key: "example-folder/draft-note", content: draftContent, cells: { kind: "초안", state: "편집 가능" }, ...selection("example-folder/draft-note", "초안 메모 선택") },
    ]),
    folder("another-folder", "다른 폴더", [
      { key: "another-folder/shared-item", content: "공유 항목", cells: { kind: "메모", state: "중복" }, ...selection("another-folder/shared-item", "다른 폴더의 공유 항목 선택") },
    ]),
  ];
  const viewport = example(body, "tree");
  viewport.style.overflowX = "auto";
  const minimum = element("div"); minimum.style.minWidth = "36rem";
  viewport.append(minimum);
  tree = life.widget(ui.mountTree(minimum, {
    label: "디렉터리 예시", header: "이름", rows: rows(), columns: [
      { key: "kind", header: "종류", width: 56 },
      { key: "state", header: "상태", width: 80 },
    ],
  }, { signal: life.signal }));
  function render() {
    tree.update({ rows: rows() });
    toggle.update({ label: selectionEnabled ? "선택 사용 안 함" : "선택 사용" });
    show({ selectionEnabled, selectedOccurrenceKeys: [...selectedOccurrenceKeys], expanded: { ...expanded }, draft, lastCallback });
  }
  render();
}
