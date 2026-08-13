import { Adapters } from "../src";
import { ThreeGateExtractor } from "../src/core/memory/extractor/three-gate-extractor";

// 1. Initialize standardized LLM Runner (e.g. DeepSeek)
const deepseekRunner = Adapters.llm.createDeepSeekRunner({
    apiKey: process.env.DEEPSEEK_API_KEY || "sk-34c25ea26da5407dacc9306acd646664",
    model: "deepseek-chat",
});

// 💡 Easily switch to Gemini or Claude without changing Extractor logic:
// const geminiRunner = Adapters.llm.createGeminiRunner({
//     apiKey: process.env.GEMINI_API_KEY,
//     model: "gemini-1.5-flash",
// });

// 2. Instantiate 3-Gate Extractor with standard runner
const extractor = new ThreeGateExtractor(deepseekRunner);

async function runExtractorTest() {
    console.log("🧪 Testing Refactored 3-Gate Extractor Engine...\n");

    // Case 1: Long-term profile fact + procedural rule (Should pass 3-Gate)
    console.log("--- Test Case 1: Complex Pet & Device Workflow Input ---");
    const res1 = await extractor.extract(
        "我上周又领养了一只黑猫，现在家里有三只猫了，另外录制 OBS 音频时切记轨道 1 合并，轨道 2 和 3 分离。",
        "好的，没问题！我已经为您记录下音频轨道的设置以及家里有三只猫的信息！"
    );
    console.log("Extraction Result 1:\n", JSON.stringify(res1, null, 2));

    // Case 2: Single-turn transient debug command (Should be filtered out)
    console.log("\n--- Test Case 2: Ephemeral Code Debug Instruction ---");
    const res2 = await extractor.extract(
        "把这行 console.log 改成 console.error 吧，谢谢。",
        "好的，修改完成。"
    );
    console.log("Extraction Result 2:\n", JSON.stringify(res2, null, 2));

    // Case 3: Update Existing Memory Fact (Should output UPDATE action)
    console.log("\n--- Test Case 3: Fact Update Input (3 Cats -> 4 Cats) ---");
    const res3 = await extractor.extract(
        "对了，昨天朋友又送了我一只橘猫，现在家里总共有 4 只猫了！",
        "哇！4 只猫太热闹了！我已经帮您更新了家里猫咪数量的信息！",
        "Existing Context: User has 3 cats, including a newly adopted black cat." // 传入已有的旧上下文
    );
    console.log("Extraction Result 3:\n", JSON.stringify(res3, null, 2));
}

runExtractorTest().catch(console.error);