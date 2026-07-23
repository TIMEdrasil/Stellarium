export interface YlemContext {
    userInput: string;
    userId: string;
    metadata: Record<string, any>;
    state: Map<string, any>;
}

export interface YlemPlugin {
    name: string;
    version: string;

    onInit?: (kernel: any) => Promise<void> | void;
    beforeExecute?: (context: YlemContext) => Promise<void> | void;
    getTools?: () => Record<string, any>;
}