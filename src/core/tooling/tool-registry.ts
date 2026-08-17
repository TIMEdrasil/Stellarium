import type { YlemTool } from "./types";

/**
 * Central registry for YlemTools.
 * Handles tool storage, lookup, and JSON Schema generation.
 */
export class ToolRegistry {
    private tools = new Map<string, YlemTool>();

    constructor(initialTools: YlemTool[] = []) {
        for (const tool of initialTools) {
            this.register(tool);
        }
    }

    public register(tool: YlemTool): void {
        if (!tool.name || typeof tool.execute !== "function") {
            throw new Error(`[ToolRegistry] Invalid tool definition for '${tool.name}'.`);
        }
        this.tools.set(tool.name, tool);
    }

    public get(name: string): YlemTool | undefined {
        return this.tools.get(name);
    }

    public getAll(): YlemTool[] {
        return Array.from(this.tools.values());
    }

    /**
     * Converts registered tools into standard OpenAI/DeepSeek Tool Definition Schemas.
     */
    public toOpenAISchema(): any[] {
        return this.getAll().map((tool) => {
            const properties: Record<string, any> = {};
            const required: string[] = [];

            for (const [key, param] of Object.entries(tool.parameters || {})) {
                properties[key] = {
                    type: param.type,
                    description: param.description,
                    ...(param.enum ? { enum: param.enum } : {}),
                };
                if (param.required) {
                    required.push(key);
                }
            }

            return {
                type: "function",
                function: {
                    name: tool.name,
                    description: tool.description,
                    parameters: {
                        type: "object",
                        properties,
                        required,
                    },
                },
            };
        });
    }

    /**
     * Formats tools into an XML representation for prompt-level fallback.
     */
    public toXmlManifest(): string {
        if (this.tools.size === 0) return "";

        const list = this.getAll().map((tool) => {
            const params = JSON.stringify(tool.parameters, null, 2);
            return `<tool name="${tool.name}">
  <description>${tool.description}</description>
  <parameters>${params}</parameters>
</tool>`;
        });

        return `<available_tools>\n${list.join("\n")}\n</available_tools>`;
    }
}