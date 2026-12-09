import {
  LICENSED_DATA_SOURCES,
  NormalizedIntelInput,
  SeverityLevel,
} from "@osint/shared";
import { BaseCollector, CollectorFetchResult } from "../interfaces";

export interface NvdRawCveItem {
  cve: {
    id: string;
    published: string;
    descriptions?: Array<{ lang: string; value: string }>;
    metrics?: {
      cvssMetricV31?: Array<{
        cvssData: { baseScore: number; baseSeverity: string };
      }>;
    };
    references?: Array<{ url: string }>;
  };
}

export class NistNvdCollector extends BaseCollector<NvdRawCveItem> {
  readonly manifest = LICENSED_DATA_SOURCES.find((s) => s.slug === "nist-nvd")!;

  async fetchRaw(cursor?: string): Promise<CollectorFetchResult<NvdRawCveItem>> {
    this.assertLicenseCompliance();
    const url = new URL(this.manifest.apiEndpoint);
    url.searchParams.set("resultsPerPage", "20");
    if (cursor) {
      url.searchParams.set("startIndex", cursor);
    }

    const headers: Record<string, string> = {
      Accept: "application/json",
      "User-Agent": "OSINT-Cyber-Dashboard/1.0 (Open-Source Licensed Collector)",
    };
    if (process.env.NVD_API_KEY) {
      headers["apiKey"] = process.env.NVD_API_KEY;
    }

    const response = await fetch(url.toString(), { headers });
    if (!response.ok) {
      throw new Error(`NIST NVD API returned HTTP ${response.status}`);
    }
    const json = (await response.json()) as {
      vulnerabilities?: NvdRawCveItem[];
    };
    return {
      items: json.vulnerabilities ?? [],
    };
  }

  async normalize(rawItem: NvdRawCveItem): Promise<NormalizedIntelInput> {
    const cveId = rawItem.cve.id;
    const descEn =
      rawItem.cve.descriptions?.find((d) => d.lang === "en")?.value ||
      `Security vulnerability ${cveId} published in NIST NVD.`;
    const metric = rawItem.cve.metrics?.cvssMetricV31?.[0]?.cvssData;
    const cvssScore = metric?.baseScore ?? 7.5;

    let severity: SeverityLevel = "MEDIUM";
    if (cvssScore >= 9.0) severity = "CRITICAL";
    else if (cvssScore >= 7.0) severity = "HIGH";
    else if (cvssScore < 4.0) severity = "LOW";

    return {
      externalId: cveId,
      sourceSlug: this.manifest.slug,
      category: "VULNERABILITY",
      severity,
      title: `${cveId} — ثغرة أمنية مسجلة في قاعدة بيانات NIST NVD`,
      summaryAr: `ثغرة أمنية قياسية (${cveId}) بدرجة خطورة CVSS (${cvssScore}). يُرجى مراجعة المصدر الأصلي لتفاصيل الحزم المتأثرة.`,
      summaryEn: descEn,
      cveId,
      cvssScore,
      openPorts: [],
      tags: ["CVE", "NVD", severity],
      countryCode: "US",
      countryNameAr: "الولايات المتحدة",
      countryNameEn: "United States",
      cityName: "Gaithersburg (NIST)",
      latitude: 39.1344,
      longitude: -77.2167,
      occurredAt: new Date(rawItem.cve.published),
      originalUrl: `https://nvd.nist.gov/vuln/detail/${cveId}`,
      licenseName: this.manifest.licenseName,
      licenseUrl: this.manifest.licenseUrl,
      rawPayloadHash: this.computeSha256(rawItem),
    };
  }
}
