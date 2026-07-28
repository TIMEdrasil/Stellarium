export interface DeepSeekRunnerOptions {
    /** DeepSeek API Secret Key */
    apiKey: string;
    /** Base API URL endpoint, defaults to https://api.deepseek.com */
    baseURL?: string;
    /** Model identifier, defaults to deepseek-chat */
    model?: string;
    /** Sampling temperature parameter */
    temperature?: number;
}