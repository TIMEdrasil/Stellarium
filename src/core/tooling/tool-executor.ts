import type { ToolRegistry } from "./tool-registry";
import type { ToolExecutionOptions, ToolExecutionResult } from "./types";

/**
 * Sandboxed Tool Executor with Timeout protection, Output Truncation,
 * and Self-Healing error feedback formatting.
 */
export class ToolExecutor {
    private registry: ToolRegistry;

    constructor(registry: ToolRegistry) {
        this.registry = registry;
    }

    /**
     * Executes a tool by name with arguments and encapsulates the response safely.
     */
    public async execute(
        toolName: string,
        args: Record<string, any> | string,
        options: ToolExecutionOptions = {}
    ): Promise<ToolExecutionResult> {
        const timeoutMs = options.timeoutMs ?? 15000;
        const maxChars = options.maxOutputCharacters ?? 4000;

        const tool = this.registry.get(toolName);
        if (!tool) {
            return {
                toolName,
                success: false,
                output: JSON.stringify({
                    error: true,
                    tool: toolName,
                    message: `Tool '${toolName}' not found in registry.`,
                }),
                error: `Tool '${toolName}' not found.`,
            };
        }

        // Parse arguments if provided as string
        let parsedArgs = args;
        if (typeof args === "string") {
            try {
                parsedArgs = JSON.parse(args);
            } catch {
                parsedArgs = { raw: args };
            }
        }

        try {
            // Execute with Timeout protection
            const rawResult = await Promise.race([
                Promise.resolve(tool.execute(parsedArgs, options.context)),
                new Promise((_, reject) =>
                    setTimeout(() => reject(new Error(`Execution timed out after ${timeoutMs}ms`)), timeoutMs)
                ),
            ]);

            // Format & Truncate Output
            let formattedOutput = typeof rawResult === "string" ? rawResult : JSON.stringify(rawResult);
            if (formattedOutput.length > maxChars) {
                formattedOutput =
                    formattedOutput.substring(0, maxChars) + "\n...[Data Truncated Due to Character Limit]";
            }

            return {
                toolName,
                success: true,
                output: formattedOutput,
                rawResult,
            };
        } catch (error: any) {
            // Self-Healing Feedback Protocol
            const selfHealingErrorPayload = {
                error: true,
                tool: toolName,
                message: error?.message || "Unknown execution error",
            };

            return {
                toolName,
                success: false,
                output: JSON.stringify(selfHealingErrorPayload),
                error: error?.message,
            };
        }
    }
}