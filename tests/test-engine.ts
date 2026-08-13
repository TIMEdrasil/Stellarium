import { Adapters, NativeMemoryEngine } from "../src";

const runner = Adapters.llm.createDeepSeekRunner({
    apiKey: process.env.DEEPSEEK_API_KEY || "sk-34c25ea26da5407dacc9306acd646664",
});

// Initialize the facade engine with 1 line of code
const memoryEngine = new NativeMemoryEngine({
    llmRunner: runner,
    storageDir: "./.data/memory",
});

const userId = "user_test_jiahe";

async function runEngineTest() {
    console.log("🧪 Testing NativeMemoryEngine High-Level Facade...\n");

    const userQuery = "我准备录一段新视频，你还记得我音频轨道怎么设的吗？";

    // 1. Read Path: Prepare Context
    console.log("--- 1. Calling prepareContext() ---");
    const prep = await memoryEngine.prepareContext(userId, userQuery);
    console.log("Injected System Prompt Snippet:\n", prep.systemPromptSnippet);

    // 2. Simulate Agent Reply
    const assistantReply = "当然记得！OBS 录制时轨道 1 必须合并输出，轨道 2 和 3 分离。";

    // 3. Write Path: Digest Turn (Non-blocking memory digest)
    console.log("--- 2. Calling digestTurn() ---");
    const updatedState = await memoryEngine.digestTurn(
        userId,
        userQuery,
        assistantReply,
        prep.extractorContextSnippet
    );

    console.log("\n✅ Engine Digest Finished. Updated Memory State Keys:");
    console.log("Profiles count:", updatedState.staticProfile.length);
    console.log("Rules count:", updatedState.proceduralRules.length);
}

runEngineTest().catch(console.error);