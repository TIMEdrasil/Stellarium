import type { YlemMessage } from '../types';
import type { IShortTermMemory, MemoryOptions } from '../types';

/**
 * Session-level short-term conversation memory manager.
 * Supports sliding window truncation by conversation turns.
 */
export class ShortTermMemory implements IShortTermMemory {
    private messages: YlemMessage[] = [];
    private maxHistoryTurns: number;

    constructor(options: MemoryOptions = {}) {
        this.maxHistoryTurns = options.maxHistoryTurns ?? 20;
    }

    public getMessages(): YlemMessage[] {
        return [...this.messages];
    }

    public addMessage(message: YlemMessage): void {
        this.messages.push(message);
    }

    public addMessages(messages: YlemMessage[]): void {
        this.messages.push(...messages);
    }

    public clear(): void {
        this.messages = [];
    }

    /**
     * Truncates conversation history to retain only the last N turns.
     * A "turn" is defined starting from a user input message.
     */
    public getTrimmedHistory(maxTurns?: number): YlemMessage[] {
        const turnsLimit = maxTurns ?? this.maxHistoryTurns;
        if (turnsLimit <= 0) return [];

        // Exclude system messages from sliding window calculation
        const conversation = this.messages.filter((m) => m.role !== 'system');

        let userTurnsSeen = 0;
        let startIndex = 0;

        for (let i = conversation.length - 1; i >= 0; i--) {
            if (conversation[i].role === 'user') {
                userTurnsSeen++;
                if (userTurnsSeen > turnsLimit) {
                    startIndex = i + 1;
                    break;
                }
            }
        }

        return conversation.slice(startIndex);
    }
}