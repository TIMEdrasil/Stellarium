import { Adapters } from "../src";
import { ThreeGateExtractor } from "../src/core/memory/extractor/three-gate-extractor";

const deepseekRunner = Adapters.llm.createDeepSeekRunner({
    apiKey: "sk-34c25ea26da5407dacc9306acd646664",
    model: "deepseek-chat",
});

const extractor = new ThreeGateExtractor(deepseekRunner);

async function runTest() {
    console.log("🧪 Testing 3-Gate Extractor Brain...\n");

    // Case 1: Complex Fact + Preference (Should Extract)
    console.log("--- Test Case 1: Complex Pet & Device Input ---");
    const res1 = await extractor.extract(
        "我上周又领养了一只黑猫，现在家里有三只猫了，另外录制 OBS 音频时切记轨道 1 合并，轨道 2 和 3 分离。",
        "好的，没问题！我已经为您记录下音频轨道的设置以及家里有三只猫的信息！"
    );
    console.log(JSON.stringify(res1, null, 2));

    // Case 2: One-time Code Instruction (Should Reject/NO_CHANGE)
    console.log("\n--- Test Case 2: Ephemeral Code Debug Instruction ---");
    const res2 = await extractor.extract(
        "把这行 console.log 改成 console.error 吧，谢谢。",
        "好的，修改完成。"
    );
    console.log(JSON.stringify(res2, null, 2));
}

runTest().catch(console.error);