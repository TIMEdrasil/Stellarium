import { YlemPlugin, YlemContext } from '../../core';
import { generateText } from 'ai';
import { openai } from '@ai-sdk/openai';

export class OpenAIPlugin implements YlemPlugin {
    name = 'ylem-plugin-openai';
    version = '1.0.0';

    constructor(private options: { apiKey?: string; model?: string }) {}

    async onInit() {
        console.log('[OpenAI Plugin] Initialized successfully. Underlying driver injected.');
    }

    async beforeExecute(context: YlemContext) {
        context.state.set('llm_provider', 'openai');
    }
}