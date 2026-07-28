import type { YlemMessage, YlemContext, LLMRunner } from "./";

export interface ReActLoopOptions {
    /** Maximum iteration turns allowed to prevent infinite execution loops */
    maxSteps?: number;
}

export interface ReActLoopResult {
    /** Final assistant textual response */
    content: string;
    /** Total cognitive loops turns executed */
    stepsCount: number;
    /** Complete updated message array containing tool execution history */
    updatedMessages: YlemMessage[];
}