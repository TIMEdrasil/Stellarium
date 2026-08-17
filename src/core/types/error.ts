/**
 * Standard error codes for Ylem core subsystems
 */
export enum YlemErrorCode {
    INVALID_TOOL_ARGS = "INVALID_TOOL_ARGS",
    TOOL_EXECUTION_ERROR = "TOOL_EXECUTION_ERROR",
    LLM_PROVIDER_ERROR = "LLM_PROVIDER_ERROR",
    RECURSION_LIMIT_EXCEEDED = "RECURSION_LIMIT_EXCEEDED",
    CONTEXT_OVERFLOW = "CONTEXT_OVERFLOW",
    UNKNOWN_ERROR = "UNKNOWN_ERROR",
}

export class YlemError extends Error {
    public code: YlemErrorCode;
    public details?: any;

    constructor(message: string, code: YlemErrorCode = YlemErrorCode.UNKNOWN_ERROR, details?: any) {
        super(message);
        this.name = "YlemError";
        this.code = code;
        this.details = details;
    }
}