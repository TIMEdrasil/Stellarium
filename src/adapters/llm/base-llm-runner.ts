import type { YlemMessage } from "../../core/types";
import type { ILLMRunner, LLMRunnerOptions, LLMExecutionOptions, LLMResponse } from "./types";

/**
 * Abstract Base Class for LLM Runners providing common message transformation utilities.
 */
export abstract class BaseLLMRunner implements ILLMRunner {
    protected apiKey: string;
    protected model: string;
    protected baseURL?: string;
    protected timeout: number;

    constructor(options: LLMRunnerOptions) {
        this.apiKey = options.apiKey || "";
        this.model = options.model || "";
        this.baseURL = options.baseURL;
        this.timeout = options.timeout || 30000;
    }

    /**
     * Unified entry point required by ILLMRunner contract.
     */
    public abstract chat(
        messages: YlemMessage[],
        options?: LLMExecutionOptions
    ): Promise<LLMResponse>;

    /**
     * Helper: Extract and separate system prompt from conversation messages.
     * Useful for vendors like Anthropic Claude or Gemini that treat system prompts uniquely.
     */
    protected extractSystemPrompt(messages: YlemMessage[]): {
        systemPrompt: string | undefined;
        conversationMessages: YlemMessage[];
    } {
        const systemMsgs = messages.filter((m) => m.role === "system");
        const conversationMessages = messages.filter((m) => m.role !== "system");
        const systemPrompt = systemMsgs.map((m) => m.content).join("\n\n") || undefined;

        return { systemPrompt, conversationMessages };
    }

    /**
     * Helper: Ensure text extraction safely handles strings or object responses.
     */
    protected normalizeTextOutput(raw: any): string {
        if (typeof raw === "string") return raw;
        if (raw?.content && typeof raw.content === "string") return raw.content;
        return JSON.stringify(raw);
    }
}