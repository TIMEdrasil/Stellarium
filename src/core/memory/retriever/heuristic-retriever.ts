import { BaseRetriever } from "./base-retriever";
import type {
    MemoryState,
    StaticProfileItem,
    ProceduralRuleItem,
    EpisodicTimelineItem,
    EntityGraphItem,
} from "../types";
import type { RetrievalOptions, RetrievedMemoryResult } from "./types";

/**
 * Production-ready Heuristic Memory Retriever.
 * Combines full-load static profiling with token-overlap matching for episodic/graph data.
 */
export class HeuristicRetriever extends BaseRetriever {
    private segmenter = new Intl.Segmenter(["zh", "en"], { granularity: "word" });

    private stopwords = new Set([
        "我", "你", "他", "她", "它", "们", "的", "了", "在", "是", "有", "和", "就",
        "不", "人", "都", "一", "一个", "上", "也", "很", "到", "说", "要", "去",
        "你还", "怎么", "吗", "吧", "啊", "呢", "啥", "什么", "这", "那", "这个", "那个",
        "the", "a", "an", "is", "are", "was", "were", "in", "on", "at", "to", "for",
        "of", "and", "or", "it", "you", "i", "me", "my", "do", "does", "how", "what"
    ]);

    public async retrieve(
        state: MemoryState,
        userQuery: string,
        options: RetrievalOptions = {}
    ): Promise<RetrievedMemoryResult> {
        const minConf = options.minConfidence ?? 0.6;
        const maxItems = options.maxItemsPerTier ?? 10;
        const maxBudget = options.maxCharacterBudget ?? 2000;

        const queryTokens = this.tokenize(userQuery);

        // 1. Retrieve High-Value Profiles (Sorted by hitCount & recency)
        const matchedProfiles = (state.staticProfile || [])
            .filter((item) => item.confidence >= minConf)
            .sort((a, b) => b.hitCount - a.hitCount || b.updatedAt.localeCompare(a.updatedAt))
            .slice(0, maxItems);

        // 2. Retrieve Procedural Rules (Always inject high-confidence active directives)
        const matchedRules = (state.proceduralRules || [])
            .filter((item) => item.confidence >= minConf)
            .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
            .slice(0, maxItems);

        // 3. Match Episodic Timeline by keyword overlap
        const matchedEpisodes = (state.episodicTimeline || [])
            .filter((item) => item.confidence >= minConf)
            .map((item) => ({
                item,
                score: this.calculateOverlapScore(queryTokens, `${item.event} ${item.status}`),
            }))
            .filter((entry) => entry.score > 0 || queryTokens.length === 0)
            .sort((a, b) => b.score - a.score)
            .slice(0, maxItems)
            .map((entry) => entry.item);

        // 4. Match Entity Graph by subject/predicate/object overlap
        const matchedEntities = (state.entityGraph || [])
            .filter((item) => item.confidence >= minConf)
            .map((item) => ({
                item,
                score: this.calculateOverlapScore(
                    queryTokens,
                    `${item.subject} ${item.predicate} ${item.object}`
                ),
            }))
            .filter((entry) => entry.score > 0 || queryTokens.length === 0)
            .sort((a, b) => b.score - a.score)
            .slice(0, maxItems)
            .map((entry) => entry.item);

        // 5. Format Prompts with Token Budget Enforcement
        const systemPromptSnippet = this.buildSystemPromptSnippet(
            matchedProfiles,
            matchedRules,
            matchedEpisodes,
            matchedEntities,
            maxBudget
        );

        const extractorContextSnippet = this.buildExtractorContextSnippet(
            matchedProfiles,
            matchedRules,
            matchedEpisodes,
            matchedEntities
        );

        const totalHitCount =
            matchedProfiles.length +
            matchedRules.length +
            matchedEpisodes.length +
            matchedEntities.length;

        return {
            systemPromptSnippet,
            extractorContextSnippet,
            totalHitCount,
            rawHits: {
                profiles: matchedProfiles,
                rules: matchedRules,
                episodes: matchedEpisodes,
                entities: matchedEntities,
            },
        };
    }

