import type { YlemMessage } from "../../core/types";

export interface LLMRunnerOptions {
    apiKey?: string;
    model?: string;
    baseURL?: string;
    timeout?: number;
}

export interface LLMExecutionOptions {
    temperature?: number;
    maxTokens?: number;
    stream?: boolean;
    tools?: any[];
    [key: string]: any;
}

export interface LLMResponse {
    content: string;
    toolCalls?: LLMToolCall[];
    usage?: {
        promptTokens?: number;
        completionTokens?: number;
        totalTokens?: number;
    };
    raw?: any;
}

/**
 * Unified Runner Contract for Ylem Engine.
 */
export interface ILLMRunner {
    chat(messages: YlemMessage[], options?: LLMExecutionOptions): Promise<LLMResponse>;
}