import { YlemPlugin, YlemContext } from '../types';
import { PluginManager } from '../plugin-manager';

export class YlemAgent {
    private pluginManager = new PluginManager();

    constructor(private config: { name?: string } = {}) {}

    public use(plugin: YlemPlugin): this {
        this.pluginManager.register(plugin, this);
        return this;
    }

    public async run(userInput: string, userId: string): Promise<string> {
        const context: YlemContext = {
            userInput,
            userId,
            metadata: {},
            state: new Map(),
        };

        for (const plugin of this.pluginManager.getPlugins()) {
            if (plugin.beforeExecute) {
                await plugin.beforeExecute(context);
            }
        }

        console.log(`[Ylem Engine] Processing input for user [${userId}]: ${context.userInput}`);
        return `Ylem response generated with ${this.pluginManager.size()} plugin(s) loaded.`;
    }
}