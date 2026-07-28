import type { YlemMessage } from './';

export interface MemoryOptions {
    /** Maximum conversation turns (User-Assistant pairs) to keep */
    maxHistoryTurns?: number;
}

export interface IShortTermMemory {
    getMessages(): YlemMessage[];
    addMessage(message: YlemMessage): void;
    addMessages(messages: YlemMessage[]): void;
    clear(): void;
    getTrimmedHistory(maxTurns?: number): YlemMessage[];
}