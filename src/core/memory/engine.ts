import { ThreeGateExtractor } from "./extractor/three-gate-extractor";
import { ConflictResolver } from "./resolver/conflict-resolver";
import { JsonFileStorage } from "./storage/json-file-storage";
import { HeuristicRetriever } from "./retriever/heuristic-retriever";
import type { ILLMRunner } from "../../adapters/llm/types";
import type { MemoryState } from "./types";
import type { RetrievedMemoryResult } from "./retriever/types";

export interface NativeMemoryEngineOptions {
    /** Unified LLM Runner used by 3-Gate Extractor */
    llmRunner: ILLMRunner;
    /** Storage directory for memory JSON files. Default: "./.data/memory" */
    storageDir?: string;
}

export interface PreparedContext {
    /** Current full memory state loaded from storage */
    state: MemoryState;
    /** Retrieved memory snippet ready for System Prompt injection */
    systemPromptSnippet: string;
    /** Compact memory context snippet for Extractor's existingContext */
    extractorContextSnippet: string;
}

/**
 * Unified High-Level Facade Engine for Long-Term Memory Lifecycle Management.
 * Encapsulates Retrieval, Extraction, Conflict Resolution, and Storage.
 */
export class NativeMemoryEngine {
    private extractor: ThreeGateExtractor;
    private resolver: ConflictResolver;
    private storage: JsonFileStorage;
    private retriever: HeuristicRetriever;

    constructor(options: NativeMemoryEngineOptions) {
        this.extractor = new ThreeGateExtractor(options.llmRunner);
        this.resolver = new ConflictResolver();
        this.storage = new JsonFileStorage({ storageDir: options.storageDir });
        this.retriever = new HeuristicRetriever();
    }

    /**
     * [Read Path] Called before Agent invocation.
     * Loads disk state and retrieves relevant long-term memories for prompt injection.
     */
    public async prepareContext(userId: string, userQuery: string): Promise<PreparedContext> {
        const state = await this.storage.loadState(userId);
        const retrieval: RetrievedMemoryResult = await this.retriever.retrieve(state, userQuery);

        return {
            state,
            systemPromptSnippet: retrieval.systemPromptSnippet,
            extractorContextSnippet: retrieval.extractorContextSnippet,
        };
    }

    /**
     * [Write Path] Called after Agent invocation.
     * Extracts incremental memories, resolves state transitions, and persists to disk.
     * Designed to run gracefully (non-blocking errors).
     */
    public async digestTurn(
        userId: string,
        userQuery: string,
        assistantReply: string,
        existingContext = "None"
    ): Promise<MemoryState> {
        try {
            // 1. Load latest state from disk
            const currentState = await this.storage.loadState(userId);

            // 2. Perform 3-Gate Extraction
            const extraction = await this.extractor.extract(
                userQuery,
                assistantReply,
                existingContext
            );

            // 3. Skip persistence if no memory changes detected
            if (!extraction.hasMemoryToExtract || extraction.operations.length === 0) {
                return currentState;
            }

            // 4. Resolve state changes and write back to disk
            const nextState = this.resolver.resolveState(currentState, extraction.operations);
            await this.storage.saveState(userId, nextState);

            return nextState;
        } catch (error: any) {
            console.error(`[NativeMemoryEngine] Digest turn failed for user ${userId}:`, error?.message);
            // Graceful fallback: return current state without crashing main execution thread
            return await this.storage.loadState(userId);
        }
    }

    /**
     * Helper to clear memory for a given user.
     */
    public async clearUserMemory(userId: string): Promise<void> {
        await this.storage.clearState(userId);
    }
}