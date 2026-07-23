import { describe, it, expect } from 'vitest';
import { OpenAIPlugin } from '../../src';
import { YlemContext } from '../../src';

describe('OpenAI Plugin Unit Tests', () => {
    it('should initialize correctly and write provider to context', async () => {
        const plugin = new OpenAIPlugin({});
        const context: YlemContext = {
            userInput: 'Hello AI',
            userId: 'user_test',
            metadata: {},
            state: new Map(),
        };

        await plugin.beforeExecute(context);
        expect(context.state.get('llm_provider')).toBe('openai');
    });
});