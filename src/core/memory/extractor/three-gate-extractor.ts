import { BaseExtractor } from "./base-extractor";
import {
    THREE_GATE_SYSTEM_INSTRUCTION,
    BUILD_THREE_GATE_USER_PAYLOAD,
} from "./prompts/three-gate-prompt";
import type { ExtractionResult } from "../types";

/**
 * Concrete implementation of 3-Gate Memory Extractor using standardized ILLMRunner.
 */
export class ThreeGateExtractor extends BaseExtractor {
    public async extract(
        userQuery: string,
        assistantReply: string,
        existingContext = "None"
    ): Promise<ExtractionResult> {
        const userPayload = BUILD_THREE_GATE_USER_PAYLOAD(userQuery, assistantReply, existingContext);

        try {
            // Standard multi-message payload: system rule + user input payload
            const rawResponse = await this.invokeLLM([
                { role: "system", content: THREE_GATE_SYSTEM_INSTRUCTION },
                { role: "user", content: userPayload },
            ]);

            return this.parseJsonResponse<ExtractionResult>(rawResponse);
        } catch (error: any) {
            console.warn(`[ThreeGateExtractor] Extraction failed or filtered out: ${error?.message}`);
            return {
                hasMemoryToExtract: false,
                operations: [],
            };
        }
    }
}