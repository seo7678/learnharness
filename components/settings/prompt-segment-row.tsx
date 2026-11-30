"use client";

import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Toggle } from "./controls";

export function promptSegmentName(path: string): string {
	const english = promptSegmentEnglishName(path);
	return PROMPT_SEGMENT_KO[english] ?? english;
}

export function promptSegmentEnglishName(path: string): string {
	const name = (path.split("/").at(-1) ?? "").replace(/\.[^.]+$/, "").replace(/^[\d-]+/, "").replace(/-+/g, " ");
	return name.charAt(0).toUpperCase() + name.slice(1);
}

/** Korean display names for the built-in prompt segments (file names stay English). */
const PROMPT_SEGMENT_KO: Record<string, string> = {
	"Method": "교수법",
	"Planning": "수업 계획",
	"Teaching": "설명 방식",
	"Predictions": "예측 질문",
	"Question principles": "문제 출제 원칙",
	"Jobs": "백그라운드 작업",
	"Demos": "데모",
	"Images": "이미지",
	"Probe doctrine": "확인 질문 원칙",
	"Base": "기본 지침",
	"Doctrine": "연습 원칙",
	"System prompt": "시스템 프롬프트",
	"Voice": "말투",
	"Accuracy": "정확성",
	"Mental model": "멘탈 모델",
	"Question tools": "질문 도구",
	"Confidence": "확신도",
	"Learner files": "학습자 파일",
	"Side conversations": "사이드 채팅",
	"Formatting": "서식",
	"Style": "스타일",
};

export function PromptSegmentRow({ path, usageHint, hasOverride, enabled, busy, switching, error, onView, onEdit, onToggle }: {
	path: string;
	usageHint?: string;
	hasOverride: boolean;
	enabled: boolean;
	busy: boolean;
	switching: boolean;
	error?: string;
	onView: (row: HTMLDivElement) => void;
	onEdit: (row: HTMLDivElement) => void;
	onToggle: (enabled: boolean) => void;
}) {
	const name = promptSegmentName(path);
	const row = useRef<HTMLDivElement>(null);
	return <div ref={row} role="group" aria-label={name} tabIndex={-1} data-testid={`prompt-segment-${path}`} className="border-t border-border/50 py-2 font-ui focus-visible:outline-1 focus-visible:outline-ring">
		<div data-testid={`prompt-row-${path}`} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
			<div className="min-w-0 flex-1 basis-44">
				<p className="font-prose text-(length:--lh-prose-size) text-foreground">{name}</p>
				{usageHint && <p className="mt-0.5 text-xs text-muted-foreground">{usageHint}</p>}
			</div>
			<div className="flex flex-wrap items-center gap-x-2 gap-y-1">
				<Button type="button" size="xs" variant="ghost" disabled={busy} onClick={() => { if (row.current) onView(row.current); }}>기본값 보기</Button>
				<Button type="button" size="xs" variant="outline" className={cn("w-[17ch]", switching && !busy && "disabled:opacity-100")} disabled={busy || switching} onClick={() => { if (row.current) onEdit(row.current); }}>
					{hasOverride ? "사용자 설정 편집" : "+ 사용자 설정 추가"}
				</Button>
				<div className="flex items-center gap-2 sm:ml-2">
					<span className="w-[20ch] text-xs text-muted-foreground">사용 중: <span className="text-foreground">{enabled ? "내 버전" : "기본값"}</span></span>
					<span className={cn("flex", !hasOverride && "opacity-40")}>
						<Toggle label={`${name} 사용자 설정 사용`} idKey={`Use your override for ${promptSegmentEnglishName(path)}`} title="기본값 대신 사용자 설정 사용" checked={enabled} disabled={!hasOverride || busy || switching} onChange={onToggle} />
					</span>
				</div>
			</div>
		</div>
		{error && <p role="alert" className="mt-1 text-xs text-error">{error}</p>}
	</div>;
}
