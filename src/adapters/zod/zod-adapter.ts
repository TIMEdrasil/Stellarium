import { z } from 'zod';
import type { YlemTool } from '../../core/types';
import type { DefineZodToolOptions } from './types';

/**
 * 极简将 Zod Schema 转换为 Core 内部平坦 Plain Object 的工具
 * 保证 Core 层无需硬依赖 zod 类型定义
 */
export function zodToPlainSchema(schema: z.ZodObject<any>): Record<string, any> {
    const shape = schema.shape;
    const properties: Record<string, any> = {};
    const required: string[] = [];

    for (const key in shape) {
        const field = shape[key];
        properties[key] = {
            type: field._def.typeName ? field._def.typeName.replace('Zod', '').toLowerCase() : 'string',
            description: field.description || '',
        };
        if (!field.isOptional()) {
            required.push(key);
        }
    }

    return {
        type: 'object',
        properties,
        required,
    };
}

/**
 * 开发者友好工具定义闭包
 * 将 Zod 工具转化为 Ylem 原生 Plain Tool
 */
export function defineZodTool<T extends z.ZodRawShape, TOutput = any>(
    options: DefineZodToolOptions<T, TOutput>
): YlemTool<z.infer<z.ZodObject<T>>, TOutput> {
    return {
        name: options.name,
        description: options.description,
        parametersSchema: zodToPlainSchema(options.schema),
        validate: (args: unknown) => {
            const result = options.schema.safeParse(args);
            if (result.success) {
                return { success: true, data: result.data };
            }
            return { success: false, error: result.error.message };
        },
        execute: (args, context) => options.execute(args, context),
    };
}