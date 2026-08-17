import { ShortTermMemoryManager } from "../src/core/memory/short-term";
import { ToolRegistry, ToolExecutor, YlemTool } from "../src/core/tooling";

async function testStep1And2() {
    console.log("🧪 Testing Step 1: ShortTermMemoryManager & Step 2: ToolExecutor...\n");

    // 1. Test STM Turn Alignment
    const stm = new ShortTermMemoryManager({ maxTurns: 2 });
    const userId = "test_user";

    stm.append(userId, { role: "user", content: "Turn 1 Hello" });
    stm.append(userId, { role: "assistant", content: "Turn 1 Hi" });
    stm.append(userId, { role: "user", content: "Turn 2 Cat" });
    stm.append(userId, { role: "assistant", content: "Turn 2 Meow" });
    stm.append(userId, { role: "user", content: "Turn 3 Dog" });
    stm.append(userId, { role: "assistant", content: "Turn 3 Woof" });

    const messages = stm.getMessages(userId);
    console.log("STM Messages (Should retain Turn 2 & 3 only):", messages.map((m) => m.content));

    // 2. Test Tool Registry & Sandboxed Execution
    const calculatorTool: YlemTool = {
        name: "calculate_sum",
        description: "Adds two numbers together",
        parameters: {
            a: { type: "number", description: "First number", required: true },
            b: { type: "number", description: "Second number", required: true },
        },
        execute: async ({ a, b }) => {
            if (typeof a !== "number" || typeof b !== "number") throw new Error("Parameters 'a' and 'b' must be numbers.");
            return { result: a + b };
        },
    };

    const registry = new ToolRegistry([calculatorTool]);
    const executor = new ToolExecutor(registry);

    // Test Success
    const successRes = await executor.execute("calculate_sum", { a: 10, b: 20 });
    console.log("\nTool Execution Success:", successRes);

    // Test Self-Healing Error Capture
    const failRes = await executor.execute("calculate_sum", { a: 10, b: "invalid" as any });
    console.log("\nTool Execution Self-Healing Error Output:", failRes.output);
}

testStep1And2().catch(console.error);