import type { YlemMessage } from '../types';
import type { PromptAssemblerOptions, AssemblePromptParams } from '../types';

/**
 * Assemblies layered system prompts by combining agent persona,
 * business knowledge rules, and chat history.
 */
export class PromptAssembler {
    private instructions: string;
    private businessKnowledge: string[];

    constructor(options: PromptAssemblerOptions = {}) {
        this.instructions = options.instructions || 'You are a helpful and intelligent AI assistant.';
        this.businessKnowledge = options.businessKnowledge || [];
    }

    /**
     * Constructs system prompt string incorporating instructions and custom business knowledge.
     */
    public assembleSystemPrompt(): string {
        const sections: string[] = [];

        // Layer 1: Persona & Instructions
        sections.push(`## Core Instructions\n${this.instructions}`);

        // Layer 2: Business Knowledge Injection
        if (this.businessKnowledge.length > 0) {
            const knowledgeText = this.businessKnowledge
                .map((item, index) => `${index + 1}. ${item}`)
                .join('\n');
            sections.push(`## Custom Business Rules & Domain Knowledge\n${knowledgeText}`);
        }

        return sections.join('\n\n');
    }

    /**
     * Assembles complete YlemMessage array ready for LLM consumption.
     */
    public assembleMessages(params: AssemblePromptParams): YlemMessage[] {
        const result: YlemMessage[] = [];

        // 1. Inject System Prompt at root
        result.push({
            role: 'system',
            content: this.assembleSystemPrompt(),
        });

        // 2. Append Trimmed Conversation History
        result.push(...params.historyMessages);

        // 3. Append Current User Input if explicitly provided
        if (params.userInput) {
            result.push({
                role: 'user',
                content: params.userInput,
            });
        }

        return result;
    }
}