import type { YlemContext } from './agent';

export interface YlemTool<TInput = any, TOutput = any> {
    name: string;
    description: string;
    parametersSchema: Record<string, any>;
    requiresApproval?: boolean;
    validate?: (args: unknown) => { success: boolean; data?: TInput; error?: string };
    execute: (args: TInput, context: YlemContext) => Promise<TOutput>;
}