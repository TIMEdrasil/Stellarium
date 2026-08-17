import { ContextAssembler } from "./context-assembler";
import { ShortTermMemoryManager } from "../memory";
import { ToolRegistry, ToolExecutor } from "../tooling";
import type { YlemAgentOptions, AgentExecutionResult } from "./types";
import type { YlemMessage } from "../types";

export class YlemAgent {
    private options: YlemAgentOptions;
    private stm: ShortTermMemoryManager;
    private registry: ToolRegistry;
    private executor: ToolExecutor;
    private assembler: ContextAssembler;
    private maxToolSteps: number;

    constructor(options: YlemAgentOptions) {
        this.options = options;
        this.stm = new ShortTermMemoryManager({ maxTurns: options.maxHistoryTurns ?? 10 });
        this.registry = new ToolRegistry(options.tools || []);
        this.executor = new ToolExecutor(this.registry);
        this.assembler = new ContextAssembler();
        this.maxToolSteps = options.maxToolSteps ?? 5;
    }

    /**
     * Main execution entry point for multi-turn conversations.
     */
    public async chat(userQuery: string, userId = "default_user"): Promise<AgentExecutionResult> {
        const toolsExecuted: AgentExecutionResult["toolsExecuted"] = [];
        let longTermSnippet = "";
        let extractorContext = "None";

        // 1. [READ PATH] Long-Term Memory Retrieval
        if (this.options.memoryEngine) {
            try {
                const prep = await this.options.memoryEngine.prepareContext(userId, userQuery);
                longTermSnippet = prep.systemPromptSnippet;
                extractorContext = prep.extractorContextSnippet;
            } catch (err: any) {
                console.warn(`[YlemAgent] Memory retrieval warning: ${err?.message}`);
            }
        }

        // 2. Assemble Layered Messages
        const activeMessages: YlemMessage[] = this.assembler.assemble({
            systemPrompt: this.options.systemPrompt,
            longTermMemorySnippet: longTermSnippet,
            toolXmlManifest: this.registry.toXmlManifest(),
            historyMessages: this.stm.getMessages(userId),
            currentUserQuery: userQuery,
        });

        let currentStep = 0;
        let finalResponseText = "";

        // 3. ReAct Execution Loop with Circuit Breaker (Max Steps = 5)
        while (currentStep < this.maxToolSteps) {
            currentStep++;

            // Invoke LLM Runner with standard OpenAI-compatible tool definitions
            const runnerResponse = await this.options.llmRunner.chat(activeMessages, {
                tools: this.registry.toOpenAISchema(),
            });

            // Case A: Pure Text Generation
            if (!runnerResponse.toolCalls || runnerResponse.toolCalls.length === 0) {
                finalResponseText = runnerResponse.content;
                break;
            }

            // Case B: Tool Calls Encountered
            for (const toolCall of runnerResponse.toolCalls) {
                const toolName = toolCall.name;
                const toolArgs = toolCall.arguments;

                // Execute tool within sandboxed executor (handles timeout & self-healing)
                const execResult = await this.executor.execute(toolName, toolArgs, { context: { userId } });

                let parsedArgs: Record<string, any> = {};
                if (typeof toolArgs === "string") {
                    try {
                        parsedArgs = JSON.parse(toolArgs);
                    } catch {
                        parsedArgs = { raw: toolArgs };
                    }
                } else if (toolArgs && typeof toolArgs === "object") {
                    parsedArgs = toolArgs;
                }

                toolsExecuted.push({
                    toolName,
                    args: parsedArgs,
                    result: execResult.rawResult,
                    success: execResult.success,
                    error: execResult.error,
                });

                // Append assistant tool intent and tool result back to the context stack
                activeMessages.push({
                    role: "assistant",
                    content: `[Calling Tool: ${toolName}]`,
                });

                activeMessages.push({
                    role: "user",
                    content: `<tool_result name="${toolName}">\n${execResult.output}\n</tool_result>`,
                });
            }
        }

        // Circuit Breaker: If max tool steps exceeded without clean text resolution
        if (currentStep >= this.maxToolSteps && !finalResponseText) {
            finalResponseText = "⚠️ Task execution reached maximum permitted tool iterations. Execution paused.";
        }

        // 4. Update Short-Term Memory
        this.stm.append(userId, { role: "user", content: userQuery });
        this.stm.append(userId, { role: "assistant", content: finalResponseText });

        // 5. [WRITE PATH] Background Asynchronous Long-Term Memory Digestion
        if (this.options.memoryEngine && (this.options.enableAsyncMemoryDigest ?? true)) {
            // Non-blocking fire-and-forget
            this.options.memoryEngine
                .digestTurn(userId, userQuery, finalResponseText, extractorContext)
                .catch((err) => console.error(`[YlemAgent] Async Memory digest failed:`, err?.message));
        }

        return {
            content: finalResponseText,
            toolsExecuted,
        };
    }

    /**
     * Resets short-term conversation context for a given user.
     */
    public resetSession(userId = "default_user"): void {
        this.stm.clear(userId);
    }
}