import { describe, it, expect, vi } from 'vitest';
import { YlemAgent } from '../../src';
import { YlemPlugin, YlemContext } from '../../src';

describe('Ylem Core Agent Unit Tests', () => {
    it('should register plugins and trigger lifecycle hooks correctly', async () => {
        const agent = new YlemAgent();

        const mockInit = vi.fn();
        const mockBeforeExecute = vi.fn();

        const dummyPlugin: YlemPlugin = {
            name: 'test-plugin',
            version: '0.0.1',
            onInit: mockInit,
            beforeExecute: mockBeforeExecute,
        };

        agent.use(dummyPlugin);
        expect(mockInit).toHaveBeenCalledOnce();

        await agent.run('Hello Ylem', 'user_123');
        expect(mockBeforeExecute).toHaveBeenCalledOnce();
    });

    it('beforeExecute hook should modify context state correctly', async () => {
        const agent = new YlemAgent();

        const stateModifierPlugin: YlemPlugin = {
            name: 'state-modifier',
            version: '0.0.1',
            beforeExecute: (context: YlemContext) => {
                context.state.set('traced', true);
            },
        };

        agent.use(stateModifierPlugin);
        await agent.run('Test State', 'user_456');
    });
});