import { Injectable } from "@nestjs/common";
import { SEED_INTEL_EVENTS } from "@osint/database";
import {
  calculateConfidenceScore,
  exportToStix21Bundle,
  IntelEventRecord,
  IntelFilterQuery,
  LICENSED_DATA_SOURCES,
  NormalizedIntelInput,
} from "@osint/shared";

@Injectable()
export class IntelligenceService {
  private events: IntelEventRecord[] = [...SEED_INTEL_EVENTS];

  getAllEvents(): IntelEventRecord[] {
    return this.events;
  }

  ingestNormalizedEvents(inputs: NormalizedIntelInput[]): IntelEventRecord[] {
    const added: IntelEventRecord[] = [];

    for (const input of inputs) {
      const sourceMeta =
        LICENSED_DATA_SOURCES.find((s) => s.slug === input.sourceSlug) ||
        LICENSED_DATA_SOURCES[0]!;

      // Check corroboration across existing events sharing the same CVE, IP, or URL
      const matchingEvents = this.events.filter(
        (ev) =>
          (input.cveId && ev.cveId === input.cveId) ||
          (input.ipAddress && ev.ipAddress === input.ipAddress) ||
          (input.url && ev.url === input.url)
      );

      const corroboratingSources = [
        input.sourceSlug,
        ...matchingEvents.map((m) => m.sourceSlug),
      ];

      const { score, breakdown } = calculateConfidenceScore({
        input,
        baseSourceReliability: sourceMeta.baseReliability,
        corroboratingSources,
      });

      const record: IntelEventRecord = {
        ...input,
        id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        sourceNameAr: sourceMeta.nameAr,
        sourceNameEn: sourceMeta.nameEn,
        ingestedAt: new Date(),
        confidenceScore: score,
        confidenceBreakdown: breakdown,
        corroborationCount: breakdown.corroboratingSources.length,
      };

      const existingIdx = this.events.findIndex(
        (e) =>
          e.sourceSlug === record.sourceSlug &&
          e.externalId === record.externalId
      );

      if (existingIdx >= 0) {
        this.events[existingIdx] = record;
      } else {
        this.events.unshift(record);
        added.push(record);
      }
    }

    return added;
  }

  queryEvents(filter: IntelFilterQuery) {
    let filtered = [...this.events];

    if (filter.q && filter.q.trim().length > 0) {
      const qLower = filter.q.trim().toLowerCase();
      filtered = filtered.filter(
        (e) =>
          e.title.toLowerCase().includes(qLower) ||
          (e.summaryAr && e.summaryAr.toLowerCase().includes(qLower)) ||
          (e.summaryEn && e.summaryEn.toLowerCase().includes(qLower)) ||
          (e.cveId && e.cveId.toLowerCase().includes(qLower)) ||
          (e.ipAddress && e.ipAddress.toLowerCase().includes(qLower)) ||
          (e.domain && e.domain.toLowerCase().includes(qLower)) ||
          (e.asn && e.asn.toLowerCase().includes(qLower)) ||
          e.tags.some((t) => t.toLowerCase().includes(qLower))
      );
    }

    if (filter.categories && filter.categories.length > 0) {
      filtered = filtered.filter((e) =>
        filter.categories!.includes(e.category)
      );
    }

    if (filter.severities && filter.severities.length > 0) {
      filtered = filtered.filter((e) =>
        filter.severities!.includes(e.severity)
      );
    }

    if (filter.sources && filter.sources.length > 0) {
      filtered = filtered.filter((e) =>
        filter.sources!.includes(e.sourceSlug)
      );
    }

    if (filter.countries && filter.countries.length > 0) {
      filtered = filtered.filter(
        (e) => e.countryCode && filter.countries!.includes(e.countryCode)
      );
    }

    if (filter.minConfidence > 0) {
      filtered = filtered.filter(
        (e) => e.confidenceScore >= filter.minConfidence
      );
    }

    if (filter.from) {
      const fromTime = new Date(filter.from).getTime();
      filtered = filtered.filter(
        (e) => new Date(e.occurredAt).getTime() >= fromTime
      );
    }

    if (filter.to) {
      const toTime = new Date(filter.to).getTime();
      filtered = filtered.filter(
        (e) => new Date(e.occurredAt).getTime() <= toTime
      );
    }

    // Spatial Bounding Box [minLng, minLat, maxLng, maxLat]
    if (filter.bbox) {
      const [minLng, minLat, maxLng, maxLat] = filter.bbox;
      filtered = filtered.filter(
        (e) =>
          e.latitude !== undefined &&
          e.longitude !== undefined &&
          e.longitude >= minLng &&
          e.longitude <= maxLng &&
          e.latitude >= minLat &&
          e.latitude <= maxLat
      );
    }

    // Sort by newest first
    filtered.sort(
      (a, b) =>
        new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime()
    );

    const total = filtered.length;
    const start = (filter.page - 1) * filter.limit;
    const items = filtered.slice(start, start + filter.limit);

    // Build timeline buckets (by 6-hour intervals) and KPI summary
    const kpis = {
      totalEvents: total,
      criticalCount: filtered.filter((e) => e.severity === "CRITICAL").length,
      highCount: filtered.filter((e) => e.severity === "HIGH").length,
      avgConfidence:
        total > 0
          ? Math.round(
              filtered.reduce((acc, e) => acc + e.confidenceScore, 0) / total
            )
          : 0,
      corroboratedCount: filtered.filter((e) => e.corroborationCount > 1)
        .length,
    };

    return {
      items,
      total,
      page: filter.page,
      limit: filter.limit,
      kpis,
    };
  }

  exportEvents(
    filter: IntelFilterQuery,
    format: "json" | "csv" | "geojson" | "stix"
  ): string | Record<string, unknown> {
    const { items } = this.queryEvents({ ...filter, page: 1, limit: 500 });

    if (format === "stix") {
      return exportToStix21Bundle(items) as unknown as Record<string, unknown>;
    }

    if (format === "geojson") {
      return {
        type: "FeatureCollection",
        features: items
          .filter((e) => e.latitude !== undefined && e.longitude !== undefined)
          .map((e) => ({
            type: "Feature",
            geometry: {
              type: "Point",
              coordinates: [e.longitude, e.latitude],
            },
            properties: {
              id: e.id,
              externalId: e.externalId,
              title: e.title,
              category: e.category,
              severity: e.severity,
              confidenceScore: e.confidenceScore,
              source: e.sourceNameEn,
              originalUrl: e.originalUrl,
              license: e.licenseName,
              occurredAt: e.occurredAt,
            },
          })),
      };
    }

    if (format === "csv") {
      const headers = [
        "id",
        "externalId",
        "category",
        "severity",
        "confidenceScore",
        "sourceSlug",
        "cveId",
        "ipAddress",
        "domain",
        "countryCode",
        "latitude",
        "longitude",
        "occurredAt",
        "originalUrl",
        "licenseName",
      ];
      const rows = items.map((e) =>
        [
          e.id,
          e.externalId,
          e.category,
          e.severity,
          e.confidenceScore,
          e.sourceSlug,
          e.cveId || "",
          e.ipAddress || "",
          e.domain || "",
          e.countryCode || "",
          e.latitude ?? "",
          e.longitude ?? "",
          new Date(e.occurredAt).toISOString(),
          `"${e.originalUrl}"`,
          `"${e.licenseName}"`,
        ].join(",")
      );
      return [headers.join(","), ...rows].join("\n");
    }

    return { count: items.length, exportedAt: new Date(), items };
  }
}
