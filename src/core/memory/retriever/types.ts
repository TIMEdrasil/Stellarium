import type { BaseMemoryItem, MemoryState } from "../types";

export interface RetrievalOptions {
    /** Minimum confidence score threshold (0.0 - 1.0). Default: 0.6 */
    minConfidence?: number;
    /** Max token/character budget estimate for prompt injection. Default: 2000 chars */
    maxCharacterBudget?: number;
    /** Max items to return per tier. Default: 10 */
    maxItemsPerTier?: number;
}

export interface RetrievedMemoryResult {
    /** Formatted Markdown snippet ready for System Prompt injection */
    systemPromptSnippet: string;
    /** Compact context string provided to Extractor as existingContext */
    extractorContextSnippet: string;
    /** Total items retrieved across all tiers */
    totalHitCount: number;
    /** Raw retrieved items grouped by tier */
    rawHits: {
        profiles: BaseMemoryItem[];
        rules: BaseMemoryItem[];
        episodes: BaseMemoryItem[];
        entities: BaseMemoryItem[];
    };
}