"use client";

import type { CacheRetention } from "@earendil-works/pi-ai";

const OPTIONS = [
	{ value: undefined, compact: "기본값", label: "Pi 기본값", description: "옵션을 지정하지 않아요. Pi 기본 동작과 환경 설정이 적용돼요" },
	{ value: "none", compact: "요청 안 함", label: "캐시 요청 안 함", description: "Pi의 none 설정을 전달해요. 제공자가 자동으로 캐시할 수도 있어요" },
	{ value: "short", compact: "짧게", label: "짧게 보관", description: "Pi의 short 설정을 전달해요. 보관 시간은 제공자와 모델에 따라 달라요" },
	{ value: "long", compact: "오래", label: "오래 보관", description: "Pi의 long 설정을 전달해요. 캐시 쓰기 비용이 더 높을 수 있어요" },
] as const;

export function cacheRetentionLabel(value: CacheRetention | undefined): string {
	return `캐시: ${OPTIONS.find((option) => option.value === value)!.compact}`;
}

export function CacheRetentionMenu({ value, onPick }: {
	value: CacheRetention | undefined;
	onPick: (value: CacheRetention | undefined) => void;
}) {
	return <>
		<div className="border-b border-border px-2 pb-2">
			<p className="text-card-foreground">캐시 보관</p>
			<p className="mt-1 text-muted-foreground">Pi에 전달할 캐시 보관 설정이에요. 지원 여부와 기간은 제공자와 모델에 따라 달라요. 캐시 적중을 보장하지는 않아요</p>
		</div>
		{OPTIONS.map((option) => <button
			key={option.value ?? "default"}
			type="button"
			data-testid={`cache-retention-option-${option.value ?? "default"}`}
			aria-pressed={value === option.value}
			onClick={() => onPick(option.value)}
			className={`rounded-lg px-2 py-2 text-left transition-colors hover:bg-muted ${value === option.value ? "bg-muted/60" : ""}`}
		>
			<span className="flex justify-between gap-2 text-card-foreground"><span>{option.label}</span>{value === option.value && <span aria-hidden>✓</span>}</span>
			<span className="mt-1 block text-muted-foreground">{option.description}</span>
		</button>)}
	</>;
}
