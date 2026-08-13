import type { YlemMessage } from "../types";

export interface ShortTermMemoryOptions {
    maxHistoryTurns?: number;
}

/**
 * Manages active session conversation history and sliding window trimming.
 */
export class ShortTermMemory {
    private messages: YlemMessage[] = [];
    private maxHistoryTurns: number;

    constructor(options: ShortTermMemoryOptions = {}) {
        this.maxHistoryTurns = options.maxHistoryTurns || 10;
    }

    public addMessage(message: YlemMessage): void {
        this.messages.push(message);
    }

    public getMessages(): YlemMessage[] {
        return [...this.messages];
    }

    public getTrimmedHistory(): YlemMessage[] {
        const maxMessages = this.maxHistoryTurns * 2;
        if (this.messages.length <= maxMessages) {
            return [...this.messages];
        }
        return this.messages.slice(-maxMessages);
    }

    public clear(): void {
        this.messages = [];
    }
}