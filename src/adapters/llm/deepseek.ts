import type { LLMRunner, YlemMessage, YlemTool, OnChunkCallback } from "../../core";
import type { DeepSeekRunnerOptions } from "./types";

/**
 * Creates a streaming-capable LLMRunner using DeepSeek OpenAI-compatible API.
 */
export function createDeepSeekRunner(options: DeepSeekRunnerOptions): LLMRunner {
    const apiKey = options.apiKey;
    const baseURL = options.baseURL || "https://api.deepseek.com";
    const model = options.model || "deepseek-chat";
    const temperature = options.temperature ?? 0.7;

    return async (
        messages: YlemMessage[],
        tools?: YlemTool[],
        onChunk?: OnChunkCallback
    ): Promise<YlemMessage> => {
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
                stream: true, // Enable Server-Sent Events stream
            }),
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`DeepSeek API streaming request failed (${response.status}): ${errorText}`);
        }

        if (!response.body) {
            throw new Error("DeepSeek API returned empty response body stream.");
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder("utf-8");

        let fullContent = "";
        const toolCallsMap: Map<number, { id: string; name: string; arguments: string }> = new Map();
        let buffer = "";

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() || "";

            for (const line of lines) {
                const trimmed = line.trim();
                if (!trimmed || !trimmed.startsWith("data: ")) continue;

                const dataStr = trimmed.replace(/^data:\s*/, "");
                if (dataStr === "[DONE]") break;

                try {
                    const parsed = JSON.parse(dataStr);
                    const delta = parsed.choices?.[0]?.delta;
                    if (!delta) continue;

                    // Handle text chunk stream
                    if (delta.content) {
                        fullContent += delta.content;
                        if (onChunk) {
                            onChunk(delta.content);
                        }
                    }

                    // Handle streaming tool call chunks assembly
                    if (delta.tool_calls) {
                        for (const tc of delta.tool_calls) {
                            const index = tc.index ?? 0;
                            if (!toolCallsMap.has(index)) {
                                toolCallsMap.set(index, {
                                    id: tc.id || `call_${Date.now()}`,
                                    name: tc.function?.name || "",
                                    arguments: "",
                                });
                            }
                            const existing = toolCallsMap.get(index)!;
                            if (tc.id) existing.id = tc.id;

                            // FIX: Avoid duplicate tool name concatenation across SSE chunks
                            if (tc.function?.name) {
                                if (!existing.name) {
                                    existing.name = tc.function.name;
                                } else if (!existing.name.endsWith(tc.function.name)) {
                                    existing.name += tc.function.name;
                                }
                            }

                            if (tc.function?.arguments) {
                                existing.arguments += tc.function.arguments;
                            }
                        }
                    }
                } catch {
                    // Ignore malformed JSON lines gracefully
                }
            }
        }

        const compiledToolCalls = Array.from(toolCallsMap.values()).map((item) => ({
            id: item.id,
            type: "function" as const,
            function: {
                name: item.name,
                arguments: item.arguments,
            },
        }));

        return {
            role: "assistant",
            content: fullContent,
            tool_calls: compiledToolCalls.length > 0 ? compiledToolCalls : undefined,
        };
    };
}