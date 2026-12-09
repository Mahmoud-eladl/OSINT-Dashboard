import {
  LICENSED_DATA_SOURCES,
  NormalizedIntelInput,
  SeverityLevel,
} from "@osint/shared";
import { GeoIpEnricher } from "../geoip";
import { BaseCollector, CollectorFetchResult } from "../interfaces";

export interface ShodanInternetDbRawItem {
  ip: string;
  ports: number[];
  cpes: string[];
  hostnames: string[];
  tags: string[];
  vulns: string[];
}

export class ShodanInternetDbCollector extends BaseCollector<ShodanInternetDbRawItem> {
  readonly manifest = LICENSED_DATA_SOURCES.find(
    (s) => s.slug === "shodan-internetdb"
  )!;

  private readonly targetIps: string[];

  constructor(
    targetIps: string[] = [
      "197.55.142.19",
      "94.200.114.8",
      "185.220.101.42",
      "212.26.18.77",
    ]
  ) {
    super();
    this.targetIps = targetIps;
  }

  async fetchRaw(): Promise<CollectorFetchResult<ShodanInternetDbRawItem>> {
    this.assertLicenseCompliance();
    const items: ShodanInternetDbRawItem[] = [];

    for (const ip of this.targetIps) {
      const res = await fetch(`${this.manifest.apiEndpoint}/${ip}`, {
        headers: { Accept: "application/json" },
      });
      if (res.ok) {
        const data = (await res.json()) as ShodanInternetDbRawItem;
        items.push(data);
      }
    }

    return { items };
  }

  async normalize(
    rawItem: ShodanInternetDbRawItem
  ): Promise<NormalizedIntelInput> {
    const geo = GeoIpEnricher.enrichIp(rawItem.ip);
    const hasVulns = rawItem.vulns && rawItem.vulns.length > 0;
    const severity: SeverityLevel = hasVulns ? "HIGH" : "MEDIUM";

    return {
      externalId: `SHODAN-${rawItem.ip}`,
      sourceSlug: this.manifest.slug,
      category: "EXPOSED_SERVICE",
      severity,
      title: `خدمات ومنافذ مكشوفة على العنوان ${rawItem.ip} (${rawItem.ports.join(", ")})`,
      summaryAr: `رصد Shodan InternetDB عدد (${rawItem.ports.length}) منافذ مفتوحة و (${rawItem.vulns.length}) ثغرات مرتبطة بالعنوان ${rawItem.ip}.`,
      summaryEn: `Shodan InternetDB observed ${rawItem.ports.length} open ports and ${rawItem.vulns.length} CVEs on ${rawItem.ip}.`,
      cveId: rawItem.vulns[0],
      ipAddress: rawItem.ip,
      domain: rawItem.hostnames[0],
      asn: geo?.asn,
      isp: geo?.isp,
      openPorts: rawItem.ports,
      tags: ["Shodan-InternetDB", ...rawItem.tags, ...rawItem.vulns.slice(0, 3)],
      countryCode: geo?.countryCode,
      countryNameAr: geo?.countryNameAr,
      countryNameEn: geo?.countryNameEn,
      cityName: geo?.cityName,
      latitude: geo?.latitude,
      longitude: geo?.longitude,
      occurredAt: new Date(),
      originalUrl: `https://internetdb.shodan.io/${rawItem.ip}`,
      licenseName: this.manifest.licenseName,
      licenseUrl: this.manifest.licenseUrl,
      rawPayloadHash: this.computeSha256(rawItem),
    };
  }
}
