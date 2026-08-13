import { z } from 'zod';
import type { YlemContext } from '../../../core';

export interface DefineZodToolOptions<T extends z.ZodRawShape, TOutput = any> {
    name: string;
    description: string;
    schema: z.ZodObject<T>;
    requiresApproval?: boolean;
    execute: (args: z.infer<z.ZodObject<T>>, context: YlemContext) => Promise<TOutput>;
}