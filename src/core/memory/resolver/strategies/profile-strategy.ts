import type { ITierResolverStrategy } from "./tier-strategy.interface";
import type { StaticProfileItem, MemoryOperation } from "../../types";

/**
 * Strategy implementation for STATIC_PROFILE memory tier.
 */
export class ProfileStrategy implements ITierResolverStrategy<StaticProfileItem> {
    public resolve(
        existingItems: StaticProfileItem[] = [],
        operation: MemoryOperation
    ): StaticProfileItem[] {
        const now = new Date().toISOString();
        const items = [...existingItems];
        const targetKey = operation.targetKey.toLowerCase();
        const existingIndex = items.findIndex((item) => item.key.toLowerCase() === targetKey);

        if (operation.action === "DELETE") {
            if (existingIndex !== -1) {
                items.splice(existingIndex, 1);
            }
            return items;
        }

        if (existingIndex !== -1) {
            // Update existing record
            const item = items[existingIndex];
            items[existingIndex] = {
                ...item,
                value: operation.content,
                confidence: operation.confidence,
                updatedAt: now,
                hitCount: item.hitCount + 1,
            };
        } else if (operation.action === "ADD" || operation.action === "UPDATE") {
            // Append new record
            items.push({
                id: `prof_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
                key: operation.targetKey,
                value: operation.content,
                confidence: operation.confidence,
                createdAt: now,
                updatedAt: now,
                hitCount: 1,
            });
        }

        return items;
    }
}