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
} from "../types";

export class YlemAgent {
    private name: string;
    private memory: ShortTermMemory;
    private assembler: PromptAssembler;
    private loop: ReActLoop;
    private tools: Map<string, YlemTool> = new Map();
    private llmRunner: LLMRunner;
    private sessionId: string;
    private dispatcher: HookDispatcher;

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
            // Trigger lifecycle hook: beforeExecute
            await this.dispatcher.dispatchBeforeExecute(runtimeContext);

            // Execute ReAct cognitive loop with dispatcher attached
            const result = await this.loop.run(
                runtimeContext,
                this.llmRunner,
                assembledMessages,
                this.dispatcher
            );

            this.memory.addMessage({ role: "user", content: userInput });
            this.memory.addMessage({ role: "assistant", content: result.content });

            // Trigger lifecycle hook: afterExecute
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

    public clearMemory(): void {
        this.memory.clear();
    }
}