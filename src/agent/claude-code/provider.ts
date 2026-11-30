import { createProvider, type Api, type Model, type Provider, type SimpleStreamOptions, type StreamFunction } from "@earendil-works/pi-ai";

import { CLAUDE_CODE_API, CLAUDE_CODE_PROVIDER } from "./constants.ts";

const SHARED_MODEL_FIELDS = {
	api: CLAUDE_CODE_API,
	provider: CLAUDE_CODE_PROVIDER,
	baseUrl: "",
	input: ["text", "image"],
	// Pi-required placeholders, not prices: the CLI's own auth/routing
	// determines charges. Server pricing and the client catalog report unpriced.
	cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
	reasoning: true,
	// The CLI has no thinking-off switch; effort low is the floor.
	thinkingLevelMap: { off: null, minimal: null, low: "low", medium: "medium", high: "high", xhigh: "xhigh", max: "max" },
	contextWindow: 1_000_000,
	maxTokens: 128_000,
} satisfies Omit<Model<Api>, "id" | "name">;

export const CLAUDE_CODE_MODELS: readonly Model<Api>[] = [
	{ ...SHARED_MODEL_FIELDS, id: "opus", name: "Opus 5.5" },
	{ ...SHARED_MODEL_FIELDS, id: "fable", name: "Fable 5.2" },
	{ ...SHARED_MODEL_FIELDS, id: "sonnet", name: "Sonnet 5.5" },
	{ ...SHARED_MODEL_FIELDS, id: "haiku", name: "Haiku 5.5" },
	// Local codex-bridge lanes (ANTHROPIC_BASE_URL in ~/.claude/settings.json),
	// same order as the Claude desktop picker. The bridge routes each id to its
	// own wallet: Claude Max plan, Console API credits (marked), Codex,
	// Antigravity or OpenCode subscriptions.
	...bridgeLanes([
		["claude-fable-5[1m]", "Fable 5 (1M context)", 1_000_000],
		["claude-opus-4-8[1m]", "Opus 4.8 (1M context)", 1_000_000],
		["claude-opus-4-6[1m]", "Opus 4.6 (1M context)", 1_000_000],
		["claude-api-opus-5-5", "Claude API Opus 5.5 · API credits", 1_000_000],
		["claude-api-sonnet-5-5", "Claude API Sonnet 5.5 · API credits", 1_000_000],
		["claude-api-fable-5-2", "Claude API Fable 5.2 · API credits", 1_000_000],
		["claude-api-haiku-5-5", "Claude API Haiku 5.5 · API credits", 200_000],
		["claude-codex-6-astra[1m]", "Codex GPT-6 Astra", 256_000],
		["claude-codex-6.2-astra[1m]", "Codex GPT-6.2 Astra", 256_000],
		["claude-codex-6.1-sol[1m]", "Codex GPT-6.1 Sol", 256_000],
		["claude-codex-6.2-sol[1m]", "Codex GPT-6.2 Sol", 256_000],
		["claude-codex-6.1-terra[1m]", "Codex GPT-6.1 Terra", 256_000],
		["claude-codex-6-luna[1m]", "Codex GPT-6 Luna", 256_000],
		["claude-antigravity-gemini-3.8-flash[1m]", "Antigravity Gemini 3.8 Flash", 1_000_000],
		["claude-antigravity-gemini-4-argon[1m]", "Antigravity Gemini 4 Argon", 1_000_000],
		["claude-antigravity-gemini-4-hydrogen[1m]", "Antigravity Gemini 4 Hydrogen", 1_000_000],
		["claude-antigravity-gemini-4-neon[1m]", "Antigravity Gemini 4 Neon", 1_000_000],
		["claude-antigravity-claude-opus-5.5[1m]", "Antigravity Claude Opus 5.5", 1_000_000],
		["claude-antigravity-claude-sonnet-5.5[1m]", "Antigravity Claude Sonnet 5.5", 1_000_000],
		["claude-opencode-deepseek-v4.1-flash-auto[1m]", "OpenCode DeepSeek V4.1 Flash Auto", 512_000],
	]),
];

function bridgeLanes(lanes: readonly (readonly [id: string, name: string, contextWindow: number])[]): Model<Api>[] {
	return lanes.map(([id, name, contextWindow]) => ({ ...SHARED_MODEL_FIELDS, id, name, contextWindow }));
}

export function createClaudeCodeProvider(streamSimple: StreamFunction<Api, SimpleStreamOptions>): Provider {
	return createProvider({
		id: CLAUDE_CODE_PROVIDER,
		name: "Claude Code",
		auth: { apiKey: { name: "Claude Code CLI", resolve: async () => ({ auth: {}, source: "claude CLI" }) } },
		models: CLAUDE_CODE_MODELS,
		api: { stream: streamSimple, streamSimple },
	});
}
