import { YlemAgent, Adapters } from "../src";

// Initialize DeepSeek Runner using provided API key
const deepseekRunner = Adapters.llm.createDeepSeekRunner({
    apiKey: "sk-34c25ea26da5407dacc9306acd646664",
    model: "deepseek-chat",
});

// Create companion Agent instance
const agent = new YlemAgent({
    name: "Mia",
    instructions: "You are Mia, a warm, observant, and intelligent personal companion assistant.",
    businessKnowledge: [
        "User prefers slow-paced international travel over fast-paced trips.",
        "User enjoys brewing coffee with a Moka pot and loves cats.",
    ],
    llmRunner: deepseekRunner,
});

async function main() {
    console.log("🤖 Chatting with real DeepSeek model...\n");

    const response1 = await agent.chat("Hi! Do you know how I like my coffee and travel?");
    console.log(`Mia: ${response1}\n`);

    const response2 = await agent.chat("Who are you and what can you do for me?");
    console.log(`Mia: ${response2}\n`);
}

main().catch(console.error);