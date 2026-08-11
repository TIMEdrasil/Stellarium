import { BaseExtractor } from "./base-extractor";
import { BUILD_THREE_GATE_PROMPT } from "./prompts/three-gate-prompt";
import type { ExtractionResult } from "../types";

/**
 * Concrete implementation of 3-Gate Memory Extractor.
 */
export class ThreeGateExtractor extends BaseExtractor {
    public async extract(
        userQuery: string,
        assistantReply: string,
        existingContext = "None"
    ): Promise<ExtractionResult> {
        const prompt = BUILD_THREE_GATE_PROMPT(userQuery, assistantReply, existingContext);

        try {
            const rawResponse = await this.invokeLLM([
                { role: "system", content: prompt },
            ]);

            return this.parseJsonResponse<ExtractionResult>(rawResponse);
        } catch (error) {
            // Log extraction debug details instead of completely swallowing errors
            console.warn(`[ThreeGateExtractor] Extraction failed or filtered out: ${error?.message}`);

            // Graceful fallback on extraction error or malformed JSON
            return {
                hasMemoryToExtract: false,
                operations: [],
            };
        }
    }
}