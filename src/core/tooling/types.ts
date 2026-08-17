export interface YlemToolParameter {
    type: "string" | "number" | "boolean" | "object" | "array";
    description: string;
    required?: boolean;
    enum?: string[];
}

export interface YlemTool<TParams = any, TResult = any> {
    name: string;
    description: string;
    parameters: Record<string, YlemToolParameter>;
    execute: (params: TParams, context?: any) => Promise<TResult> | TResult;
}

export interface ToolExecutionOptions {
    /** Execution timeout in milliseconds. Default: 15000ms */
    timeoutMs?: number;
    /** Maximum character budget for tool string output. Default: 4000 */
    maxOutputCharacters?: number;
    /** Arbitrary execution context (e.g. userId, sessionId) */
    context?: any;
}

export interface ToolExecutionResult {
    toolName: string;
    success: boolean;
    output: string;
    rawResult?: any;
    error?: string;
}