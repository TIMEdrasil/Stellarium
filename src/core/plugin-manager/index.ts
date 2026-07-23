import { YlemPlugin } from '../types';

export class PluginManager {
    private plugins: Map<string, YlemPlugin> = new Map();

    public register(plugin: YlemPlugin, kernel: any): void {
        if (this.plugins.has(plugin.name)) {
            console.warn(`[Ylem Core] Plugin ${plugin.name} already exists. Overwriting.`);
        }
        this.plugins.set(plugin.name, plugin);
        if (plugin.onInit) {
            plugin.onInit(kernel);
        }
    }

    public getPlugins(): IterableIterator<YlemPlugin> {
        return this.plugins.values();
    }

    public size(): number {
        return this.plugins.size;
    }
}