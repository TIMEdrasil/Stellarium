import type { YlemMessage, YlemContext, LLMRunner } from "./";

export type LoopStatus = "COMPLETED" | "PAUSED" | "ERROR";

export interface PendingApproval {
    toolCallId: string;
    toolName: string;
    args: unknown;
}

export interface ReActLoopOptions {
    /** Maximum iteration turns allowed to prevent infinite execution loops */
    maxSteps?: number;
}

export interface ReActLoopResult {
    status: LoopStatus;
    /** Final assistant textual response */
    content: string;
    /** Total cognitive loops turns executed */
    stepsCount: number;
    /** Complete updated message array containing tool execution history */
    updatedMessages: YlemMessage[];
    /** Present only when status is PAUSED */
    pendingApproval?: PendingApproval;
}

export interface HumanApprovalDecision {
    approved: boolean;
    /** Optional reason if user rejects the execution */
    reason?: string;
}