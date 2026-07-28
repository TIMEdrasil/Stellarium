import { YlemError } from "../common";
import { YlemErrorCode } from "../types";
import type { YlemMessage, YlemContext, LLMRunner } from "../types";
import type { ReActLoopOptions, ReActLoopResult } from "../types";
import type { HookDispatcher } from "../event-bus";

export class ReActLoop {
    private maxSteps: number;

    constructor(options: ReActLoopOptions = {}) {
        this.maxSteps = options.maxSteps ?? 10;
    }

    public async run(
        context: YlemContext,
        llmRunner: LLMRunner,
        initialMessages: YlemMessage[],
        dispatcher?: HookDispatcher
    ): Promise<ReActLoopResult> {
        const currentMessages = [...initialMessages];
        const availableToolsList = Array.from(context.tools.values());

        let stepsCount = 0;

        while (stepsCount < this.maxSteps) {
            stepsCount++;

            let responseMessage: YlemMessage;
            try {
                responseMessage = await llmRunner(currentMessages, availableToolsList);
            } catch (error: any) {
                const ylemErr = new YlemError(
                    YlemErrorCode.LLM_PROVIDER_ERROR,
                    "Failed to execute LLM runner inside ReAct loop.",
                    error
                );
                if (dispatcher) await dispatcher.dispatchOnError(ylemErr, context);
                throw ylemErr;
            }

            currentMessages.push(responseMessage);

            if (!responseMessage.tool_calls || responseMessage.tool_calls.length === 0) {
                return {
                    content: responseMessage.content,
                    stepsCount,
                    updatedMessages: currentMessages,
                };
            }

            for (const toolCall of responseMessage.tool_calls) {
                const toolName = toolCall.function.name;
                const toolInstance = context.tools.get(toolName);

                // Notify plugin: LLM selected a tool call
                if (dispatcher) {
                    await dispatcher.dispatchOnToolSelect(
                        toolName,
                        toolCall.function.arguments,
                        context
                    );
                }

                if (!toolInstance) {
                    const errorMsg = `Tool "${toolName}" is not registered in current context.`;
                    currentMessages.push({
                        role: "tool",
                        tool_call_id: toolCall.id,
                        name: toolName,
                        content: JSON.stringify({ error: errorMsg }),
                    });
                    continue;
                }

                let parsedArgs: unknown;
                try {
                    parsedArgs = JSON.parse(toolCall.function.arguments || "{}");
                } catch (parseError) {
                    currentMessages.push({
                        role: "tool",
                        tool_call_id: toolCall.id,
                        name: toolName,
                        content: JSON.stringify({
                            error: `Invalid JSON arguments string: ${toolCall.function.arguments}`,
                        }),
                    });
                    continue;
                }

                if (toolInstance.validate) {
                    const validationResult = toolInstance.validate(parsedArgs);
                    if (!validationResult.success) {
                        currentMessages.push({
                            role: "tool",
                            tool_call_id: toolCall.id,
                            name: toolName,
                            content: JSON.stringify({
                                error: `Argument validation failed: ${validationResult.error}`,
                            }),
                        });
                        continue;
                    }
                    parsedArgs = validationResult.data;
                }

                // Notify plugin: Tool parameter validated, execution starting
                if (dispatcher) {
                    await dispatcher.dispatchOnToolExecute(
                        toolName,
                        parsedArgs,
                        context
                    );
                }

                try {
                    const result = await toolInstance.execute(parsedArgs, context);

                    // Notify plugin: Tool execution finished with result
                    if (dispatcher) {
                        await dispatcher.dispatchOnToolResult(toolName, result, context);
                    }

                    currentMessages.push({
                        role: "tool",
                        tool_call_id: toolCall.id,
                        name: toolName,
                        content: typeof result === "string" ? result : JSON.stringify(result),
                    });
                } catch (execError: any) {
                    const errorMessage = execError?.message || "Unknown tool execution error.";
                    currentMessages.push({
                        role: "tool",
                        tool_call_id: toolCall.id,
                        name: toolName,
                        content: JSON.stringify({
                            error: `Tool execution runtime error: ${errorMessage}`,
                        }),
                    });
                }
            }
        }

        const overflowErr = new YlemError(
            YlemErrorCode.RECURSION_LIMIT_EXCEEDED,
            `ReAct loop exceeded maximum allowed steps limit (${this.maxSteps}).`
        );
        if (dispatcher) await dispatcher.dispatchOnError(overflowErr, context);
        throw overflowErr;
    }
}