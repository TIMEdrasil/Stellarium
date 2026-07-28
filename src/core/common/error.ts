import { YlemErrorCode } from "../types";

/**
 * Custom Ylem core runtime exception class.
 * Inherits from standard JavaScript Error with proper prototype chain binding.
 */
export class YlemError extends Error {
    public readonly code: YlemErrorCode;
    public readonly details?: unknown;

    constructor(code: YlemErrorCode, message: string, details?: unknown) {
        super(`[YlemError::${code}] ${message}`);
        this.name = "YlemError";
        this.code = code;
        this.details = details;

        // Restore prototype chain for instanceof checks after TS build compilation
        Object.setPrototypeOf(this, YlemError.prototype);
    }
}