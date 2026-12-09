import {
  LICENSED_DATA_SOURCES,
  NormalizedIntelInput,
  SeverityLevel,
} from "@osint/shared";
import { GeoIpEnricher } from "../geoip";
import { BaseCollector, CollectorFetchResult } from "../interfaces";

export interface AbuseIpDbRawItem {
  ipAddress: string;
  countryCode: string;
  abuseConfidenceScore: number;
  lastReportedAt: string;
}

export class AbuseIpDbCollector extends BaseCollector<AbuseIpDbRawItem> {
  readonly manifest = LICENSED_DATA_SOURCES.find(
    (s) => s.slug === "abuseipdb"
  )!;

  async fetchRaw(): Promise<CollectorFetchResult<AbuseIpDbRawItem>> {
    this.assertLicenseCompliance();
    const apiKey = process.env.ABUSEIPDB_API_KEY;
    if (!apiKey) {
      return { items: [] };
    }

    const res = await fetch(`${this.manifest.apiEndpoint}?limit=25`, {
      headers: {
        Key: apiKey,
        Accept: "application/json",
      },
    });
    if (!res.ok) {
      throw new Error(`AbuseIPDB API returned HTTP ${res.status}`);
    }
    const json = (await res.json()) as { data?: AbuseIpDbRawItem[] };
    return {
      items: json.data ?? [],
    };
  }

  async normalize(rawItem: AbuseIpDbRawItem): Promise<NormalizedIntelInput> {
    const geo = GeoIpEnricher.enrichIp(rawItem.ipAddress);
    const severity: SeverityLevel =
      rawItem.abuseConfidenceScore >= 90
        ? "CRITICAL"
        : rawItem.abuseConfidenceScore >= 70
        ? "HIGH"
        : "MEDIUM";

    return {
      externalId: `ABUSEIPDB-${rawItem.ipAddress}`,
      sourceSlug: this.manifest.slug,
      category: "MALICIOUS_IP",
      severity,
      title: `عنوان IP خبيث مبلغ عنه (${rawItem.ipAddress}) — نسبة الإساءة ${rawItem.abuseConfidenceScore}%`,
      summaryAr: `عنوان IP مدرج في القائمة السوداء لـ AbuseIPDB بدرجة إساءة (${rawItem.abuseConfidenceScore}%).`,
      summaryEn: `Malicious IP address reported to AbuseIPDB with abuse confidence score of ${rawItem.abuseConfidenceScore}%.`,
      ipAddress: rawItem.ipAddress,
      asn: geo?.asn,
      isp: geo?.isp,
      openPorts: [],
      tags: ["AbuseIPDB", "Blacklist", "Malicious-IP"],
      countryCode: rawItem.countryCode || geo?.countryCode,
      countryNameAr: geo?.countryNameAr,
      countryNameEn: geo?.countryNameEn,
      cityName: geo?.cityName,
      latitude: geo?.latitude,
      longitude: geo?.longitude,
      occurredAt: new Date(rawItem.lastReportedAt),
      originalUrl: `https://www.abuseipdb.com/check/${rawItem.ipAddress}`,
      licenseName: this.manifest.licenseName,
      licenseUrl: this.manifest.licenseUrl,
      rawPayloadHash: this.computeSha256(rawItem),
    };
  }
}
