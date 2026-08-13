import type { MemoryState } from "../types";
import type { RetrievalOptions, RetrievedMemoryResult } from "./types";

/**
 * Abstract Base Retriever contract for long-term memory query and prompt assembly.
 */
export abstract class BaseRetriever {
    /**
     * Retrieves relevant memories from MemoryState for a given user query.
     */
    public abstract retrieve(
        state: MemoryState,
        userQuery: string,
        options?: RetrievalOptions
    ): Promise<RetrievedMemoryResult>;
}