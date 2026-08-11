import type { MemoryState, MemoryOperation } from "../types";

/**
 * Abstract Base Resolver contract for memory state calculation.
 */
export abstract class BaseResolver {
    /**
     * Resolves a batch of memory operations against current MemoryState.
     */
    public abstract resolveState(
        currentState: MemoryState,
        operations: MemoryOperation[]
    ): MemoryState;
}