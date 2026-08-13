import { BaseLLMRunner } from "../base-llm-runner";
import type { YlemMessage } from "../../../core/types";
import type { LLMRunnerOptions, LLMExecutionOptions, LLMResponse } from "../types";

/**
 * Google Gemini Provider Runner implementation.
 * Handles transform logic for Gemini's contents/parts payload and systemInstruction.
 */
export class GeminiRunner extends BaseLLMRunner {
    constructor(options: LLMRunnerOptions = {}) {
        super({
            apiKey: options.apiKey || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY,
            model: options.model || "gemini-1.5-flash",
            baseURL: options.baseURL || "https://generativelanguage.googleapis.com/v1beta/models",
            timeout: options.timeout,
        });
    }

    public async chat(
        messages: YlemMessage[],
        options?: LLMExecutionOptions
    ): Promise<LLMResponse> {
        if (!this.apiKey) {
            throw new Error("[GeminiRunner] Missing Google/Gemini API key.");
        }

        // 1. Separate system prompt from standard dialogue messages
        const { systemPrompt, conversationMessages } = this.extractSystemPrompt(messages);

        // 2. Map standard messages to Gemini's format ('assistant' -> 'model')
        const contents = conversationMessages.map((m) => ({
            role: m.role === "assistant" ? "model" : "user",
            parts: [{ text: m.content }],
        }));

        // 3. Build Gemini REST API Payload
        const payload: Record<string, any> = {
            contents,
            generationConfig: {
                temperature: options?.temperature ?? 0.7,
                maxOutputTokens: options?.maxTokens,
            },
        };

        // Attach systemInstruction if present
        if (systemPrompt) {
            payload.systemInstruction = {
                parts: [{ text: systemPrompt }],
            };
        }

        const url = `${this.baseURL}/${this.model}:generateContent?key=${this.apiKey}`;

        const response = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`[GeminiRunner] HTTP ${response.status}: ${errorText}`);
        }

        const data = (await response.json()) as any;

        // 4. Extract generated text and token metadata from Gemini's response schema
        const candidate = data.candidates?.[0];
        const content = candidate?.content?.parts?.[0]?.text || "";

        return {
            content,
            usage: {
                promptTokens: data.usageMetadata?.promptTokenCount,
                completionTokens: data.usageMetadata?.candidatesTokenCount,
                totalTokens: data.usageMetadata?.totalTokenCount,
            },
            raw: data,
        };
    }
}