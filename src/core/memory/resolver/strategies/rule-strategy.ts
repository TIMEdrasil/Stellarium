import type { ITierResolverStrategy } from "./tier-strategy.interface";
import type { ProceduralRuleItem, MemoryOperation } from "../../types";

/**
 * Strategy implementation for PROCEDURAL_RULE memory tier.
 */
export class RuleStrategy implements ITierResolverStrategy<ProceduralRuleItem> {
    public resolve(
        existingItems: ProceduralRuleItem[] = [],
        operation: MemoryOperation
    ): ProceduralRuleItem[] {
        const now = new Date().toISOString();
        const items = [...existingItems];
        const targetKey = operation.targetKey.toLowerCase();
        const existingIndex = items.findIndex(
            (item) => item.condition.toLowerCase() === targetKey
        );

        if (operation.action === "DELETE") {
            if (existingIndex !== -1) {
                items.splice(existingIndex, 1);
            }
            return items;
        }

        if (existingIndex !== -1) {
            const item = items[existingIndex];
            items[existingIndex] = {
                ...item,
                actionDirective: operation.content,
                confidence: operation.confidence,
                updatedAt: now,
                hitCount: item.hitCount + 1,
            };
        } else if (operation.action === "ADD" || operation.action === "UPDATE") {
            items.push({
                id: `rule_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
                condition: operation.targetKey,
                actionDirective: operation.content,
                confidence: operation.confidence,
                createdAt: now,
                updatedAt: now,
                hitCount: 1,
            });
        }

        return items;
    }
}