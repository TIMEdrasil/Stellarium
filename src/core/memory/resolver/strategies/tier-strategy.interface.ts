import type { MemoryOperation, BaseMemoryItem } from "../../types";

/**
 * Strategy interface for resolving memory operations for a specific Tier.
 */
export interface ITierResolverStrategy<T extends BaseMemoryItem = BaseMemoryItem> {
    resolve(existingItems: T[], operation: MemoryOperation): T[];
}