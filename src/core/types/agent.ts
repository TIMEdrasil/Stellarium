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
        type: 'function';
        function: {
            name: string;
            arguments: string;
        };
    }>;
}

/**
 * 运行时 Agent 执行上下文
 */
export interface YlemContext {
    sessionId: string;
    messages: YlemMessage[];
    /** 注入的业务定制知识/RAG 上下文 */
    businessKnowledge?: string[];
    /** 当前注册的可用工具 */
    tools: Map<string, YlemTool>;
    /** 运行时扩展元数据 */
    metadata: Record<string, any>;
}

/**
 * LLM 抽象 Runner 接口 (解耦具体的 LLM 客户端)
 */
export type LLMRunner = (
    messages: YlemMessage[],
    tools?: YlemTool[]
) => Promise<YlemMessage>;

/**
 * Agent 实例化选项
 */
export interface YlemAgentOptions {
    name?: string;
    /** 人设设定 */
    instructions?: string;
    /** 定制业务知识 (一键注入，让 Agent 懂业务) */
    businessKnowledge?: string[];
    /** 绑定的工具列表 */
    tools?: YlemTool[];
    /** LLM 执行闭包 */
    llmRunner: LLMRunner;
    /** ReAct 循环最大轮次，默认 10 */
    maxSteps?: number;
    /** 历史对话保留的最大轮次 (Turn)，默认 20 */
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