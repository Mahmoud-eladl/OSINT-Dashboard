import { Module } from "@nestjs/common";
import { CollectorsController } from "./modules/collectors/collectors.controller";
import { CollectorsService } from "./modules/collectors/collectors.service";
import { IntelligenceController } from "./modules/intelligence/intelligence.controller";
import { IntelligenceService } from "./modules/intelligence/intelligence.service";
import { WatchlistsController } from "./modules/watchlists/watchlists.controller";
import { WatchlistsService } from "./modules/watchlists/watchlists.service";

@Module({
  imports: [],
  controllers: [
    IntelligenceController,
    CollectorsController,
    WatchlistsController,
  ],
  providers: [IntelligenceService, CollectorsService, WatchlistsService],
})
export class AppModule {}
