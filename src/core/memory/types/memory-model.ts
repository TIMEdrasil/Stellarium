export type MemoryTier =
    | "STATIC_PROFILE"
    | "PROCEDURAL_RULE"
    | "EPISODIC_TIMELINE"
    | "ENTITY_GRAPH";

export interface BaseMemoryItem {
    id: string;
    confidence: number;
    createdAt: string;
    updatedAt: string;
    hitCount: number;
}

export interface StaticProfileItem extends BaseMemoryItem {
    key: string;
    value: string;
    category?: string;
}

export interface ProceduralRuleItem extends BaseMemoryItem {
    condition: string;
    actionDirective: string;
}

export interface EpisodicTimelineItem extends BaseMemoryItem {
    event: string;
    timestamp: string;
    status: "IN_PROGRESS" | "COMPLETED" | "TERMINATED";
}

export interface EntityGraphItem extends BaseMemoryItem {
    subject: string;
    predicate: string;
    object: string;
}

export interface MemoryState {
    staticProfile: StaticProfileItem[];
    proceduralRules: ProceduralRuleItem[];
    episodicTimeline: EpisodicTimelineItem[];
    entityGraph: EntityGraphItem[];
}