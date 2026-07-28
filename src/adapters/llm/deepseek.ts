import type { LLMRunner, YlemMessage, YlemTool } from "../../core/types";
import type { DeepSeekRunnerOptions } from "./types";

/**
 * Creates an LLMRunner closure compatible with DeepSeek API / OpenAI specification.
 */
export function createDeepSeekRunner(options: DeepSeekRunnerOptions): LLMRunner {
    const apiKey = options.apiKey;
    const baseURL = options.baseURL || "https://api.deepseek.com";
    const model = options.model || "deepseek-chat";
    const temperature = options.temperature ?? 0.7;

    return async (messages: YlemMessage[], tools?: YlemTool[]): Promise<YlemMessage> => {
        // Translate Ylem Tools into standard OpenAI Function Calling schema
        const formattedTools =
            tools && tools.length > 0
                ? tools.map((tool) => ({
                    type: "function",
                    function: {
                        name: tool.name,
                        description: tool.description,
                        parameters: tool.parametersSchema,
                    },
                }))
                : undefined;

        const response = await fetch(`${baseURL}/chat/completions`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
                model,
                messages,
                tools: formattedTools,
                temperature,
            }),
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`DeepSeek API request failed (${response.status}): ${errorText}`);
        }

        const data = await response.json();
        const choice = data.choices?.[0]?.message;

        if (!choice) {
            throw new Error("DeepSeek API returned empty choice payload.");
        }

        return {
            role: "assistant",
            content: choice.content || "",
            tool_calls: choice.tool_calls,
        };
    };
}