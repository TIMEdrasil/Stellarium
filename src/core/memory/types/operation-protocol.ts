import type { MemoryTier } from "./memory-model";

export type MemoryAction = "ADD" | "UPDATE" | "DELETE" | "NO_CHANGE";

export interface MemoryOperation {
    tier: MemoryTier;
    action: MemoryAction;
    targetKey: string;
    content: string;
    confidence: number;
    reasoning?: string;
}

export interface ExtractionResult {
    hasMemoryToExtract: boolean;
    operations: MemoryOperation[];
}