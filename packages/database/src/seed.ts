import { PrismaClient } from "@prisma/client";
import { LICENSED_DATA_SOURCES } from "@osint/shared";
import { SEED_INTEL_EVENTS, SEED_WATCHLISTS } from "./seed-data";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding licensed open-source intelligence sources...");

  const sourceMap = new Map<string, string>();

  for (const src of LICENSED_DATA_SOURCES) {
    const upserted = await prisma.dataSource.upsert({
      where: { slug: src.slug },
      update: {
        nameAr: src.nameAr,
        nameEn: src.nameEn,
        descriptionAr: src.descriptionAr,
        descriptionEn: src.descriptionEn,
        licenseName: src.licenseName,
        licenseUrl: src.licenseUrl,
        homepageUrl: src.homepageUrl,
        apiEndpoint: src.apiEndpoint,
        baseReliability: src.baseReliability,
        rateLimitPerMin: src.rateLimitPerMin,
        defaultIntervalMinutes: src.defaultIntervalMinutes,
        lastSyncAt: new Date(),
        lastSyncStatus: "HEALTHY",
      },
      create: {
        slug: src.slug,
        nameAr: src.nameAr,
        nameEn: src.nameEn,
        descriptionAr: src.descriptionAr,
        descriptionEn: src.descriptionEn,
        licenseName: src.licenseName,
        licenseUrl: src.licenseUrl,
        homepageUrl: src.homepageUrl,
        apiEndpoint: src.apiEndpoint,
        baseReliability: src.baseReliability,
        rateLimitPerMin: src.rateLimitPerMin,
        defaultIntervalMinutes: src.defaultIntervalMinutes,
        lastSyncAt: new Date(),
        lastSyncStatus: "HEALTHY",
      },
    });
    sourceMap.set(src.slug, upserted.id);
  }

  console.log("Seeding normalized OSINT cyber events...");
  for (const ev of SEED_INTEL_EVENTS) {
    const sourceId = sourceMap.get(ev.sourceSlug);
    if (!sourceId) continue;

    await prisma.intelEvent.upsert({
      where: {
        sourceId_externalId: {
          sourceId,
          externalId: ev.externalId,
        },
      },
      update: {
        confidenceScore: ev.confidenceScore,
        confidenceBreakdown: ev.confidenceBreakdown as object,
        corroborationCount: ev.corroborationCount,
      },
      create: {
        id: ev.id,
        externalId: ev.externalId,
        sourceId,
        category: ev.category,
        severity: ev.severity,
        title: ev.title,
        summaryAr: ev.summaryAr,
        summaryEn: ev.summaryEn,
        cveId: ev.cveId,
        cvssScore: ev.cvssScore,
        ipAddress: ev.ipAddress,
        domain: ev.domain,
        url: ev.url,
        asn: ev.asn,
        isp: ev.isp,
        openPorts: ev.openPorts,
        tags: ev.tags,
        countryCode: ev.countryCode,
        countryNameAr: ev.countryNameAr,
        countryNameEn: ev.countryNameEn,
        cityName: ev.cityName,
        latitude: ev.latitude,
        longitude: ev.longitude,
        occurredAt: ev.occurredAt,
        ingestedAt: ev.ingestedAt,
        originalUrl: ev.originalUrl,
        licenseName: ev.licenseName,
        licenseUrl: ev.licenseUrl,
        confidenceScore: ev.confidenceScore,
        confidenceBreakdown: ev.confidenceBreakdown as object,
        corroborationCount: ev.corroborationCount,
        rawPayloadHash: ev.rawPayloadHash,
      },
    });
  }

  console.log("Seeding default watchlists...");
  for (const wl of SEED_WATCHLISTS) {
    await prisma.watchlist.upsert({
      where: { id: wl.id },
      update: {
        nameAr: wl.nameAr,
        nameEn: wl.nameEn,
        isActive: wl.isActive,
      },
      create: {
        id: wl.id,
        nameAr: wl.nameAr,
        nameEn: wl.nameEn,
        isActive: wl.isActive,
        categories: wl.categories ?? [],
        minSeverity: wl.minSeverity,
        minConfidence: wl.minConfidence,
        countries: wl.countries ?? [],
        keywords: wl.keywords ?? [],
        cidrOrIpList: wl.cidrOrIpList ?? [],
        notifyInApp: wl.notifyInApp,
      },
    });
  }

  console.log("OSINT Database seeding completed successfully.");
}

main()
  .catch((err) => {
    console.error("Failed to seed OSINT database:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
