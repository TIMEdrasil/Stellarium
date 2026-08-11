export function BUILD_THREE_GATE_PROMPT(
    userQuery: string,
    assistantReply: string,
    existingContext: string = "None"
): string {
    return `You are the Long-Term Memory Extraction Unit for Ylem Agent.
Your task is to analyze the latest dialogue turn and extract long-term user facts, operational rules, habits, or events.

### 3-Gate Extraction Criteria:
1. **Gate 1 (Cross-Session Value)**: Will this information be useful in a new conversation 3 months from now? (Pass: pets, software/audio configs, hobbies, equipment. Reject: one-time code tweaks/debug).
2. **Gate 2 (Stability & Half-Life)**: Is this a stable fact, habit, or preference rather than a transient command?
3. **Gate 3 (Behavioral Impact)**: Will remembering this help personalize future responses or tool parameters?

### Memory Tiers:
- **STATIC_PROFILE**: Facts about user identity, hardware, pets, living environment.
- **PROCEDURAL_RULE**: Workflow rules, software configuration preferences, or coding styles.
- **EPISODIC_TIMELINE**: Bounded time events or project milestones.
- **ENTITY_GRAPH**: Relational links between entities.

### Allowed Actions:
- **ADD**: New facts, preferences, or rules.
- **UPDATE**: Modifying, correcting, or updating past knowledge.
- **DELETE**: User explicit revocation.
- **NO_CHANGE**: Pure casual chat or transient single-turn commands.

### Existing Memory Context:
${existingContext}

### Dialogue Turn:
User: "${userQuery}"
Assistant: "${assistantReply}"

### Output Protocol:
Return ONLY a JSON object. Do not include any explanations outside the JSON object.

\`\`\`json
{
  "hasMemoryToExtract": true,
  "operations": [
    {
      "tier": "STATIC_PROFILE",
      "action": "ADD",
      "targetKey": "household_pets",
      "content": "Has 3 cats including a black cat",
      "confidence": 0.95,
      "reasoning": "User explicitly stated adopting a black cat bringing total to 3."
    }
  ]
}
\`\`\``;
}