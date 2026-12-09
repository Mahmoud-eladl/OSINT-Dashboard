# دليل تطوير وإضافة جامعي بيانات جدد (Collector Plugin Developer Guide)

تعتمد المنصة على حزمة `@osint/collector-sdk` لعزل كل مصدر مفتوح في إضافة مستقلة.

## خطوات إضافة مصدر جديد

1. أنشئ ملفاً جديداً داخل `packages/collector-sdk/src/collectors/my-source.collector.ts`.
2. قم بوراثة الصنف المجرد `BaseCollector<TRaw>` وتطبيق الدالتين `fetchRaw` و `normalize`:

```typescript
import { BaseCollector, CollectorFetchResult } from "../interfaces";
import { LicensedDataSourceMeta, NormalizedIntelInput } from "@osint/shared";

export class MyCustomCollector extends BaseCollector<MyRawItem> {
  readonly manifest: LicensedDataSourceMeta = {
    slug: "my-open-feed",
    nameAr: "خلاصة استخباراتية مفتوحة",
    nameEn: "My Open Threat Feed",
    descriptionAr: "وصف المصدر بالعربية",
    descriptionEn: "Source description in English",
    licenseName: "CC BY 4.0",
    licenseUrl: "https://example.org/license",
    homepageUrl: "https://example.org",
    apiEndpoint: "https://api.example.org/v1/feed",
    baseReliability: 0.85,
    rateLimitPerMin: 20,
    defaultIntervalMinutes: 30,
  };

  async fetchRaw(): Promise<CollectorFetchResult<MyRawItem>> {
    this.assertLicenseCompliance();
    const res = await fetch(this.manifest.apiEndpoint);
    const items = await res.json();
    return { items };
  }

  async normalize(raw: MyRawItem): Promise<NormalizedIntelInput> {
    return {
      externalId: raw.id,
      sourceSlug: this.manifest.slug,
      category: "THREAT_ADVISORY",
      severity: "MEDIUM",
      title: raw.title,
      openPorts: [],
      tags: ["Custom-Feed"],
      occurredAt: new Date(raw.timestamp),
      originalUrl: raw.url,
      licenseName: this.manifest.licenseName,
      licenseUrl: this.manifest.licenseUrl,
      rawPayloadHash: this.computeSha256(raw),
    };
  }
}
```

3. سجّل الإضافة في `createDefaultCollectorsRegistry` داخل `packages/collector-sdk/src/index.ts`.
