import { BaseLLMRunner } from "../base-llm-runner";
import type { YlemMessage } from "../../../core/types";
import type { LLMRunnerOptions, LLMExecutionOptions, LLMResponse } from "../types";

/**
 * Anthropic Claude Provider Runner implementation.
 */
export class ClaudeRunner extends BaseLLMRunner {
    constructor(options: LLMRunnerOptions = {}) {
        super({
            apiKey: options.apiKey || process.env.ANTHROPIC_API_KEY,
            model: options.model || "claude-3-5-sonnet-20241022",
            baseURL: options.baseURL || "https://api.anthropic.com/v1",
            timeout: options.timeout,
        });
    }

    public async chat(
        messages: YlemMessage[],
        options?: LLMExecutionOptions
    ): Promise<LLMResponse> {
        // Automatically extract system prompt using BaseLLMRunner utility
        const { systemPrompt, conversationMessages } = this.extractSystemPrompt(messages);

        const response = await fetch(`${this.baseURL}/messages`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-api-key": this.apiKey,
                "anthropic-version": "2023-06-01",
            },
            body: JSON.stringify({
                model: this.model,
                system: systemPrompt, // Vendor-specific top-level argument
                messages: conversationMessages.map((m) => ({
                    role: m.role === "assistant" ? "assistant" : "user",
                    content: m.content,
                })),
                max_tokens: options?.maxTokens || 4096,
                temperature: options?.temperature ?? 0.7,
            }),
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`[ClaudeRunner] HTTP ${response.status}: ${errorText}`);
        }

        const data = (await response.json()) as any;
        return {
            content: data.content?.[0]?.text || "",
            usage: {
                promptTokens: data.usage?.input_tokens,
                completionTokens: data.usage?.output_tokens,
            },
            raw: data,
        };
    }
}