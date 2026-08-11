import fs from "node:fs/promises";
import path from "node:path";
import { BaseStorage } from "./base-storage";
import type { MemoryState } from "../types";

export interface JsonFileStorageOptions {
    /** Directory path to store memory JSON files. Default: "./.data/memory" */
    storageDir?: string;
}

/**
 * Pure Node.js fs-based storage driver with zero C++ native dependencies.
 */
export class JsonFileStorage extends BaseStorage {
    private storageDir: string;

    constructor(options: JsonFileStorageOptions = {}) {
        super();
        this.storageDir = path.resolve(process.cwd(), options.storageDir || "./.data/memory");
    }

    private getFilePath(userId: string): string {
        const safeUserId = userId.replace(/[^a-zA-Z0-9_-]/g, "_");
        return path.join(this.storageDir, `${safeUserId}.json`);
    }

    private getInitialState(): MemoryState {
        return {
            staticProfile: [],
            proceduralRules: [],
            episodicTimeline: [],
            entityGraph: [],
        };
    }

    private async ensureDir(): Promise<void> {
        try {
            await fs.mkdir(this.storageDir, { recursive: true });
        } catch {
            // Directory already exists or creation ignored
        }
    }

    public async loadState(userId: string): Promise<MemoryState> {
        await this.ensureDir();
        const filePath = this.getFilePath(userId);

        try {
            const rawContent = await fs.readFile(filePath, "utf-8");
            const parsed = JSON.parse(rawContent) as MemoryState;
            return {
                staticProfile: parsed.staticProfile || [],
                proceduralRules: parsed.proceduralRules || [],
                episodicTimeline: parsed.episodicTimeline || [],
                entityGraph: parsed.entityGraph || [],
            };
        } catch {
            // Return fresh state if file does not exist or is corrupted
            return this.getInitialState();
        }
    }

    public async saveState(userId: string, state: MemoryState): Promise<void> {
        await this.ensureDir();
        const filePath = this.getFilePath(userId);
        await fs.writeFile(filePath, JSON.stringify(state, null, 2), "utf-8");
    }

    public async clearState(userId: string): Promise<void> {
        const filePath = this.getFilePath(userId);
        try {
            await fs.unlink(filePath);
        } catch {
            // File already removed
        }
    }
}