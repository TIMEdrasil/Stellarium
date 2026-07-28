import { ShortTermMemory } from "../memory";
import { PromptAssembler } from "../context";
import { ReActLoop } from "../loops";
import { HookDispatcher } from "../event-bus";
import type { YlemAgentOptions, YlemContext, YlemTool, YlemMessage, LLMRunner, YlemPlugin, HumanApprovalDecision } from "../types";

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

    /**
     * Registers a lifecycle plugin instance.
     */
    public use(plugin: YlemPlugin): this {
        this.dispatcher.registerPlugin(plugin);
        return this;
    }

    public registerTool(tool: YlemTool): void {
        this.tools.set(tool.name, tool);
    }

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

            if (result.status === "PAUSED") {
                this.pendingContext = {
                    ...runtimeContext,
                    messages: result.updatedMessages,
                };
                return `[PAUSED]: Sensitive action requested: "${result.pendingApproval?.toolName}". Human authorization required.`;
            }

            this.memory.addMessage({ role: "user", content: userInput });
            this.memory.addMessage({ role: "assistant", content: result.content });

            await this.dispatcher.dispatchAfterExecute(result.content, runtimeContext);

            return result.content;
        } catch (error: any) {
            await this.dispatcher.dispatchOnError(error, runtimeContext);
            throw error;
        }
    }

    public getHistory(): YlemMessage[] {
        return this.memory.getMessages();
    }

    /**
     * Streaming conversation interface yielding text deltas in real-time as AsyncGenerator.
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

        // Push chunk to queue and awaken generator stream
        const pushChunk = (chunk: string) => {
            chunkQueue.push(chunk);
            if (resolveNext) {
                resolveNext();
                resolveNext = null;
            }
        };

        // Execute ReAct loop asynchronously in background task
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

                this.memory.addMessage({ role: "user", content: userInput });
                this.memory.addMessage({ role: "assistant", content: result.content });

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

        // Yield chunks as they arrive in queue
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
     * Resumes a paused execution after human decision (Approved or Denied)
     */
    public async resume(decision: HumanApprovalDecision): Promise<string> {
        if (!this.pendingContext) {
            throw new Error("No execution is currently paused and waiting for approval.");
        }

        const context = this.pendingContext;
        this.pendingContext = null;

        const result = await this.loop.resume(
            context,
            this.llmRunner,
            decision,
            this.dispatcher
        );

        if (result.status === "PAUSED") {
            this.pendingContext = {
                ...context,
                messages: result.updatedMessages,
            };
            return `[PAUSED]: Requires approval for tool "${result.pendingApproval?.toolName}"`;
        }

        this.memory.addMessage({ role: "assistant", content: result.content });
        return result.content;
    }

    public clearMemory(): void {
        this.memory.clear();
    }
}