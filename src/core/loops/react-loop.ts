import { YlemError } from "../common";
import { YlemErrorCode } from "../types";
import type { YlemMessage, YlemContext, LLMRunner } from "../types";
import type { ReActLoopOptions, ReActLoopResult, HumanApprovalDecision } from "../types";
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
        dispatcher?: HookDispatcher,
        onChunk?: (chunk: string) => void
    ): Promise<ReActLoopResult> {
        const currentMessages = [...initialMessages];
        const availableToolsList = Array.from(context.tools.values());

        let stepsCount = 0;

        while (stepsCount < this.maxSteps) {
            stepsCount++;

            let responseMessage: YlemMessage;
            try {
                responseMessage = await llmRunner(
                    currentMessages,
                    availableToolsList,
                    (textDelta: string) => {
                        if (dispatcher) dispatcher.dispatchOnTextChunk(textDelta, context);
                        if (onChunk) onChunk(textDelta);
                    }
                );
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
                    status: "COMPLETED",
                    content: responseMessage.content,
                    stepsCount,
                    updatedMessages: currentMessages,
                };
            }

            for (const toolCall of responseMessage.tool_calls) {
                const toolName = toolCall.function.name;
                const toolInstance = context.tools.get(toolName);

                if (dispatcher) {
                    await dispatcher.dispatchOnToolSelect(toolName, toolCall.function.arguments, context);
                }

                if (!toolInstance) {
                    currentMessages.push({
                        role: "tool",
                        tool_call_id: toolCall.id,
                        name: toolName,
                        content: JSON.stringify({ error: `Tool "${toolName}" is not registered.` }),
                    });
                    continue;
                }

                let rawArgs: unknown;
                try {
                    rawArgs = JSON.parse(toolCall.function.arguments || "{}");
                } catch {
                    currentMessages.push({
                        role: "tool",
                        tool_call_id: toolCall.id,
                        name: toolName,
                        content: JSON.stringify({ error: "Invalid JSON arguments string." }),
                    });
                    continue;
                }

                // ⚡️ Top Priority Check: Pause immediately if tool requires human approval
                if (toolInstance.requiresApproval) {
                    const pendingInfo = {
                        toolCallId: toolCall.id,
                        toolName,
                        args: rawArgs,
                    };

                    if (dispatcher) {
                        await dispatcher.dispatchOnHumanApprovalRequired(pendingInfo, context);
                    }

                    return {
                        status: "PAUSED",
                        content: responseMessage.content,
                        stepsCount,
                        updatedMessages: currentMessages,
                        pendingApproval: pendingInfo,
                    };
                }

                // Normal tool validation
                let parsedArgs = rawArgs;
                if (toolInstance.validate) {
                    const validationResult = toolInstance.validate(parsedArgs);
                    if (!validationResult.success) {
                        currentMessages.push({
                            role: "tool",
                            tool_call_id: toolCall.id,
                            name: toolName,
                            content: JSON.stringify({ error: `Argument validation failed: ${validationResult.error}` }),
                        });
                        continue;
                    }
                    parsedArgs = validationResult.data;
                }

                if (dispatcher) {
                    await dispatcher.dispatchOnToolExecute(toolName, parsedArgs, context);
                }

                try {
                    const result = await toolInstance.execute(parsedArgs, context);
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
                    currentMessages.push({
                        role: "tool",
                        tool_call_id: toolCall.id,
                        name: toolName,
                        content: JSON.stringify({ error: `Tool execution error: ${execError?.message}` }),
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

    public async resume(
        context: YlemContext,
        llmRunner: LLMRunner,
        decision: HumanApprovalDecision,
        dispatcher?: HookDispatcher,
        onChunk?: (chunk: string) => void
    ): Promise<ReActLoopResult> {
        const currentMessages = [...context.messages];
        const lastAssistantMsg = currentMessages[currentMessages.length - 1];

        if (!lastAssistantMsg || !lastAssistantMsg.tool_calls || lastAssistantMsg.tool_calls.length === 0) {
            throw new YlemError(YlemErrorCode.UNKNOWN_ERROR, "Cannot resume loop: No pending tool call found in context.");
        }

        const pendingToolCall = lastAssistantMsg.tool_calls[0];
        const toolName = pendingToolCall.function.name;
        const toolInstance = context.tools.get(toolName);

        if (decision.approved) {
            let parsedArgs = JSON.parse(pendingToolCall.function.arguments || "{}");
            if (toolInstance?.validate) {
                const validationResult = toolInstance.validate(parsedArgs);
                if (!validationResult.success) {
                    currentMessages.push({
                        role: "tool",
                        tool_call_id: pendingToolCall.id,
                        name: toolName,
                        content: JSON.stringify({ error: `Argument validation failed: ${validationResult.error}` }),
                    });
                    return this.run(context, llmRunner, currentMessages, dispatcher, onChunk);
                }
                parsedArgs = validationResult.data;
            }

            if (dispatcher) {
                await dispatcher.dispatchOnToolExecute(toolName, parsedArgs, context);
            }

            try {
                const result = await toolInstance!.execute(parsedArgs, context);
                if (dispatcher) {
                    await dispatcher.dispatchOnToolResult(toolName, result, context);
                }
                currentMessages.push({
                    role: "tool",
                    tool_call_id: pendingToolCall.id,
                    name: toolName,
                    content: typeof result === "string" ? result : JSON.stringify(result),
                });
            } catch (execError: any) {
                currentMessages.push({
                    role: "tool",
                    tool_call_id: pendingToolCall.id,
                    name: toolName,
                    content: JSON.stringify({ error: `Tool execution error: ${execError?.message}` }),
                });
            }
        } else {
            const rejectionReason = decision.reason || "Action was denied by human user.";
            currentMessages.push({
                role: "tool",
                tool_call_id: pendingToolCall.id,
                name: toolName,
                content: JSON.stringify({
                    error: `Human Approval Denied: ${rejectionReason}`,
                }),
            });
        }

        return this.run(context, llmRunner, currentMessages, dispatcher, onChunk);
    }
}