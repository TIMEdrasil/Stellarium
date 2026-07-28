import { YlemAgent, Adapters } from "../src";

const deepseekRunner = Adapters.llm.createDeepSeekRunner({
    apiKey: "sk-34c25ea26da5407dacc9306acd646664",
    model: "deepseek-chat",
});

const agent = new YlemAgent({
    name: "Mia",
    instructions: "You are Mia, a warm companion.",
    llmRunner: deepseekRunner,
});

async function runStreamTest() {
    process.stdout.write("🤖 Mia (Streaming): ");

    // Consume AsyncGenerator via for await...of
    for await (const chunk of agent.chatStream("Hello Mia! Tell me a 2-sentence story about a cat brewing coffee.")) {
        process.stdout.write(chunk);
    }

    console.log("\n\n✅ Streaming finished smoothly!");
}

runStreamTest().catch(console.error);