    /**
     * Tokenize Chinese and English queries into distinct lowercase terms.
     */
    private tokenize(text: string): string[] {
        if (!text) return [];

        const tokens: string[] = [];
        const segments = this.segmenter.segment(text.toLowerCase());

        for (const segment of segments) {
            if (segment.isWordLike) {
                const word = segment.segment.trim();

                if (word.length > 0 && !this.stopwords.has(word)) {
                    tokens.push(word);
                }
            }
        }

        return tokens;
    }

    /**
     * Simple overlap score based on matched tokens.
     */
    private calculateOverlapScore(queryTokens: string[], targetText: string): number {
        if (queryTokens.length === 0) return 0;
        const targetLower = targetText.toLowerCase();
        let score = 0;
        for (const token of queryTokens) {
            if (targetLower.includes(token)) {
                score += 1;
            }
        }
        return score;
    }

    /**
     * Formats retrieved items into Markdown snippet with Character/Token budget enforcement.
     */
    private buildSystemPromptSnippet(
        profiles: StaticProfileItem[],
        rules: ProceduralRuleItem[],
        episodes: EpisodicTimelineItem[],
        entities: EntityGraphItem[],
        maxBudget: number
    ): string {
        const sections: string[] = [];

        if (profiles.length > 0) {
            const profileText = profiles.map((p) => `- **${p.key}**: ${p.value}`).join("\n");
            sections.push(`### User Profile & Facts:\n${profileText}`);
        }

        if (rules.length > 0) {
            const ruleText = rules
                .map((r) => `- [Rule for ${r.condition}]: ${r.actionDirective}`)
                .join("\n");
            sections.push(`### Operational Preferences & Rules:\n${ruleText}`);
        }

        if (episodes.length > 0) {
            const episodeText = episodes
                .map((e) => `- [${e.timestamp}] ${e.event} (Status: ${e.status})`)
                .join("\n");
            sections.push(`### Ongoing/Past Timeline Events:\n${episodeText}`);
        }

        if (entities.length > 0) {
            const entityText = entities
                .map((e) => `- ${e.subject} -> ${e.predicate} -> ${e.object}`)
                .join("\n");
            sections.push(`### Known Entities:\n${entityText}`);
        }

        if (sections.length === 0) {
            return "";
        }

        let fullSnippet = `## Long-Term Memory Context\n${sections.join("\n\n")}`;

        // Truncate if exceeding character budget
        if (fullSnippet.length > maxBudget) {
            fullSnippet = fullSnippet.substring(0, maxBudget) + "\n...[Memory Truncated Due to Token Limit]";
        }

        return fullSnippet;
    }

    /**
     * Formats a concise JSON-like string specifically tailored for Extractor's existingContext parameter.
     */
    private buildExtractorContextSnippet(
        profiles: StaticProfileItem[],
        rules: ProceduralRuleItem[],
        episodes: EpisodicTimelineItem[],
        entities: EntityGraphItem[]
    ): string {
        const summaryObj: Record<string, any> = {};

        if (profiles.length > 0) {
            summaryObj.staticProfile = profiles.map((p) => ({ key: p.key, value: p.value }));
        }
        if (rules.length > 0) {
            summaryObj.proceduralRules = rules.map((r) => ({
                condition: r.condition,
                directive: r.actionDirective,
            }));
        }
        if (episodes.length > 0) {
            summaryObj.episodicTimeline = episodes.map((e) => ({
                event: e.event,
                status: e.status,
            }));
        }
        if (entities.length > 0) {
            summaryObj.entityGraph = entities.map((e) => `${e.subject}-${e.predicate}->${e.object}`);
        }

        return Object.keys(summaryObj).length > 0
            ? JSON.stringify(summaryObj, null, 2)
            : "None";
    }
}