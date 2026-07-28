import type { YlemPlugin, YlemContext } from "../types";

/**
 * Safely dispatches lifecycle events sequentially across registered plugins.
 */
export class HookDispatcher {
    private plugins: YlemPlugin[] = [];

    constructor(plugins: YlemPlugin[] = []) {
        this.plugins = [...plugins];
    }

    public registerPlugin(plugin: YlemPlugin): void {
        this.plugins.push(plugin);
    }

    public async dispatchBeforeExecute(context: YlemContext): Promise<void> {
        for (const plugin of this.plugins) {
            if (plugin.beforeExecute) {
                await plugin.beforeExecute(context);
            }
        }
    }

    /**
     * Dispatches real-time text token/chunk to plugins during streaming.
     */
    public async dispatchOnTextChunk(chunk: string, context: YlemContext): Promise<void> {
        for (const plugin of this.plugins) {
            if (plugin.onTextChunk) {
                await plugin.onTextChunk(chunk, context);
            }
        }
    }

    public async dispatchOnToolSelect(
        toolName: string,
        rawArgs: unknown,
        context: YlemContext
    ): Promise<void> {
        for (const plugin of this.plugins) {
            if (plugin.onToolSelect) {
                await plugin.onToolSelect(toolName, rawArgs, context);
            }
        }
    }

    public async dispatchOnToolExecute(
        toolName: string,
        parsedArgs: unknown,
        context: YlemContext
    ): Promise<void> {
        for (const plugin of this.plugins) {
            if (plugin.onToolExecute) {
                await plugin.onToolExecute(toolName, parsedArgs, context);
            }
        }
    }

    public async dispatchOnToolResult(
        toolName: string,
        result: unknown,
        context: YlemContext
    ): Promise<void> {
        for (const plugin of this.plugins) {
            if (plugin.onToolResult) {
                await plugin.onToolResult(toolName, result, context);
            }
        }
    }

    public async dispatchAfterExecute(
        responseContent: string,
        context: YlemContext
    ): Promise<void> {
        for (const plugin of this.plugins) {
            if (plugin.afterExecute) {
                await plugin.afterExecute(responseContent, context);
            }
        }
    }

    public async dispatchOnError(error: Error, context: YlemContext): Promise<void> {
        for (const plugin of this.plugins) {
            if (plugin.onError) {
                await plugin.onError(error, context);
            }
        }
    }

    public async dispatchOnHumanApprovalRequired(
        pending: { toolCallId: string; toolName: string; args: unknown },
        context: YlemContext
    ): Promise<void> {
        for (const plugin of this.plugins) {
            if (plugin.onHumanApprovalRequired) {
                await plugin.onHumanApprovalRequired(pending, context);
            }
        }
    }
}