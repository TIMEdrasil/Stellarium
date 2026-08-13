import { Adapters } from "../src";
import { ThreeGateExtractor } from "../src/core/memory/extractor/three-gate-extractor";
import { ConflictResolver } from "../src/core/memory/resolver/conflict-resolver";
import type { MemoryState } from "../src/core/memory/types";

const deepseekRunner = Adapters.llm.createDeepSeekRunner({
    apiKey: process.env.DEEPSEEK_API_KEY || "YOUR_DEEPSEEK_API_KEY",
    model: "deepseek-chat",
});

const extractor = new ThreeGateExtractor(deepseekRunner);
const resolver = new ConflictResolver();

async function runPipelineTest() {
    console.log("🧪 Testing Extractor + ConflictResolver Pipeline...\n");

    // Initial empty state
    let state: MemoryState = {
        staticProfile: [],
        proceduralRules: [],
        episodicTimeline: [],
        entityGraph: [],
    };

    // Turn 1: Add new info
    console.log("--- Turn 1: Extractor + Initial State Resolution ---");
    const extraction1 = await extractor.extract(
        "我上周领养了一只黑猫，家里现在有三只猫。另外 OBS 音频轨 1 必须合并。",
        "收到！我已经记录下关于三只猫和 OBS 音轨设置的信息！"
    );

    state = resolver.resolveState(state, extraction1.operations);
    console.log("State after Turn 1:", JSON.stringify(state, null, 2));

    // Turn 2: Update existing profile (Pets count update)
    console.log("\n--- Turn 2: State Update Resolution ---");
    const extraction2 = await extractor.extract(
        "对了，昨天朋友又送了我一只橘猫，现在家里总共有 4 只猫了！",
        "哇！4 只猫太热闹了！"
    );

    state = resolver.resolveState(state, extraction2.operations);
    console.log("State after Turn 2 (Updated):", JSON.stringify(state, null, 2));
}

runPipelineTest().catch(console.error);