import type {
  PluginFrontendContext, PluginModelValue, PluginThinkingPickerProps, PluginStandardComposerProps,
  PluginSettingsSchema, PluginWidgetHandle,
  PluginThinkingPickerProps as ThinkingProps, PluginButtonProps,
} from "learnharness-plugin-api";
import { Scope, button, element, example, family, note, readout, row } from "./dom.ts";
import { mountOverlayExamples, openPageSurfaceDemo } from "./surfaces.ts";
import { mountTreeDemo } from "./tree.ts";

type Thinking = PluginThinkingPickerProps["value"];
export const FAMILY_IDS = ["pickers", "composer", "dictation", "standard-composer", "buttons", "settings", "markdown", "tree", "worker-results", "menus", "dialogs", "surfaces"] as const;

const STATUS_LABEL: Record<"succeeded" | "failed" | "cancelled" | "interrupted", string> = {
  succeeded: "완료", failed: "실패", cancelled: "취소됨", interrupted: "중단됨",
};
const PRESENTATION_LABEL: Record<"collapsed" | "card" | "plain", string> = {
  collapsed: "접힘", card: "카드", plain: "일반",
};

export function mountGallery(container: HTMLElement, ctx: PluginFrontendContext, signal: AbortSignal): () => void {
  const scope = new Scope(signal);
  if (signal.aborted) return scope.dispose;
  const root = element("div", undefined, "ui-showcase");
  root.dataset.showcase = "gallery";
  container.append(root);
  scope.own(() => root.remove());
  note(root, "앱 UI 예시예요. 값과 콜백 기록은 이 화면에서만 유지되고 화면을 떠나면 초기화돼요. 보내기와 중지는 로컬 상태만 흉내 내며 모델을 호출하지 않아요. 받아쓰기는 실제 기능이라 직접 시작할 때만 설정한 음성 제공자를 사용해요.");
  const ui = ctx.ui;

  family(ui, root, scope, "pickers", "선택 컨트롤", (body, life) => {
    note(body, "모델과 사고 수준 컨트롤은 실제 앱 카탈로그를 사용해요. 여기서 고른 값은 이 예시 안에서만 연결되고 기본값은 바뀌지 않아요.");
    let model: PluginModelValue | undefined;
    let thinking: Thinking;
    let lastCallback = "없음";
    const show = readout(body, "pickers");
    let thinkingPicker: PluginWidgetHandle<ThinkingProps>;
    const modelPicker = life.widget(ui.mountModelPicker(example(body, "model-picker", "모델"), {
      value: model, onChange(value) {
        if (life.signal.aborted) return;
        model = value; thinking = undefined; lastCallback = "model.onChange (사고 초기화됨)";
        modelPicker.update({ value: model });
        thinkingPicker.update({ model, value: thinking }); render();
      },
    }, { signal: life.signal }));
    thinkingPicker = life.widget(ui.mountThinkingPicker(example(body, "thinking-picker", "이 모델의 사고 수준"), {
      model, value: thinking, onChange(value) {
        if (life.signal.aborted) return;
        thinking = value; lastCallback = "thinking.onChange";
        thinkingPicker.update({ value }); render();
      },
    }, { signal: life.signal }));
    let knowledge: readonly string[] = [];
    note(body, "선택은 이 예시 안에만 남아요. 실제 지식 선택 창에는 자료 관리 작업도 있고, 그 작업은 실제 자료에 적용돼요.");
    const knowledgePicker = life.widget(ui.mountKnowledgePicker(example(body, "knowledge-picker", "지식 선택"), {
      value: knowledge, onChange(value) {
        if (life.signal.aborted) return;
        knowledge = [...value]; lastCallback = "knowledge.onChange";
        knowledgePicker.update({ value: knowledge }); render();
      },
    }, { signal: life.signal }));
    function render() { show({ model: model ?? null, thinking: thinking ?? null, knowledge, lastCallback }); }
    render();
  });

  family(ui, root, scope, "composer", "입력창", (body, life) => {
    note(body, "보내기를 누르면 이 화면에서만 작업 중 상태가 되고 초안은 남아요. 초안이 있는 작업 중에는 앱이 보내기를 계속 열어 두어 방향을 조정할 수 있어요. 초안을 비우면 중지가 나타나고, 작업 중 언제든 시뮬레이션 완료를 쓸 수 있어요. 아무것도 전송하거나 저장하지 않아요.");
    let value = ""; let busy = false; let sends = 0; let lastCallback = "없음";
    const show = readout(body, "composer");
    const composer = life.widget(ui.mountComposer(example(body, "composer", "독립 입력창"), {
      value, placeholder: "이 화면에서만 쓰는 초안을 입력하세요", autoFocus: false, canSend: false,
      onChange(next) { if (!life.signal.aborted) { value = next; lastCallback = "onChange"; render(); } },
      onSend() { if (!life.signal.aborted && value.trim()) { busy = true; sends++; lastCallback = "onSend (로컬 시뮬레이션)"; render(); } },
      onStop() { if (!life.signal.aborted) { busy = false; lastCallback = "onStop (로컬 시뮬레이션)"; render(); } },
    }, { signal: life.signal }));
    const complete = button(ui, body, life, "complete-composer", { label: "시뮬레이션 완료", disabled: true, variant: "outline", onClick() { busy = false; lastCallback = "시뮬레이션 완료"; render(); } });
    function render() { composer.update({ value, busy, canSend: !!value.trim() }); complete.update({ disabled: !busy }); show({ draft: value, busy, sends, lastCallback }); }
    render();
  });

  family(ui, root, scope, "dictation", "받아쓰기", (body, life) => {
    note(body, "실제 받아쓰기예요. 받아쓰기나 마이크 버튼을 직접 눌러야 설정한 음성 제공자를 사용해요. 이때 오디오가 제공자에게 전송되고 비용이 들 수 있어요. 자동으로 시작되지는 않아요. 완료는 최종 전사가 전달될 때까지 기다리고, 취소는 다른 곳이 아니라 이 컨트롤의 녹음에만 적용돼요.");
    let transcript = ""; let deliveries = 0; let lastCallback = "없음";
    const show = readout(body, "dictation");
    const dictation = ui.mountDictation(example(body, "dictation", "앱 받아쓰기 컨트롤"), {
      onTranscript(text) { if (!life.signal.aborted) { transcript = join(transcript, text); deliveries++; lastCallback = "onTranscript"; render(); } },
    }, { signal: life.signal });
    life.own(() => dictation.dispose());
    const controls = row(body);
    button(ui, controls, life, "dictate", { label: "받아쓰기", onClick() { lastCallback = "toggle 요청됨 (녹음 상태 아님)"; render(); dictation.toggle(); } });
    button(ui, controls, life, "finish-dictation", { label: "받아쓰기 완료", variant: "outline", async onClick() {
      await dictation.finish();
      if (!life.signal.aborted) { lastCallback = "최종 전달 후 finish 완료"; render(); }
    } });
    button(ui, controls, life, "cancel-dictation", { label: "받아쓰기 취소", variant: "outline", onClick() { dictation.cancel(); lastCallback = "cancel 요청됨"; render(); } });
    function render() { show({ transcript, deliveries, lastCallback }); }
    render();
  });

  family(ui, root, scope, "standard-composer", "표준 입력창", (body, life) => {
    note(body, "모델, 사고 수준, 초안 상태를 이 화면에서 따로 관리해요. 보내기는 앱 API로 최종 받아쓰기가 전달될 때까지 기다린 뒤 로컬 시뮬레이션을 실행하고 초안은 남겨요. 초안이 있는 작업 중에는 앱이 보내기를 계속 열어 두어 방향을 조정할 수 있어요. 초안을 비우면 중지가 나타나고, 작업 중 언제든 시뮬레이션 완료를 쓸 수 있어요. 마이크를 누르면 설정한 음성 제공자로 실제 받아쓰기가 시작되고 오디오 전송과 비용이 발생할 수 있어요.");
    let value = ""; let model: PluginModelValue | undefined; let thinking: Thinking;
    let busy = false; let sends = 0; let deliveries = 0; let lastCallback = "없음"; let lastSent = "";
    const show = readout(body, "standard-composer");
    let composer: PluginWidgetHandle<PluginStandardComposerProps>;
    let complete: PluginWidgetHandle<PluginButtonProps>;
    const props = (): PluginStandardComposerProps => ({
      composer: {
        value, busy, autoFocus: false, placeholder: "이 화면 전용 초안",
        onChange(next) { if (!life.signal.aborted) { value = next; lastCallback = "composer.onChange"; render(); } },
        onSend() { if (!life.signal.aborted && value.trim()) { lastSent = value; busy = true; sends++; lastCallback = "composer.onSend (최종 받아쓰기 후, 로컬 시뮬레이션)"; render(); } },
        onStop() { if (!life.signal.aborted) { busy = false; lastCallback = "composer.onStop (로컬 시뮬레이션)"; render(); } },
      },
      model: { value: model, onChange(next) { if (!life.signal.aborted) { model = next; thinking = undefined; lastCallback = "model.onChange (사고 초기화됨)"; render(); } } },
      thinking: { model, value: thinking, onChange(next) { if (!life.signal.aborted) { thinking = next; lastCallback = "thinking.onChange"; render(); } } },
      dictation: { onTranscript(text) { if (!life.signal.aborted) { value = join(value, text); deliveries++; lastCallback = "dictation.onTranscript (초안 갱신됨)"; render(); } } },
    });
    composer = life.widget(ui.mountStandardComposer(example(body, "standard-composer", "앱 표준 입력창"), props(), { signal: life.signal }));
    complete = button(ui, body, life, "complete-standard-composer", { label: "시뮬레이션 완료", variant: "outline", disabled: true, onClick() { busy = false; lastCallback = "시뮬레이션 완료"; render(); } });
    function render() { composer.update(props()); complete.update({ disabled: !busy }); show({ draft: value, model: model ?? null, thinking: thinking ?? null, busy, sends, deliveries, lastSent, lastCallback }); }
    render();
  });

  family(ui, root, scope, "buttons", "버튼", (body, life) => {
    note(body, "앱 버튼은 비동기 콜백을 기다리는 동안 대기나 비활성화 모양을 자동으로 보여 주지 않아요. 이 예시의 대기 표시와 비동기 예시 완료 버튼은 데모 안에서만 동작해요.");
    let clicks = 0; let lastCallback = "없음"; let pending: (() => void) | undefined;
    const show = readout(body, "buttons");
    const variants = row(body);
    for (const variant of ["default", "destructive", "outline", "secondary", "ghost", "link"] as const) {
      button(ui, variants, life, `button-variant-${variant}`, { label: variant, variant, onClick() { clicks++; lastCallback = `variant: ${variant}`; render(); } });
    }
    const sizes = row(body);
    for (const size of ["default", "xs", "sm", "lg", "icon", "icon-xs", "icon-sm", "icon-lg"] as const) {
      const icon = size.startsWith("icon");
      const slot = example(sizes, `button-size-${size}`, size);
      life.widget(ui.mountButton(slot, { label: icon ? "+" : size, title: icon ? `예시 추가 (${size})` : `${size} 크기`, size, variant: "outline", onClick() { clicks++; lastCallback = `size: ${size}`; render(); } }, { signal: life.signal }));
    }
    note(body, "배지는 플러그인이 넘긴 텍스트와 15% 배경 틴트를 입힌 단일 색상을 써요. 채점 결과가 아니라 고정 예시예요.");
    const badges = row(body);
    for (const [id, props] of [
      ["neutral", { text: "중립" }],
      ["green", { text: "테스트 통과", color: "#22c55e" }],
      ["red", { text: "테스트 실패", color: "#ef4444" }],
      ["amber", { text: "힌트 있음", color: "#f59e0b" }],
    ] as const) {
      life.widget(ui.mountBadge(example(badges, `badge-${id}`), props, { signal: life.signal }));
    }
    button(ui, body, life, "button-disabled", { label: "비활성화", disabled: true, onClick() { throw new Error("Disabled example must not run"); } });
    const actions = row(body);
    button(ui, actions, life, "button-async", { label: "비동기 예시 시작", onClick() {
      if (pending || life.signal.aborted) return;
      lastCallback = "비동기 콜백 대기 중";
      const promise = new Promise<void>(resolve => { pending = resolve; });
      render();
      return promise;
    } });
    const complete = button(ui, actions, life, "complete-button-async", { label: "비동기 예시 완료", variant: "outline", disabled: true, onClick() { finish(); lastCallback = "비동기 콜백 완료"; render(); } });
    function finish() { const resolve = pending; pending = undefined; resolve?.(); }
    life.own(finish);
    function render() { complete.update({ disabled: !pending }); show({ clicks, pending: !!pending, lastCallback }); }
    render();
  });

  family(ui, root, scope, "settings", "설정 행", (body, life) => {
    note(body, "모든 값은 이 화면에만 남아요. 텍스트는 공백을 제외하고 3자 이상이어야 해요. 숫자와 슬라이더 값은 표시 범위 안의 정수여야 하고, 잘못된 입력은 onChange 전에 앱이 거절해요.");
    let enabled = true; let text = "예시"; let choice = "first"; let count = 3; let amount = 50; let lastCallback = "없음";
    const show = readout(body, "settings");
    const update = (key: string, apply: () => void) => { if (!life.signal.aborted) { apply(); lastCallback = `${key}.onChange`; render(); } };
    const schema = (): PluginSettingsSchema => ({ rows: [
      { key: "toggle", type: "toggle", label: "토글 예시", description: "이 화면에서만 쓰는 참/거짓 값이에요.", value: enabled, onChange: value => update("toggle", () => { enabled = value; }) },
      { key: "text", type: "text", label: "텍스트 예시", description: "공백을 제외하고 3자 이상 입력해 주세요.", value: text, validate: value => value.trim().length < 3 ? "공백을 제외하고 3자 이상 입력해 주세요." : undefined, onChange: value => update("text", () => { text = value; }) },
      { key: "dropdown", type: "dropdown", label: "드롭다운 예시", description: "두 선택지 중 하나를 골라 주세요.", value: choice, options: [{ value: "first", label: "첫 번째 선택지" }, { value: "second", label: "두 번째 선택지" }], onChange: value => update("dropdown", () => { choice = value; }) },
      { key: "number", type: "number", label: "숫자 예시", description: "1부터 10까지 정수를 입력해 주세요.", value: count, min: 1, max: 10, step: 1, validate: value => Number.isInteger(value) ? undefined : "정수를 입력해 주세요.", onChange: value => update("number", () => { count = value; }) },
      { key: "slider", type: "slider", label: "슬라이더 예시", description: "0부터 100까지 정수를 선택해 주세요.", value: amount, min: 0, max: 100, step: 1, validate: value => Number.isInteger(value) ? undefined : "정수를 선택해 주세요.", onChange: value => update("slider", () => { amount = value; }) },
      { key: "disabled", type: "text", label: "비활성화 예시", description: "이 항목은 수정할 수 없어요.", value: "사용할 수 없음", disabled: true, onChange() {} },
    ] });
    const settings = life.widget(ui.mountSettingsRows(example(body, "settings-rows"), schema(), { signal: life.signal }));
    function render() { settings.update(schema()); show({ enabled, text, choice, count, amount, lastCallback }); }
    render();
  });

  family(ui, root, scope, "markdown", "마크다운", (body, life) => {
    note(body, "앱이 고정 콘텐츠를 렌더링한 모습이에요. 문단, 코드, 표, 수식, Mermaid를 보여 주며 이미지, 원격 리소스, 모델 호출은 쓰지 않아요.");
    life.widget(ui.mountMarkdown(example(body, "markdown"), { text: MARKDOWN }, { signal: life.signal }));
    readout(body, "markdown")({ mode: "static", lastCallback: "없음" });
  });

  family(ui, root, scope, "tree", "디렉터리 / 트리", (body, life) => mountTreeDemo(ui, body, life));

  family(ui, root, scope, "worker-results", "작업 결과", (body, life) => {
    note(body, "네 가지 종료 상태와 세 가지 표시 방식을 모두 보여 주는 고정 예시 12개예요. 작업은 실행하지 않아요.");
    for (const status of ["succeeded", "failed", "cancelled", "interrupted"] as const) {
      for (const presentation of ["collapsed", "card", "plain"] as const) {
        life.widget(ui.mountWorkerResult(example(body, `worker-${status}-${presentation}`, `${STATUS_LABEL[status]} / ${PRESENTATION_LABEL[presentation]}`), {
          label: "예시 작업", status, presentation,
          text: `**정적 예시:** ${STATUS_LABEL[status]}. 작업은 실행하지 않았어요.`,
        }, { signal: life.signal }));
      }
    }
    readout(body, "worker-results")({ examples: 12, workersStarted: 0, lastCallback: "없음" });
  });

  family(ui, root, scope, "menus", "메뉴", (body, life) => mountOverlayExamples(ui, body, life, "menus"));
  family(ui, root, scope, "dialogs", "대화상자", (body, life) => mountOverlayExamples(ui, body, life, "dialogs"));
  family(ui, root, scope, "surfaces", "화면", (body, life) => {
    note(body, "현재 페이지 본문 위에 비모달 앱 화면을 열어요. 페이지 상단 바나 떠 있는 사이드바 컨트롤은 화면 밖에 남고, 사이드바와 전역 대화상자는 계속 쓸 수 있어요. 다른 곳으로 이동하면 화면이 닫혀요.");
    note(body, "수업이나 연습 대화의 UI Showcase 화면 상단 바 작업에서도 같은 데모를 열 수 있어요. 둘 다 배경 프리셋, 유지되는 텍스트, 중첩 화면, 화면 위 메뉴와 대화상자를 포함해요. Escape와 포커스는 전적으로 앱이 관리해요.");
    let opens = 0; let closed = 0; let lastCallback = "없음";
    const show = readout(body, "surfaces");
    const render = () => show({ target: "현재 페이지", opens, closed, lastCallback });
    button(ui, body, life, "open-surface", { label: "화면 열기", variant: "outline", onClick() {
      if (life.signal.aborted) return;
      opens++; lastCallback = "openSurface (현재 페이지 본문)"; render();
      life.widget(openPageSurfaceDemo(ui, life.signal, () => {
        if (life.signal.aborted) return;
        closed++; lastCallback = "surface.onClose"; render();
      }));
    } });
    render();
  });
  return scope.dispose;
}

function join(current: string, text: string): string { return current ? `${current}\n${text}` : text; }

const MARKDOWN = `앱이 **렌더링한** 문단이에요. *강조*, 인라인 \`코드\`, 짧은 목록을 보여 줘요:

- 고정 콘텐츠 완성
- 기본 렌더러만 사용

\`\`\`ts
const message: string = "Hello, gallery";
console.log(message);
\`\`\`

| 예시 | 값 |
| --- | --- |
| 로컬 상태 | 임시 |
| 모델 호출 | 없음 |

Inline math: $a^2 + b^2 = c^2$.

$$
\\sum_{k=1}^{n} k = \\frac{n(n+1)}{2}
$$

\`\`\`mermaid
flowchart LR
  A[로컬 입력] --> B[앱 위젯]
  B --> C[로컬 콜백]
\`\`\`
`;
