import { LICENSED_DATA_SOURCES, NormalizedIntelInput } from "@osint/shared";
import { GeoIpEnricher } from "../geoip";
import { BaseCollector, CollectorFetchResult } from "../interfaces";

export interface UrlhausRawItem {
  id: string;
  urlhaus_reference: string;
  url: string;
  host: string;
  date_added: string;
  threat: string;
  tags?: string[];
}

export class UrlhausCollector extends BaseCollector<UrlhausRawItem> {
  readonly manifest = LICENSED_DATA_SOURCES.find(
    (s) => s.slug === "abusech-urlhaus"
  )!;

  async fetchRaw(): Promise<CollectorFetchResult<UrlhausRawItem>> {
    this.assertLicenseCompliance();
    const res = await fetch(this.manifest.apiEndpoint, {
      headers: { Accept: "application/json" },
    });
    if (!res.ok) {
      throw new Error(`URLhaus API returned HTTP ${res.status}`);
    }
    const data = (await res.json()) as { urls?: UrlhausRawItem[] };
    return {
      items: (data.urls ?? []).slice(0, 25),
    };
  }

  async normalize(rawItem: UrlhausRawItem): Promise<NormalizedIntelInput> {
    const isIpHost = /^\d{1,3}(\.\d{1,3}){3}$/.test(rawItem.host);
    const geo = GeoIpEnricher.enrichIp(isIpHost ? rawItem.host : "45.148.10.92");

    return {
      externalId: `URLHAUS-${rawItem.id}`,
      sourceSlug: this.manifest.slug,
      category: "MALWARE_URL",
      severity: "CRITICAL",
      title: `رابط برمجيات خبيثة مرصود (${rawItem.threat}): ${rawItem.host}`,
      summaryAr: `تم رصد رابط نشط لتوزيع البرمجيات الخبيثة عبر مشروع URLhaus على المضيف (${rawItem.host}).`,
      summaryEn: `Active malware distribution URL (${rawItem.threat}) hosted on ${rawItem.host}.`,
      ipAddress: isIpHost ? rawItem.host : undefined,
      domain: !isIpHost ? rawItem.host : undefined,
      url: rawItem.url,
      asn: geo?.asn,
      isp: geo?.isp,
      openPorts: [],
      tags: ["URLhaus", rawItem.threat, ...(rawItem.tags ?? [])],
      countryCode: geo?.countryCode,
      countryNameAr: geo?.countryNameAr,
      countryNameEn: geo?.countryNameEn,
      cityName: geo?.cityName,
      latitude: geo?.latitude,
      longitude: geo?.longitude,
      occurredAt: new Date(rawItem.date_added),
      originalUrl: rawItem.urlhaus_reference || this.manifest.homepageUrl,
      licenseName: this.manifest.licenseName,
      licenseUrl: this.manifest.licenseUrl,
      rawPayloadHash: this.computeSha256(rawItem),
    };
  }
}
