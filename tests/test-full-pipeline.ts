import { Adapters } from "../src";
import { ThreeGateExtractor } from "../src/core/memory/extractor/three-gate-extractor";
import { ConflictResolver } from "../src/core/memory/resolver/conflict-resolver";
import { JsonFileStorage } from "../src/core/memory/storage/json-file-storage";
import { HeuristicRetriever } from "../src/core/memory/retriever/heuristic-retriever";

const runner = Adapters.llm.createDeepSeekRunner({
    apiKey: process.env.DEEPSEEK_API_KEY || "sk-34c25ea26da5407dacc9306acd646664",
});

const extractor = new ThreeGateExtractor(runner);
const resolver = new ConflictResolver();
const storage = new JsonFileStorage({ storageDir: "./.data/memory" });
const retriever = new HeuristicRetriever();

const userId = "user_test_jiahe";

async function runRealWorldPipeline() {
    console.log("🚀 Running Real-World Memory Read-Write Pipeline Test...\n");

    const userQuery = "我准备录一段新视频，你还记得我音频轨道怎么设的吗？";

    // 1. READ PATH: Load memory state from disk & retrieve relevant context
    const currentState = await storage.loadState(userId);
    const retrieval = await retriever.retrieve(currentState, userQuery);

    console.log("--- 1. [READ] System Prompt Memory Snippet Injected into Agent ---");
    console.log(retrieval.systemPromptSnippet || "(No Memory Found)");

    // 2. AGENT EXECUTION: Simulate Agent response leveraging injected memory
    console.log("\n--- 2. [AGENT] Simulating Agent Response ---");
    const simulatedAgentReply =
        "当然记得！在 OBS 录制时，轨道 1 必须合并输出，轨道 2 和轨道 3 独立分离。";
    console.log(`Agent: "${simulatedAgentReply}"`);

    // 3. WRITE PATH: Trigger 3-Gate Extractor with the retrieved context
    console.log("\n--- 3. [WRITE] Extracting & Resolving Memory State ---");
    const extraction = await extractor.extract(
        userQuery,
        simulatedAgentReply,
        retrieval.extractorContextSnippet // Pass real retrieved context instead of mock string!
    );

    console.log("Extractor Output Operations:\n", JSON.stringify(extraction.operations, null, 2));

    // 4. PERSISTENCE: Resolve state transitions & save to disk
    const nextState = resolver.resolveState(currentState, extraction.operations);
    await storage.saveState(userId, nextState);
    console.log("\n✅ Memory Pipeline Execution Finished. Disk State Updated Successfully.");
}

runRealWorldPipeline().catch(console.error);