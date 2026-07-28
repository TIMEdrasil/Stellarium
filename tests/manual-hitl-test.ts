import { z } from "zod";
import { YlemAgent, Adapters } from "../src";
import type { YlemPlugin } from "../src";

const debugPlugin: YlemPlugin = {
    name: "DebugLogger",
    onToolSelect: (toolName, rawArgs) => {
        console.log(`🔍 [DEBUG] LLM selected tool: "${toolName}" with raw args:`, rawArgs);
    },
    onHumanApprovalRequired: (pending) => {
        console.log(`🛑 [DEBUG] Sensitive tool hit! Pausing for approval:`, pending);
    },
    onToolExecute: (toolName, parsedArgs) => {
        console.log(`⚙️ [DEBUG] Executing tool: "${toolName}" with args:`, parsedArgs);
    },
    onError: (error) => {
        console.error(`❌ [DEBUG] Error caught:`, error.message);
    }
};

const deepseekRunner = Adapters.llm.createDeepSeekRunner({
    apiKey: "sk-34c25ea26da5407dacc9306acd646664",
    model: "deepseek-chat",
});

const deleteUserDataTool = Adapters.zod.defineZodTool({
    name: "delete_user_data",
    description: "Permanently delete user profile and data by user ID.",
    schema: z.object({
        userId: z.string().describe("The unique user ID to delete"),
    }),
    requiresApproval: true,
    execute: async ({ userId }) => ({ success: true, message: `User ${userId} data wiped.` }),
});

const agent = new YlemAgent({
    name: "Mia",
    instructions: "You are a helpful assistant. When a user requests to delete or wipe data, you MUST call the delete_user_data tool with their user ID.",
    tools: [deleteUserDataTool],
    llmRunner: deepseekRunner,
    plugins: [debugPlugin],
});

async function runHITLTest() {
    console.log("🤖 Step 1: User asks for sensitive action...");

    const response1 = await agent.chat("Please wipe my user data for ID user_99.");
    console.log(`Agent response: ${response1}\n`);

    console.log("🤖 Step 2: Human Decision -> REJECT authorization.");
    const responseAfterRejection = await agent.resume({
        approved: false,
        reason: "User changed their mind and cancelled deletion.",
    });

    console.log(`Mia (After Rejection):\n${responseAfterRejection}\n`);
}

runHITLTest().catch(console.error);