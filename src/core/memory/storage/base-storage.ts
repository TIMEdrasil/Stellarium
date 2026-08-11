import type { MemoryState } from "../types";

/**
 * Abstract Base Storage driver for long-term memory state persistence.
 */
export abstract class BaseStorage {
    /**
     * Loads the stored MemoryState from persistent storage.
     */
    public abstract loadState(userId: string): Promise<MemoryState>;

    /**
     * Saves the updated MemoryState back to persistent storage.
     */
    public abstract saveState(userId: string, state: MemoryState): Promise<void>;

    /**
     * Purges memory state for a given user.
     */
    public abstract clearState(userId: string): Promise<void>;
}