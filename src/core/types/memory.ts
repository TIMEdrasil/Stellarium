export interface MemorySearchOptions {
    limit?: number;
    threshold?: number;
}

export interface MemoryOperationResult {
    success: boolean;
    message?: string;
}

/**
 * Unified contract interface for Ylem Long-Term Memory Engines.
 */
export interface IMemoryEngine {
    /**
     * Extracts and persists long-term memory records for a given user.
     */
    addMemory(userId: string, content: string): Promise<MemoryOperationResult>;

    /**
     * Searches for relevant long-term memories matching the context query.
     */
    searchMemory(userId: string, query: string, options?: MemorySearchOptions): Promise<string[]>;

    /**
     * Purges all stored long-term memories associated with the specified user.
     */
    clearMemory(userId: string): Promise<void>;
}