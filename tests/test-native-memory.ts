import { Adapters } from "../src";
import { ThreeGateExtractor } from "../src/core/memory/extractor/three-gate-extractor";
import { ConflictResolver } from "../src/core/memory/resolver/conflict-resolver";
import { JsonFileStorage } from "../src/core/memory/storage/json-file-storage";

// 1. Initialize dependencies
const deepseekRunner = Adapters.llm.createDeepSeekRunner({
    apiKey: process.env.DEEPSEEK_API_KEY || "YOUR_DEEPSEEK_API_KEY",
    model: "deepseek-chat",
});

const extractor = new ThreeGateExtractor(deepseekRunner);
const resolver = new ConflictResolver();
const storage = new JsonFileStorage({ storageDir: "./.data/memory" });

const userId = "user_test_jiahe";

async function runStorageVerification() {
    console.log("🧪 Starting Native Memory Storage Persistence Test...\n");

    // -------------------------------------------------------------
    // RUN 1: Simulated First Conversation Session
    // -------------------------------------------------------------
    console.log("=== RUN 1: Simulating First Interaction ===");

    // Load current state from disk (Should be empty initially)
    let state = await storage.loadState(userId);
    console.log("Loaded initial state from disk:", JSON.stringify(state));

    console.log("\n📥 Processing dialogue turn 1...");
    const extraction1 = await extractor.extract(
        "我上周领养了一只黑猫，家里现在有三只猫。另外 OBS 音频轨 1 必须合并。",
        "收到！我已经记录下关于三只猫和 OBS 音轨设置的信息！"
    );

    // Resolve state transition and save to disk
    state = resolver.resolveState(state, extraction1.operations);
    await storage.saveState(userId, state);
    console.log("✅ Run 1 state successfully written to disk.");

    // -------------------------------------------------------------
    // RUN 2: Simulated Second Session (Re-loading from disk)
    // -------------------------------------------------------------
    console.log("\n=== RUN 2: Simulating Second Interaction (New Session) ===");

    // Reload state from disk to simulate process restart
    const reloadedState = await storage.loadState(userId);
    console.log("Re-loaded persisted state from disk:");
    console.log(JSON.stringify(reloadedState, null, 2));

    console.log("\n📥 Processing dialogue turn 2 (Update event)...");
    const extraction2 = await extractor.extract(
        "昨天朋友又送了我一只橘猫，现在家里总共有 4 只猫了！",
        "哇！4 只猫太热闹了！"
    );

    // Resolve update against reloaded state
    const updatedState = resolver.resolveState(reloadedState, extraction2.operations);
    await storage.saveState(userId, updatedState);
    console.log("✅ Run 2 updated state successfully written to disk.");

    // -------------------------------------------------------------
    // Final Verification
    // -------------------------------------------------------------
    console.log("\n=== Final Memory Snapshot on Disk ===");
    const finalState = await storage.loadState(userId);
    console.log(JSON.stringify(finalState, null, 2));
}

runStorageVerification().catch(console.error);