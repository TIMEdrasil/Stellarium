import type { YlemMessage } from "../../types";

export interface ShortTermMemoryOptions {
    /** Maximum number of dialogue turns (User-Assistant pairs) to retain. Default: 10 */
    maxTurns?: number;
    /** Maximum character budget for history messages. Default: 8000 */
    maxHistoryCharacters?: number;
}

export interface IShortTermMemoryManager {
    append(userId: string, message: YlemMessage): void;
    getMessages(userId: string): YlemMessage[];
    clear(userId: string): void;
}