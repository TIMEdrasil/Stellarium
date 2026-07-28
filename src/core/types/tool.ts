import type { YlemContext } from './agent';

/**
 * 纯粹的内核原生 Tool 定义，零外部库依赖
 */
export interface YlemTool<TInput = any, TOutput = any> {
    name: string;
    description: string;
    /** Plain JSON Schema 描述对象 */
    parametersSchema: Record<string, any>;
    /** 原生校验闭包 (可选，用于快速断言) */
    validate?: (args: unknown) => { success: boolean; data?: TInput; error?: string };
    /** 工具执行闭包 */
    execute: (args: TInput, context: YlemContext) => Promise<TOutput>;
}