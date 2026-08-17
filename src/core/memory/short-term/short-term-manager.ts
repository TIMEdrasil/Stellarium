import type { YlemMessage } from "../../types";
import type { IShortTermMemoryManager, ShortTermMemoryOptions } from "./types";

/**
 * In-memory Short-Term Memory Manager.
 * Implements FIFO sliding window with strict Turn-Aligned truncation.
 */
export class ShortTermMemoryManager implements IShortTermMemoryManager {
    private sessions = new Map<string, YlemMessage[]>();
    private maxTurns: number;
    private maxHistoryCharacters: number;

    constructor(options: ShortTermMemoryOptions = {}) {
        this.maxTurns = options.maxTurns ?? 10;
        this.maxHistoryCharacters = options.maxHistoryCharacters ?? 8000;
    }

    /**
     * Appends a message to the user's short-term memory stream and applies budget trimming.
     */
    public append(userId: string, message: YlemMessage): void {
        const history = this.sessions.get(userId) || [];
        history.push(message);
        this.sessions.set(userId, history);

        this.trimHistory(userId);
    }

    /**
     * Retrieves the current active conversation messages for the user.
     */
    public getMessages(userId: string): YlemMessage[] {
        return [...(this.sessions.get(userId) || [])];
    }

    /**
     * Clears all short-term conversation history for a specific user.
     */
    public clear(userId: string): void {
        this.sessions.delete(userId);
    }

    /**
     * Trims history based on maxTurns and maxHistoryCharacters.
     * Enforces Turn-Aligned truncation to avoid leaving orphan tool/assistant messages.
     */
    private trimHistory(userId: string): void {
        let history = this.sessions.get(userId) || [];
        if (history.length === 0) return;

        // 1. Turn-count truncation (Keep last maxTurns * 2 messages approximately)
        const maxMessageCount = this.maxTurns * 2;
        if (history.length > maxMessageCount) {
            history = history.slice(-maxMessageCount);
        }

        // 2. Character budget truncation
        while (history.length > 2 && this.calculateTotalChars(history) > this.maxHistoryCharacters) {
            // Drop oldest turn (2 messages)
            history.splice(0, 2);
        }

        // 3. Ensure conversation does not start with an orphan assistant or tool message
        while (history.length > 0 && history[0].role !== "user") {
            history.shift();
        }

        this.sessions.set(userId, history);
    }

    private calculateTotalChars(messages: YlemMessage[]): number {
        return messages.reduce((acc, msg) => acc + (msg.content?.length || 0), 0);
    }
}