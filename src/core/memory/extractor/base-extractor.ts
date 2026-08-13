import type { ILLMRunner } from "../../../adapters/llm/types";
import type { YlemMessage } from "../../types";
import type { ExtractionResult } from "../types";

/**
 * Abstract Base Class providing common LLM interaction,
 * robust JSON repair, and graceful fallback handling for memory extractors.
 */
export abstract class BaseExtractor {
    protected llmRunner: ILLMRunner;

    constructor(llmRunner: ILLMRunner) {
        this.llmRunner = llmRunner;
    }

    /**
     * Extracts structured memory operations from a single dialogue turn.
     */
    public abstract extract(
        userQuery: string,
        assistantReply: string,
        existingContext?: string
    ): Promise<ExtractionResult>;

    /**
     * Invokes the unified LLM runner standard chat interface.
     */
    protected async invokeLLM(messages: YlemMessage[]): Promise<string> {
        const response = await this.llmRunner.chat(messages, {
            temperature: 0.1, // Low temperature for deterministic JSON extraction
        });
        return response.content;
    }

    /**
     * Robustly extracts and parses JSON object from LLM raw text response.
     */
    protected parseJsonResponse<T>(rawText: string): T {
        const jsonMatch = rawText.match(/\{[\s\S]*\}/);

        if (!jsonMatch) {
            throw new Error(`No JSON object found in raw LLM response: ${rawText}`);
        }

        try {
            return JSON.parse(jsonMatch[0]) as T;
        } catch (error: any) {
            throw new Error(`Failed to parse extracted JSON object: ${error?.message}\nRaw Text: ${rawText}`);
        }
    }
}