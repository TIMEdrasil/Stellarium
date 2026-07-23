<template>
  <div style="padding: 24px; font-family: system-ui, -apple-system, sans-serif; max-width: 640px; margin: 0 auto;">
    <h2>🚀 Ylem Agent Playground</h2>
    <p style="color: #666; font-size: 14px;">Local test component (Loading directly from dist/ output)</p>

    <div style="margin-bottom: 16px; display: flex; gap: 8px;">
      <input
          v-model="userInput"
          placeholder="Enter instruction to test Agent..."
          style="flex: 1; padding: 10px; border: 1px solid #ccc; border-radius: 6px; font-size: 14px;"
      />
      <button
          @click="handleSend"
          style="padding: 10px 20px; background-color: #0F172A; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 500;"
      >
        Run Agent
      </button>
    </div>

    <div style="background: #F8FAFC; border: 1px solid #E2E8F0; padding: 16px; border-radius: 8px;">
      <h4 style="margin-top: 0; color: #334155;">Execution Output Log:</h4>
      <pre style="white-space: pre-wrap; word-break: break-all; margin: 0; font-family: monospace; font-size: 13px; color: #0F172A;">{{ responseText }}</pre>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
// Load dist/index.js directly to simulate real third-party import
import { YlemAgent, OpenAIPlugin } from '../dist/index.js';

const userInput = ref('Analyze the current Agent architecture');
const responseText = ref('Waiting for execution...');

const handleSend = async () => {
  responseText.value = 'Agent running...';

  try {
    const agent = new YlemAgent();
    agent.use(new OpenAIPlugin({}));

    const res = await agent.run(userInput.value, 'dev_user_01');
    responseText.value = res;
  } catch (error) {
    responseText.value = `[Execution Failed]: ${(error as Error).message}`;
  }
};
</script>