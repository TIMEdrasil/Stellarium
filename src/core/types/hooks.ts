import type { YlemContext } from "./context";

/**
 * Plugin interface for intercepting and observing Ylem agent lifecycle events.
 */
export interface YlemPlugin {
    name: string;
    version?: string;

    /** Triggered when the agent instance initializes */
    onInit?: (agent: any) => Promise<void> | void;

    /** Triggered right before cognitive execution starts with context ready */
    beforeExecute?: (context: YlemContext) => Promise<void> | void;

    /** Triggered every time a new streaming text token/delta arrives */
    onTextChunk?: (chunk: string, context: any) => Promise<void> | void;

    /** Triggered when LLM selects a tool to call */
    onToolSelect?: (
        toolName: string,
        rawArgs: unknown,
        context: YlemContext
    ) => Promise<void> | void;

    /** Triggered when a sensitive tool requires human approval */
    onHumanApprovalRequired?: (
        pending: { toolCallId: string; toolName: string; args: unknown },
        context: any
    ) => Promise<void> | void;

    /** Triggered right before executing a validated tool call */
    onToolExecute?: (
        toolName: string,
        parsedArgs: unknown,
        context: YlemContext
    ) => Promise<void> | void;

    /** Triggered after tool execution succeeds or returns observation */
    onToolResult?: (
        toolName: string,
        result: unknown,
        context: YlemContext
    ) => Promise<void> | void;

    /** Triggered after cognitive loop completes and final answer is produced */
    afterExecute?: (
        responseContent: string,
        context: YlemContext
    ) => Promise<void> | void;

    /** Triggered when any exception or safety guard error occurs */
    onError?: (error: Error, context: YlemContext) => Promise<void> | void;
}