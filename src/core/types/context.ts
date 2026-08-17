export type Role = "system" | "user" | "assistant" | "tool";

export interface ToolCallItem {
    id?: string;
    type: "function";
    function: {
        name: string;
        arguments: string | Record<string, any>;
    };
}

export interface YlemMessage {
    role: Role;
    content: string;
    name?: string;
    tool_call_id?: string;
    tool_calls?: ToolCallItem[];
}

export interface YlemContext {
    userId: string;
    sessionId?: string;
    messages: YlemMessage[];
    metadata?: Record<string, any>;
}