type EventHandler = (...args: any[]) => void;

export class EventBus {
    private listeners: Map<string, Set<EventHandler>> = new Map();

    public on(event: string, handler: EventHandler): void {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, new Set());
        }
        this.listeners.get(event)!.add(handler);
    }

    public off(event: string, handler: EventHandler): void {
        const handlers = this.listeners.get(event);
        if (handlers) {
            handlers.delete(handler);
        }
    }

    public emit(event: string, ...args: any[]): void {
        const handlers = this.listeners.get(event);
        if (handlers) {
            handlers.forEach((handler) => handler(...args));
        }
    }
}