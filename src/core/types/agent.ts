import type { YlemTool } from './tool';
import type { YlemPlugin } from "./hooks";

export type Role = 'system' | 'user' | 'assistant' | 'tool';

export interface YlemMessage {
    role: Role;
    content: string;
    name?: string;
    tool_call_id?: string;
    tool_calls?: Array<{
        id: string;
        type: "function";
        function: {
            name: string;
            arguments: string;
        };
    }>;
}

export interface YlemContext {
    sessionId: string;
    messages: YlemMessage[];
    businessKnowledge?: string[];
    tools: Map<string, YlemTool>;
    metadata: Record<string, any>;
}

/**
 * Text delta chunk stream callback signature
 */
export type OnChunkCallback = (chunk: string) => void;

export type LLMRunner = (
    messages: YlemMessage[],
    tools?: YlemTool[],
    onChunk?: OnChunkCallback
) => Promise<YlemMessage>;

export interface YlemAgentOptions {
    name?: string;
    instructions?: string;
    businessKnowledge?: string[];
    tools?: YlemTool[];
    llmRunner: LLMRunner;
    maxSteps?: number;
    maxHistoryTurns?: number;
}

export interface YlemAgentOptions {
    name?: string;
    instructions?: string;
    businessKnowledge?: string[];
    tools?: YlemTool[];
    llmRunner: LLMRunner;
    maxSteps?: number;
    maxHistoryTurns?: number;
    /** Registered plugins for observing lifecycle events */
    plugins?: YlemPlugin[];
}

