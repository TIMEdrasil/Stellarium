import { BaseLLMRunner } from "../base-llm-runner";
import type { YlemMessage } from "../../../core/types";
import type { LLMRunnerOptions, LLMExecutionOptions, LLMResponse } from "../types";

/**
 * DeepSeek Provider Runner implementation.
 */
export class DeepSeekRunner extends BaseLLMRunner {
    constructor(options: LLMRunnerOptions = {}) {
        super({
            apiKey: options.apiKey || process.env.DEEPSEEK_API_KEY,
            model: options.model || "deepseek-chat",
            baseURL: options.baseURL || "https://api.deepseek.com/v1",
            timeout: options.timeout,
        });
    }

    public async chat(
        messages: YlemMessage[],
        options?: LLMExecutionOptions
    ): Promise<LLMResponse> {
        if (!this.apiKey) {
            throw new Error("[DeepSeekRunner] Missing API key.");
        }

        const response = await fetch(`${this.baseURL}/chat/completions`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${this.apiKey}`,
            },
            body: JSON.stringify({
                model: this.model,
                messages: messages.map((m) => ({ role: m.role, content: m.content })),
                temperature: options?.temperature ?? 0.7,
                max_tokens: options?.maxTokens,
            }),
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`[DeepSeekRunner] HTTP ${response.status}: ${errorText}`);
        }

        const data = (await response.json()) as any;
        const content = data.choices?.[0]?.message?.content || "";

        return {
            content,
            usage: {
                promptTokens: data.usage?.prompt_tokens,
                completionTokens: data.usage?.completion_tokens,
                totalTokens: data.usage?.total_tokens,
            },
            raw: data,
        };
    }
}