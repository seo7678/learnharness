# Korean UI copy (ko-ui fork)

The UI has no i18n framework: Korean strings are literals in components and plugin src. Use this page when adding or changing user-visible copy.

## Before translating a string
- Check where the string is used. If it is compared in logic (`action === "연결"`), used as a key, or turned into an id (`data-testid` built from a label), give the component a stable English key (for example `Toggle`'s `idKey`) and translate only the displayed copy.
- Server messages that the agent also reads (for example `searchStatus().reason`) stay English; translate them where the UI shows them.
- Update test expectations to the new copy in the same change; run the suite and compare against the pre-change failure list (Windows has about 50 pre-existing failures: path separators, file modes, CRLF).

## Voice
- Audience: one Korean university student using a tutor. Consumer-AI register (ChatGPT/Claude Korean), not developer-tool register.
- Full sentences (descriptions, hints, empty states, errors, toasts, confirmations): 해요체. Never 합니다체, never 반말, never 당신.
- Labels (buttons, tabs, menu items, titles, section names, chips): noun or noun+하기-free short form. "새 수업", "파일 첨부", "다시 확인". No period on labels/titles. Max ~8 Korean characters for buttons where possible.
- Errors: what happened + what to do, 해요체. "연결하지 못했어요. 키를 확인한 뒤 다시 시도해 주세요."
- Placeholders: an invitation or example, not a command with a period. "무엇을 배우고 싶나요?"
- Keep in English: product/brand/model names (Claude Code, ChatGPT, Codex GPT-6.2 Sol, Tavily…), API, JSON, CLI, file extensions, units (kB, kW, %), keyboard key names (Ctrl, Shift, Enter).
- Fix 번역투: no ~에 대한/~을 통해/~되어지다/~하는 중입니다 when a plain verb works; no literal "the/your".
- Status words: progress "~하는 중…" only for live progress lines (e.g. "검색하는 중…"); done = "완료"; failed = "실패".

## Glossary (use exactly these)
| English | 한국어 |
|---|---|
| session (a sitting, list items) | 대화 |
| new session | 새 수업 (learn) / 새 연습 (practice) |
| lesson | 수업 |
| Learn / Practice / All (modes, filters) | 학습 / 연습 / 전체 |
| search / Search sessions | 검색 / 대화 검색 |
| settings | 설정 |
| appearance | 모양 |
| theme / color mode | 테마 / 색상 모드 |
| provider | 제공자 |
| API key | API 키 |
| subscription | 구독 |
| connect / disconnect | 연결 / 연결 해제 |
| model | 모델 |
| agent's thinking / thinking | 사고 과정 / 사고 |
| reasoning effort, levels | 추론 수준: 낮음 / 중간 / 높음 / 매우 높음 / 최대 |
| agent | 에이전트 |
| background agents | 백그라운드 작업 |
| knowledge graph | 지식 그래프 |
| chains | 체인 |
| extract files | 파일 추출 |
| attach files | 파일 첨부 |
| dictate / dictation / start dictation | 받아쓰기 / 받아쓰기 / 받아쓰기 시작 |
| send | 보내기 |
| steer | 수업 방향 조정 |
| context window / tokens | 컨텍스트 / 토큰 |
| CLI billing | CLI 요금제 |
| plugins / core plugins / community plugins | 플러그인 / 기본 플러그인 / 커뮤니티 플러그인 |
| keyboard (settings tab) / keyboard shortcuts | 단축키 / 키보드 단축키 |
| general | 일반 |
| graph | 그래프 |
| import / export | 가져오기 / 내보내기 |
| reset / reset all | 초기화 / 모두 초기화 |
| check again | 다시 확인 |
| coverage | 학습 범위 |
| phase: diagnose / teach / practice / review | 단계: 진단 / 설명 / 연습 / 복습 |
| source (citation) | 출처 |
| material(s) | 자료 |
| upload | 업로드 |
| default | 기본값 |
| create | 만들기 |
| delete / remove | 삭제 / 제거 |
| rename | 이름 바꾸기 |
| folder / new folder | 폴더 / 새 폴더 |
| archive / archived | 보관 / 보관됨 (never 보관함) |
| retry | 다시 시도 |
| copy / copied | 복사 / 복사했어요 |
| side conversation | 사이드 채팅 |
| quiz / question | 퀴즈 / 문제 |
| probe question | 확인 질문 |
| correct / incorrect | 정답 / 오답 |
| hint | 힌트 |
| skip | 건너뛰기 |
| done / cancel / close / save / apply / confirm | 완료 / 취소 / 닫기 / 저장 / 적용 / 확인 |
| You (user message label) | 나 |
| Tutor / assistant label | 튜터 |
| just now / Nm ago / Nh ago / Nd ago | 방금 / N분 전 / N시간 전 / N일 전 |
