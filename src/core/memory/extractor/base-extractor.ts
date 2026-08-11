import type { LLMRunner } from "../../types";
import type { ExtractionResult } from "../types";

/**
 * Abstract base class providing common LLM interaction,
 * JSON repair, and graceful fallback handling for memory extractors.
 */
export abstract class BaseExtractor {
    protected llmRunner: LLMRunner;

    constructor(llmRunner: LLMRunner) {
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
     * Polymorphic runner invoker supporting both function and object-based LLMRunners.
     */
    protected async invokeLLM(messages: YlemMessage[]): Promise<string> {
        let rawResponse: any;

        const runner = this.llmRunner as any;

        if (typeof runner === "function") {
            // Case 1: LLMRunner is a direct function
            rawResponse = await runner(messages);
        } else if (typeof runner.chat === "function") {
            // Case 2: Object with .chat()
            rawResponse = await runner.chat(messages);
        } else if (typeof runner.predict === "function") {
            // Case 3: Object with .predict()
            rawResponse = await runner.predict(messages);
        } else if (typeof runner.run === "function") {
            // Case 4: Object with .run()
            rawResponse = await runner.run(messages);
        } else {
            throw new Error(
                `Unsupported LLMRunner format. Structure: ${Object.keys(runner || {}).join(", ")}`
            );
        }

        // Return extracted string content
        if (typeof rawResponse === "string") {
            return rawResponse;
        }
        if (rawResponse && typeof rawResponse.content === "string") {
            return rawResponse.content;
        }

        return JSON.stringify(rawResponse);
    }

    /**
     * Robustly extracts and parses JSON object from LLM raw response.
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