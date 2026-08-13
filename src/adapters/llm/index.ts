import { DeepSeekRunner } from "./providers/";
import { GeminiRunner } from "./providers/";
import { ClaudeRunner } from "./providers/";
import type { LLMRunnerOptions } from "./types";

export * from "./types";
export * from "./base-llm-runner";
export * from "./providers";

export function createDeepSeekRunner(options?: LLMRunnerOptions) {
    return new DeepSeekRunner(options);
}

export function createClaudeRunner(options?: LLMRunnerOptions) {
    return new ClaudeRunner(options);
}

export function createGeminiRunner(options?: LLMRunnerOptions) {
    return new GeminiRunner(options);
}