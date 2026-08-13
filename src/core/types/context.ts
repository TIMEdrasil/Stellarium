import type { YlemMessage, YlemTool } from './';

export interface PromptAssemblerOptions {
    /** Agent persona instructions */
    instructions?: string;
    /** Custom business knowledge / RAG rules to inject */
    businessKnowledge?: string[];
}

export interface AssemblePromptParams {
    /** Current session trimmed message history */
    historyMessages: YlemMessage[];
    /** Registered agent tools map */
    tools?: Map<string, YlemTool>;
    /** Latest incoming user input string */
    userInput?: string;
}