import { ShortTermMemory } from "../memory";
import { PromptAssembler } from "../context";
import { ReActLoop } from "../loops";
import { HookDispatcher } from "../event-bus";
import type {
    YlemAgentOptions,
    YlemContext,
    YlemTool,
    YlemMessage,
    LLMRunner,
    YlemPlugin,
    HumanApprovalDecision,
} from "../types";

/**
 * Main YlemAgent host orchestrating context, memory, tools, and cognitive loop execution.
 */
export class YlemAgent {
    private name: string;
    private memory: ShortTermMemory;
    private assembler: PromptAssembler;
    private loop: ReActLoop;
    private tools: Map<string, YlemTool> = new Map();
    private llmRunner: LLMRunner;
    private sessionId: string;
    private dispatcher: HookDispatcher;
    private pendingContext: YlemContext | null = null;

    constructor(options: YlemAgentOptions) {
        this.name = options.name || "YlemAgent";
        this.llmRunner = options.llmRunner;
        this.sessionId = `session_${Date.now()}`;
        this.dispatcher = new HookDispatcher(options.plugins || []);

        this.memory = new ShortTermMemory({
            maxHistoryTurns: options.maxHistoryTurns,
        });

        this.assembler = new PromptAssembler({
            instructions: options.instructions,
            businessKnowledge: options.businessKnowledge,
        });

        this.loop = new ReActLoop({
            maxSteps: options.maxSteps,
        });

        if (options.tools) {
            for (const tool of options.tools) {
                this.registerTool(tool);
            }
        }
    }

    public use(plugin: YlemPlugin): this {
        this.dispatcher.registerPlugin(plugin);
        return this;
    }

    public registerTool(tool: YlemTool): void {
        this.tools.set(tool.name, tool);
    }

    /**
     * Non-streaming chat entry point.
     */
    public async chat(userInput: string): Promise<string> {
        const historyMessages = this.memory.getTrimmedHistory();
        const assembledMessages = this.assembler.assembleMessages({
            historyMessages,
            userInput,
        });

        const runtimeContext: YlemContext = {
            sessionId: this.sessionId,
            messages: assembledMessages,
            tools: this.tools,
            metadata: {},
        };

        try {
            await this.dispatcher.dispatchBeforeExecute(runtimeContext);

            const result = await this.loop.run(
                runtimeContext,
                this.llmRunner,
                assembledMessages,
                this.dispatcher
            );

            // 🛑 If PAUSED: save state and halt without triggering afterExecute
            if (result.status === "PAUSED") {
                this.pendingContext = {
                    ...runtimeContext,
                    messages: result.updatedMessages,
                };
                return `[PAUSED]: Sensitive action requested: "${result.pendingApproval?.toolName}". Human authorization required.`;
            }

            // ✅ If COMPLETED: update memory and dispatch completion lifecycle hook
            this.memory.addMessage({ role: "user", content: userInput });
            this.memory.addMessage({ role: "assistant", content: result.content });
            this.pendingContext = null;

            await this.dispatcher.dispatchAfterExecute(result.content, runtimeContext);
            return result.content;
        } catch (error: any) {
            await this.dispatcher.dispatchOnError(error, runtimeContext);
            throw error;
        }
    }

