import { LICENSED_DATA_SOURCES, NormalizedIntelInput } from "@osint/shared";
import { BaseCollector, CollectorFetchResult } from "../interfaces";

export interface CisaKevRawItem {
  cveID: string;
  vendorProject: string;
  product: string;
  vulnerabilityName: string;
  dateAdded: string;
  shortDescription: string;
  requiredAction: string;
}

export class CisaKevCollector extends BaseCollector<CisaKevRawItem> {
  readonly manifest = LICENSED_DATA_SOURCES.find((s) => s.slug === "cisa-kev")!;

  async fetchRaw(): Promise<CollectorFetchResult<CisaKevRawItem>> {
    this.assertLicenseCompliance();
    const res = await fetch(this.manifest.apiEndpoint, {
      headers: { Accept: "application/json" },
    });
    if (!res.ok) {
      throw new Error(`CISA KEV feed returned HTTP ${res.status}`);
    }
    const data = (await res.json()) as { vulnerabilities?: CisaKevRawItem[] };
    return {
      items: (data.vulnerabilities ?? []).slice(0, 25),
    };
  }

  async normalize(rawItem: CisaKevRawItem): Promise<NormalizedIntelInput> {
    return {
      externalId: rawItem.cveID,
      sourceSlug: this.manifest.slug,
      category: "VULNERABILITY",
      severity: "CRITICAL",
      title: `${rawItem.cveID} — استغلال نشط في ${rawItem.vendorProject} ${rawItem.product}`,
      summaryAr: `ثغرة مستغلة فعلياً (${rawItem.vulnerabilityName}). الإجراء المطلوب: ${rawItem.requiredAction}`,
      summaryEn: `${rawItem.shortDescription} Required Action: ${rawItem.requiredAction}`,
      cveId: rawItem.cveID,
      cvssScore: 9.5,
      openPorts: [],
      tags: ["CISA-KEV", "Active-Exploitation", rawItem.vendorProject, rawItem.product],
      countryCode: "US",
      countryNameAr: "الولايات المتحدة",
      countryNameEn: "United States",
      cityName: "Arlington (CISA)",
      latitude: 38.8816,
      longitude: -77.091,
      occurredAt: new Date(rawItem.dateAdded),
      originalUrl: this.manifest.homepageUrl,
      licenseName: this.manifest.licenseName,
      licenseUrl: this.manifest.licenseUrl,
      rawPayloadHash: this.computeSha256(rawItem),
    };
  }
}
