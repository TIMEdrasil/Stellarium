import { Memory } from "mem0ai/oss";
import type { IMemoryEngine, MemoryOperationResult, MemorySearchOptions } from "../../../core/types";
import type { Mem0AdapterOptions } from "./types";

/**
 * Adapter wrapping Mem0 long-term memory engine to conform with Ylem's IMemoryEngine.
 */
export class Mem0MemoryAdapter implements IMemoryEngine {
    private client: Memory;
    private defaultUserId: string;

    constructor(options: Mem0AdapterOptions = {}) {
        this.client = new Memory({
            apiKey: options.apiKey || process.env.MEM0_API_KEY,
        });
        this.defaultUserId = options.defaultUserId || "default_user";
    }

    /**
     * Appends conversation content or fact to Mem0 storage.
     */
    public async addMemory(userId: string, content: string): Promise<MemoryOperationResult> {
        try {
            await this.client.add(content, { user_id: userId || this.defaultUserId });
            return { success: true };
        } catch (error: any) {
            return {
                success: false,
                message: error?.message || "Failed to persist memory to Mem0 engine.",
            };
        }
    }

    /**
     * Performs vector similarity search to fetch top-K relevant memories.
     */
    public async searchMemory(
        userId: string,
        query: string,
        options?: MemorySearchOptions
    ): Promise<string[]> {
        try {
            const results = await this.client.search(query, {
                user_id: userId || this.defaultUserId,
                limit: options?.limit ?? 5,
            });

            if (!Array.isArray(results)) {
                return [];
            }

            return results
                .map((item: any) => item.memory || item.text || "")
                .filter(Boolean);
        } catch {
            return [];
        }
    }

    /**
     * Clears all stored long-term memory records for the given user.
     */
    public async clearMemory(userId: string): Promise<void> {
        try {
            await this.client.deleteAll({ user_id: userId || this.defaultUserId });
        } catch {
            // Silently swallow clean-up errors
        }
    }
}