    /**
     * Streaming AsyncGenerator conversation pipeline.
     */
    public async *chatStream(userInput: string): AsyncGenerator<string, string, void> {
        const historyMessages = this.memory.getTrimmedHistory();
        const assembledMessages = this.assembler.assembleMessages({
            historyMessages,
            userInput,
        });

        const runtimeContext: YlemContext = {
            sessionId: this.sessionId,
            messages: assembledMessages,
            tools: this.tools,
            metadata: {},
        };

        const chunkQueue: string[] = [];
        let resolveNext: (() => void) | null = null;
        let isFinished = false;
        let executionError: Error | null = null;

        const pushChunk = (chunk: string) => {
            chunkQueue.push(chunk);
            if (resolveNext) {
                resolveNext();
                resolveNext = null;
            }
        };

        const executionPromise = (async () => {
            try {
                await this.dispatcher.dispatchBeforeExecute(runtimeContext);

                const result = await this.loop.run(
                    runtimeContext,
                    this.llmRunner,
                    assembledMessages,
                    this.dispatcher,
                    pushChunk
                );

                if (result.status === "PAUSED") {
                    this.pendingContext = {
                        ...runtimeContext,
                        messages: result.updatedMessages,
                    };
                    // 🛑 Halt early on pause: Do not write to short-term memory, do not dispatch afterExecute!
                    return `[PAUSED]: Authorization required for "${result.pendingApproval?.toolName}".`;
                }

                this.memory.addMessage({ role: "user", content: userInput });
                this.memory.addMessage({ role: "assistant", content: result.content });
                this.pendingContext = null;

                await this.dispatcher.dispatchAfterExecute(result.content, runtimeContext);
                return result.content;
            } catch (err: any) {
                executionError = err;
                await this.dispatcher.dispatchOnError(err, runtimeContext);
                throw err;
            } finally {
                isFinished = true;
                if (resolveNext) {
                    resolveNext();
                    resolveNext = null;
                }
            }
        })();

        while (!isFinished || chunkQueue.length > 0) {
            if (chunkQueue.length > 0) {
                yield chunkQueue.shift()!;
            } else {
                await new Promise<void>((resolve) => {
                    resolveNext = resolve;
                });
            }
        }

        if (executionError) {
            throw executionError;
        }

        return await executionPromise;
    }

    /**
     * Resumes execution using streaming AsyncGenerator pipeline after human approval/rejection.
     */
    public async *resumeStream(decision: HumanApprovalDecision): AsyncGenerator<string, string, void> {
        if (!this.pendingContext) {
            throw new Error("No execution is currently paused and waiting for approval.");
        }

        const context = this.pendingContext;
        this.pendingContext = null; // Consume pending context once

        const chunkQueue: string[] = [];
        let resolveNext: (() => void) | null = null;
        let isFinished = false;
        let executionError: Error | null = null;

        const pushChunk = (chunk: string) => {
            chunkQueue.push(chunk);
            if (resolveNext) {
                resolveNext();
                resolveNext = null;
            }
        };

        const executionPromise = (async () => {
            try {
                const result = await this.loop.resume(
                    context,
                    this.llmRunner,
                    decision,
                    this.dispatcher,
                    pushChunk
                );

                if (result.status === "PAUSED") {
                    this.pendingContext = {
                        ...context,
                        messages: result.updatedMessages,
                    };
                    return `[PAUSED]: Requires authorization for tool "${result.pendingApproval?.toolName}"`;
                }

                this.memory.addMessage({ role: "assistant", content: result.content });
                await this.dispatcher.dispatchAfterExecute(result.content, context);
                return result.content;
            } catch (err: any) {
                executionError = err;
                await this.dispatcher.dispatchOnError(err, context);
                throw err;
            } finally {
                isFinished = true;
                if (resolveNext) {
                    resolveNext();
                    resolveNext = null;
                }
            }
        })();

        while (!isFinished || chunkQueue.length > 0) {
            if (chunkQueue.length > 0) {
                yield chunkQueue.shift()!;
            } else {
                await new Promise<void>((resolve) => {
                    resolveNext = resolve;
                });
            }
        }

        if (executionError) {
            throw executionError;
        }

        return await executionPromise;
    }

    public async resume(decision: HumanApprovalDecision): Promise<string> {
        let finalContent = "";
        for await (const chunk of this.resumeStream(decision)) {
            finalContent += chunk;
        }
        return finalContent;
    }

    public getHistory(): YlemMessage[] {
        return this.memory.getMessages();
    }

    public clearMemory(): void {
        this.memory.clear();
        this.pendingContext = null;
    }
}