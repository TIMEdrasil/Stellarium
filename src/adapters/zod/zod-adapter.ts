import { z } from "zod";
import type { YlemTool } from "../../core";
import type { DefineZodToolOptions } from "./types";

export function zodToPlainSchema(schema: z.ZodObject<any>): Record<string, any> {
    const shape = schema.shape;
    const properties: Record<string, any> = {};
    const required: string[] = [];

    for (const key in shape) {
        let field = shape[key];
        const isOptional = field.isOptional();
        let description = field.description || "";

        while (field._def.innerType) {
            field = field._def.innerType;
            if (!description && field.description) {
                description = field.description;
            }
        }

        const rawTypeName = field._def.typeName || "ZodString";
        const jsonType = rawTypeName.replace("Zod", "").toLowerCase();

        properties[key] = {
            type: jsonType === "number" ? "number" : jsonType === "boolean" ? "boolean" : "string",
            description,
        };

        if (!isOptional) {
            required.push(key);
        }
    }

    return {
        type: "object",
        properties,
        required,
    };
}

export function defineZodTool<T extends z.ZodRawShape, TOutput = any>(
    options: DefineZodToolOptions<T, TOutput>
): YlemTool<z.infer<z.ZodObject<T>>, TOutput> {
    return {
        name: options.name,
        description: options.description,
        parametersSchema: zodToPlainSchema(options.schema),
        requiresApproval: options.requiresApproval,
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