"use client";

import { RefreshCw, Settings } from "lucide-react";
import { usePlugins } from "@/components/plugins";
import type { FrontendPlugin } from "@/components/plugin-manager";
import { Button } from "@/components/ui/button";
import { SettingsRow, SettingsSection, Toggle } from "./controls";

export const PLUGIN_TRUST_WARNING = "신뢰하는 플러그인만 켜 주세요. 플러그인은 샌드박스 없이 로컬 코드로 실행되며 파일과 네트워크에 폭넓게 접근해요. 문제가 생기면 LearnHarness를 다시 시작해야 할 수 있어요";

export function PluginsSection({ onOpenSettings, origin = "community" }: { onOpenSettings?: (pluginId: string) => void; origin?: "core" | "community" }) {
	const { manager, snapshot } = usePlugins();
	const core = origin === "core";
	const plugins = snapshot.plugins.filter(plugin => plugin.info.origin === origin);
	return <SettingsSection title={core ? "기본 플러그인" : "커뮤니티 플러그인"} testid={core ? "section-core-plugins" : "section-plugins"}>
		{!core && <>
		<p className="font-prose text-sm text-muted-foreground">{PLUGIN_TRUST_WARNING}</p>
		<details data-testid="plugin-install-help" className="text-xs text-muted-foreground">
			<summary className="w-fit cursor-pointer list-none text-muted-foreground underline underline-offset-2 hover:text-foreground [&::-webkit-details-marker]:hidden">플러그인 설치 방법</summary>
			<ol className="mt-2 list-decimal space-y-2 pl-5">
				<li>플러그인 ID를 폴더 이름으로 사용해 아래 디렉터리에 플러그인을 복제하거나 복사해요</li>
				<li>소스 프로젝트는 저장소의 의존성 설정을 따른 뒤 <code>npm run build</code>를 실행해요. 미리 빌드된 패키지에는 <code>dist/manifest.json</code>이 들어 있어 빌드가 필요 없어요.</li>
				<li>목록을 새로고침한 뒤 플러그인을 켜요. 새 플러그인은 기본적으로 꺼져 있어요</li>
				<li>불러온 코드를 변경한 뒤 LearnHarness를 다시 시작해요. 업데이트할 때 <code>dist/</code> 옆의 <code>data/</code>를 보존해요.</li>
			</ol>
		</details>
		<div data-testid="plugin-authoring-help" className="space-y-2 border-t border-border/60 pt-3">
			<h3 className="text-xs uppercase tracking-widest">플러그인 만들기</h3>
			<p className="font-prose text-sm text-muted-foreground">코딩 에이전트에 사용할 제작 스킬을 다운로드해요</p>
			<Button variant="outline" size="sm" asChild><a href="/plugin-authoring/learnharness-plugins.zip" download={`learnharness-plugins-${process.env.LH_VERSION ?? "authoring"}.zip`} data-testid="download-plugin-authoring">제작 스킬 다운로드</a></Button>
		</div>
		<div data-testid="plugin-directory" className="border-t border-border/60 pt-3">
			<p className="text-xs text-muted-foreground">플러그인 디렉터리</p>
			<div className="mt-1 flex items-center gap-3">
				<code className="min-w-0 flex-1 break-all text-xs select-text">{snapshot.directory}</code>
				<Button variant="outline" size="icon-sm" aria-label="플러그인 새로고침" title="플러그인 새로고침" aria-busy={snapshot.refreshing}
					disabled={!manager || snapshot.refreshing || snapshot.plugins.some(plugin => plugin.busy)} onClick={() => void manager?.refresh()}>
					<RefreshCw aria-hidden="true" className={snapshot.refreshing ? "animate-spin" : undefined} />
				</Button>
			</div>
		</div>
		{snapshot.conflicts.map(conflict => <p role="alert" key={conflict.id} className="break-words text-xs text-destructive">{conflict.error}</p>)}
		</>}
		{snapshot.error && <p role="alert" className="text-xs text-destructive">{snapshot.error}</p>}
		{snapshot.loading ? <p role="status" className="text-xs text-muted-foreground">플러그인을 불러오는 중…</p>
			: plugins.length === 0 ? <p className="text-xs text-muted-foreground">{core ? "사용할 수 있는 기본 플러그인이 없어요" : "설치된 커뮤니티 플러그인이 없어요"}</p>
				: plugins.map(plugin => <PluginRow key={plugin.info.id} plugin={plugin}
					onSettings={() => onOpenSettings?.(plugin.info.id)} />)}
	</SettingsSection>;
}

function PluginRow({ plugin, onSettings }: { plugin: FrontendPlugin; onSettings: () => void }) {
	const { manager, snapshot } = usePlugins();
	const { info } = plugin;
	const name = info.manifest?.name ?? info.id;
	return <div className="border-t border-border/60 pt-3" data-testid={`plugin-${info.id}`}>
		<SettingsRow label={name} hint={[info.origin === "community" ? info.manifest?.version : undefined, plugin.busy ? "저장하는 중…" : plugin.error ? "오류" : plugin.phase === "loading" ? "불러오는 중…" : info.enabled ? "켜짐" : "꺼짐"].filter(Boolean).join(" · ")}>
			<div className="flex shrink-0 items-center gap-2">
				{info.enabled && <button type="button" aria-label={`${name} 설정`} title={`${name} 설정`}
					className="flex size-7 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
					onClick={onSettings}><Settings className="size-3.5" aria-hidden="true" /></button>}
				<Toggle label={`${name} 사용`} idKey={`Enable ${name}`} checked={info.enabled} disabled={!manager || plugin.busy || snapshot.refreshing || (!info.manifest && !info.enabled)} onChange={enabled => void manager?.setEnabled(info.id, enabled)} />
			</div>
		</SettingsRow>
		{info.manifest?.description && <p className="mt-1 font-prose text-sm text-muted-foreground">{info.manifest.description}</p>}
		{plugin.error && <p role="alert" className="mt-2 break-words text-xs text-destructive">{plugin.error}</p>}
	</div>;
}
