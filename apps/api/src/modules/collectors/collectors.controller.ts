import { Body, Controller, Get, Inject, Param, Patch, Post } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { RobinAiProvider } from "@osint/collector-sdk";
import { CollectorsService } from "./collectors.service";

@ApiTags("collectors")
@Controller("collectors")
export class CollectorsController {
  constructor(@Inject(CollectorsService) private readonly collectorsService: CollectorsService) {}

  @Get()
  @ApiOperation({
    summary:
      "قائمة جميع جامعي البيانات المرخصين (Collectors) وحالة السحب والرخص القانونية",
  })
  listSources() {
    return {
      sources: this.collectorsService.getSources(),
    };
  }

  @Patch(":slug/toggle")
  @ApiOperation({ summary: "تفعيل أو إيقاف جامع بيانات محدد" })
  toggleSource(@Param("slug") slug: string) {
    return this.collectorsService.toggleSource(slug);
  }

  @Post(":slug/sync")
  @ApiOperation({
    summary: "تشغيل عملية سحب وتوحيد فورية من المصدر المرخص",
  })
  async syncNow(@Param("slug") slug: string) {
    return this.collectorsService.triggerCollectionSync(slug);
  }

  @Post("robin-darkweb/investigate")
  @ApiOperation({
    summary:
      "تشغيل استقصاء فوري في الويب المظلم عبر محرك Robin AI (يدعم Gemini API و Ollama المحلي)",
  })
  async investigateDarkWeb(
    @Body()
    body: {
      query: string;
      provider?: RobinAiProvider;
      geminiApiKey?: string;
      geminiModel?: string;
      ollamaBaseUrl?: string;
      ollamaModel?: string;
    }
  ) {
    return this.collectorsService.runRobinDarkWebInvestigation({
      query: body.query || "ransomware leak MENA CVE credentials",
      provider: body.provider,
      geminiApiKey: body.geminiApiKey,
      geminiModel: body.geminiModel,
      ollamaBaseUrl: body.ollamaBaseUrl,
      ollamaModel: body.ollamaModel,
    });
  }
}
