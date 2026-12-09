import { Controller, Get, Inject, Query, Res } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { IntelFilterQuerySchema } from "@osint/shared";
import type { Response } from "express";
import { IntelligenceService } from "./intelligence.service";

@ApiTags("intelligence")
@Controller("intel")
export class IntelligenceController {
  constructor(@Inject(IntelligenceService) private readonly intelService: IntelligenceService) {}

  @Get("events")
  @ApiOperation({
    summary:
      "البحث وتصفية البيانات الاستخباراتية حسب النوع، الخطورة، الموقع الجغرافي، والفترة الزمنية",
  })
  getEvents(@Query() rawQuery: Record<string, string | undefined>) {
    const categories = rawQuery.categories
      ? rawQuery.categories.split(",").filter(Boolean)
      : undefined;
    const severities = rawQuery.severities
      ? rawQuery.severities.split(",").filter(Boolean)
      : undefined;
    const sources = rawQuery.sources
      ? rawQuery.sources.split(",").filter(Boolean)
      : undefined;
    const countries = rawQuery.countries
      ? rawQuery.countries.split(",").filter(Boolean)
      : undefined;
    const bbox = rawQuery.bbox
      ? rawQuery.bbox.split(",").map(Number)
      : undefined;

    const parsed = IntelFilterQuerySchema.parse({
      q: rawQuery.q,
      categories,
      severities,
      sources,
      countries,
      minConfidence: rawQuery.minConfidence ?? 0,
      from: rawQuery.from,
      to: rawQuery.to,
      bbox: bbox && bbox.length === 4 ? bbox : undefined,
      page: rawQuery.page ?? 1,
      limit: rawQuery.limit ?? 100,
    });

    return this.intelService.queryEvents(parsed);
  }

  @Get("export")
  @ApiOperation({
    summary:
      "تصدير النتائج المصفاة بصيغ قياسية: CSV, JSON, GeoJSON, STIX 2.1 Bundle",
  })
  exportData(
    @Query("format") format: "json" | "csv" | "geojson" | "stix" = "json",
    @Query() rawQuery: Record<string, string | undefined>,
    @Res() res: Response
  ) {
    const parsed = IntelFilterQuerySchema.parse({
      q: rawQuery.q,
      minConfidence: rawQuery.minConfidence ?? 0,
      page: 1,
      limit: 500,
    });

    const output = this.intelService.exportEvents(parsed, format);

    if (format === "csv") {
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader(
        "Content-Disposition",
        'attachment; filename="osint-export.csv"'
      );
      return res.send(output);
    }

    res.setHeader("Content-Type", "application/json; charset=utf-8");
    return res.json(output);
  }
}
