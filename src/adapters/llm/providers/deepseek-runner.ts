import { BaseLLMRunner } from "../base-llm-runner";
import type { YlemMessage } from "../../../core/types";
import type { LLMRunnerOptions, LLMExecutionOptions, LLMResponse, LLMToolCall } from "../types";

/**
 * DeepSeek Provider Runner implementation with native Tool Calling support.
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

        // 1. Assemble Request Payload
        const payload: Record<string, any> = {
            model: this.model,
            messages: messages.map((m) => ({
                role: m.role,
                content: m.content,
            })),
            temperature: options?.temperature ?? 0.7,
            max_tokens: options?.maxTokens,
        };

        // 💡 2. Inject Tools and Tool Choice if provided
        if (options?.tools && options.tools.length > 0) {
            payload.tools = options.tools;
            payload.tool_choice = options.toolChoice ?? "auto";
        }

        const response = await fetch(`${this.baseURL}/chat/completions`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${this.apiKey}`,
            },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`[DeepSeekRunner] HTTP ${response.status}: ${errorText}`);
        }

        const data = (await response.json()) as any;
        const message = data.choices?.[0]?.message;
        const content = message?.content || "";

        // 💡 3. Parse and extract Tool Calls from API response
        let toolCalls: LLMToolCall[] | undefined;
        if (Array.isArray(message?.tool_calls) && message.tool_calls.length > 0) {
            toolCalls = message.tool_calls.map((tc: any) => ({
                id: tc.id,
                name: tc.function?.name || "",
                arguments: tc.function?.arguments || "{}",
            }));
        }

        return {
            content,
            toolCalls,
            usage: {
                promptTokens: data.usage?.prompt_tokens,
                completionTokens: data.usage?.completion_tokens,
                totalTokens: data.usage?.total_tokens,
            },
            raw: data,
        };
    }
}