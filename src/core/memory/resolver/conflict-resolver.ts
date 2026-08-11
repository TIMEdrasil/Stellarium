import { BaseResolver } from "./base-resolver";
import type { ITierResolverStrategy } from "./strategies/tier-strategy.interface";
import { ProfileStrategy } from "./strategies/profile-strategy";
import { RuleStrategy } from "./strategies/rule-strategy";
import type { MemoryState, MemoryOperation, MemoryTier } from "../types";

/**
 * Dispatcher orchestrating tier-specific strategy execution for conflict resolution.
 */
export class ConflictResolver extends BaseResolver {
    private strategies: Map<MemoryTier, ITierResolverStrategy<any>> = new Map();

    constructor() {
        super();
        this.strategies.set("STATIC_PROFILE", new ProfileStrategy());
        this.strategies.set("PROCEDURAL_RULE", new RuleStrategy());
    }

    public registerStrategy(tier: MemoryTier, strategy: ITierResolverStrategy<any>): void {
        this.strategies.set(tier, strategy);
    }

    public resolveState(
        currentState: MemoryState,
        operations: MemoryOperation[]
    ): MemoryState {
        const nextState: MemoryState = {
            staticProfile: [...(currentState.staticProfile || [])],
            proceduralRules: [...(currentState.proceduralRules || [])],
            episodicTimeline: [...(currentState.episodicTimeline || [])],
            entityGraph: [...(currentState.entityGraph || [])],
        };

        for (const op of operations) {
            if (op.action === "NO_CHANGE") continue;

            const strategy = this.strategies.get(op.tier);
            if (!strategy) continue;

            switch (op.tier) {
                case "STATIC_PROFILE":
                    nextState.staticProfile = strategy.resolve(nextState.staticProfile, op);
                    break;
                case "PROCEDURAL_RULE":
                    nextState.proceduralRules = strategy.resolve(nextState.proceduralRules, op);
                    break;
            }
        }

        return nextState;
    }
}