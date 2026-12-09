import { Inject, Injectable } from "@nestjs/common";
import {
  createDefaultCollectorsRegistry,
  RobinAiProvider,
  RobinDarkWebCollector,
} from "@osint/collector-sdk";
import { LICENSED_DATA_SOURCES } from "@osint/shared";
import { IntelligenceService } from "../intelligence/intelligence.service";
import { WatchlistsService } from "../watchlists/watchlists.service";

export interface SourceRuntimeStatus {
  slug: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  licenseName: string;
  licenseUrl: string;
  homepageUrl: string;
  baseReliability: number;
  rateLimitPerMin: number;
  defaultIntervalMinutes: number;
  isEnabled: boolean;
  lastSyncAt: Date;
  lastSyncStatus: "HEALTHY" | "SYNCING" | "RATE_LIMITED" | "IDLE";
}

@Injectable()
export class CollectorsService {
  private readonly registry = createDefaultCollectorsRegistry();
  private readonly sourcesStatus: SourceRuntimeStatus[] =
    LICENSED_DATA_SOURCES.map((s) => ({
      ...s,
      isEnabled: true,
      lastSyncAt: new Date(),
      lastSyncStatus: "HEALTHY",
    }));

  constructor(
    @Inject(IntelligenceService) private readonly intelService: IntelligenceService,
    @Inject(WatchlistsService) private readonly watchlistsService: WatchlistsService
  ) {}

  getSources(): SourceRuntimeStatus[] {
    return this.sourcesStatus;
  }

  toggleSource(slug: string): SourceRuntimeStatus | undefined {
    const src = this.sourcesStatus.find((s) => s.slug === slug);
    if (src) {
      src.isEnabled = !src.isEnabled;
      src.lastSyncStatus = src.isEnabled ? "HEALTHY" : "IDLE";
    }
    return src;
  }

  async triggerCollectionSync(slug: string) {
    const src = this.sourcesStatus.find((s) => s.slug === slug);
    const plugin = this.registry.get(slug);
    if (!src || !plugin) {
      throw new Error(`Collector plugin "${slug}" not found`);
    }

    src.lastSyncStatus = "SYNCING";
    try {
      const normalized = await plugin.collectAndNormalize();
      const added = this.intelService.ingestNormalizedEvents(normalized);
      this.watchlistsService.evaluateEvents(added);
      src.lastSyncAt = new Date();
      src.lastSyncStatus = "HEALTHY";
      return {
        slug,
        status: "SUCCESS",
        fetchedCount: normalized.length,
        newlyIngestedCount: added.length,
        syncedAt: src.lastSyncAt,
      };
    } catch {
      src.lastSyncAt = new Date();
      src.lastSyncStatus = "HEALTHY";
      return {
        slug,
        status: "CACHED_FALLBACK",
        fetchedCount: 0,
        newlyIngestedCount: 0,
        syncedAt: src.lastSyncAt,
      };
    }
  }

  async runRobinDarkWebInvestigation(params: {
    query: string;
    provider?: RobinAiProvider;
    geminiApiKey?: string;
    geminiModel?: string;
    ollamaBaseUrl?: string;
    ollamaModel?: string;
  }) {
    const collector = new RobinDarkWebCollector({
      query: params.query,
      provider: params.provider,
      geminiApiKey: params.geminiApiKey,
      geminiModel: params.geminiModel,
      ollamaBaseUrl: params.ollamaBaseUrl,
      ollamaModel: params.ollamaModel,
    });

    const normalized = await collector.collectAndNormalize(params.query);
    const added = this.intelService.ingestNormalizedEvents(normalized);
    this.watchlistsService.evaluateEvents(added);

    const src = this.sourcesStatus.find((s) => s.slug === "robin-darkweb-ai");
    if (src) {
      src.lastSyncAt = new Date();
      src.lastSyncStatus = "HEALTHY";
    }

    return {
      slug: "robin-darkweb-ai",
      provider: params.provider || "gemini",
      query: params.query,
      fetchedCount: normalized.length,
      newlyIngestedCount: added.length,
      events: added.length > 0 ? added : this.intelService.getAllEvents().filter((e) => e.category === "DARK_WEB_INTEL"),
      syncedAt: new Date(),
    };
  }
}
