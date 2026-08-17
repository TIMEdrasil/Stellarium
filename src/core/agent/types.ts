import type { ILLMRunner } from "../../adapters/llm/types";
import type { NativeMemoryEngine } from "../memory/engine";
import type { YlemTool } from "../tooling/types";

export interface YlemAgentOptions {
    name?: string;
    systemPrompt?: string;
    llmRunner: ILLMRunner;
    memoryEngine?: NativeMemoryEngine;
    tools?: YlemTool[];
    maxHistoryTurns?: number;
    maxToolSteps?: number; // default 5 step
    enableAsyncMemoryDigest?: boolean; // default true
}

export interface AgentExecutionResult {
    content: string;
    toolsExecuted: Array<{
        toolName: string;
        args: Record<string, any>;
        result: any;
        success: boolean;
        error?: string;
    }>;
}