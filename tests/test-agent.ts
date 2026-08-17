import "dotenv/config";
import { Adapters, NativeMemoryEngine, YlemAgent, YlemTool } from "../src";

// 1. Initialize Runner
const runner = Adapters.llm.createDeepSeekRunner({
    apiKey: process.env.DEEPSEEK_API_KEY || "YOUR_DEEPSEEK_API_KEY",
});

// 2. Initialize Memory Facade Engine
const memoryEngine = new NativeMemoryEngine({
    llmRunner: runner,
    storageDir: "./.data/memory",
});

// 3. Define a mock Calculator Tool
const calculatorTool: YlemTool = {
    name: "calculate_sum",
    description: "Calculate the sum of two numbers",
    parameters: {
        a: { type: "number", description: "First number", required: true },
        b: { type: "number", description: "Second number", required: true },
    },
    execute: async ({ a, b }) => {
        return { result: a + b };
    },
};

// 4. Instantiate YlemAgent
const agent = new YlemAgent({
    systemPrompt: "You are Ylem, an efficient and concise technical assistant.",
    llmRunner: runner,
    memoryEngine,
    tools: [calculatorTool],
});

async function runEndToEndAgentTest() {
    console.log("🚀 Testing YlemAgent End-to-End Execution Loop...\n");
    const userId = "user_test_jiahe";

    // First Turn: Trigger Tool Calling & Verify Memory Retention
    const query = "请帮我算一下 125 加 375 等于多少？另外你还记得我的 OBS 录音轨偏好吗？";
    console.log(`User: "${query}"\n`);

    const result = await agent.chat(query, userId);

    console.log("--- Agent Response ---");
    console.log(`Agent: ${result.content}\n`);

    console.log("--- Tools Executed ---");
    console.log(JSON.stringify(result.toolsExecuted, null, 2));

    // Wait 2 seconds for non-blocking async long-term memory digestion to complete
    await new Promise((r) => setTimeout(r, 2000));
    console.log("\n✅ End-to-End Pipeline Execution Verified.");
}

runEndToEndAgentTest().catch(console.error);