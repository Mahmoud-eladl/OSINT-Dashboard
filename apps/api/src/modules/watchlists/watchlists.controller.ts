import { Body, Controller, Get, Inject, Param, Patch, Post } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { WatchlistRuleSchema } from "@osint/shared";
import { IntelligenceService } from "../intelligence/intelligence.service";
import { WatchlistsService } from "./watchlists.service";

@ApiTags("watchlists")
@Controller("watchlists")
export class WatchlistsController {
  constructor(
    @Inject(WatchlistsService) private readonly watchlistsService: WatchlistsService,
    @Inject(IntelligenceService) private readonly intelService: IntelligenceService
  ) {
    // Evaluate initial seed events against active watchlists on startup
    this.watchlistsService.evaluateEvents(this.intelService.getAllEvents());
  }

  @Get()
  @ApiOperation({ summary: "عرض جميع قوائم المراقبة النشطة والمعطلة" })
  listWatchlists() {
    return {
      watchlists: this.watchlistsService.getWatchlists(),
      alerts: this.watchlistsService.getAlerts(),
    };
  }

  @Post()
  @ApiOperation({ summary: "إنشاء قاعدة مراقبة وتنبيه جديدة (Watchlist Rule)" })
  createWatchlist(@Body() body: Record<string, unknown>) {
    const parsed = WatchlistRuleSchema.omit({ id: true }).parse(body);
    const created = this.watchlistsService.createWatchlist(parsed);
    this.watchlistsService.evaluateEvents(this.intelService.getAllEvents());
    return created;
  }

  @Patch(":id/toggle")
  @ApiOperation({ summary: "تفعيل أو إيقاف قائمة مراقبة" })
  toggleWatchlist(@Param("id") id: string) {
    return this.watchlistsService.toggleWatchlist(id);
  }
}
