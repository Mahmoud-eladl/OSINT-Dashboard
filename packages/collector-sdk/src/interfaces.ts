import { createHash } from "crypto";
import {
  LicensedDataSourceMeta,
  NormalizedIntelInput,
  NormalizedIntelInputSchema,
} from "@osint/shared";

export interface CollectorFetchResult<TRaw> {
  items: TRaw[];
  nextCursor?: string;
}

export interface ICollectorPlugin<TRaw = unknown> {
  readonly manifest: LicensedDataSourceMeta;
  fetchRaw(cursor?: string): Promise<CollectorFetchResult<TRaw>>;
  normalize(rawItem: TRaw): Promise<NormalizedIntelInput>;
  collectAndNormalize(cursor?: string): Promise<NormalizedIntelInput[]>;
  healthCheck(): Promise<boolean>;
}

/**
 * الصنف الأساسي المجرد لجميع جامعي البيانات (BaseCollector)
 * يضمن:
 * 1. التحقق الإلزامي من رخصة المصدر وشروط الاستخدام قبل السحب
 * 2. حساب بصمة النزاهة SHA-256 للبيانات الخام
 * 3. التحقق من صحة المخرجات عبر مخطط Zod الموحد
 */
export abstract class BaseCollector<TRaw = unknown>
  implements ICollectorPlugin<TRaw>
{
  abstract readonly manifest: LicensedDataSourceMeta;

  protected assertLicenseCompliance(): void {
    if (
      !this.manifest.licenseName ||
      !this.manifest.licenseUrl.startsWith("http")
    ) {
      throw new Error(
        `[ComplianceBlock] Collector "${this.manifest.slug}" is missing a valid open license declaration or terms URL.`
      );
    }
  }

  protected computeSha256(payload: unknown): string {
    const serialized =
      typeof payload === "string" ? payload : JSON.stringify(payload);
    return createHash("sha256").update(serialized).digest("hex");
  }

  abstract fetchRaw(cursor?: string): Promise<CollectorFetchResult<TRaw>>;
  abstract normalize(rawItem: TRaw): Promise<NormalizedIntelInput>;

  async collectAndNormalize(cursor?: string): Promise<NormalizedIntelInput[]> {
    this.assertLicenseCompliance();
    const { items } = await this.fetchRaw(cursor);
    const normalizedResults: NormalizedIntelInput[] = [];

    for (const raw of items) {
      const candidate = await this.normalize(raw);
      const parsed = NormalizedIntelInputSchema.safeParse(candidate);
      if (parsed.success) {
        normalizedResults.push(parsed.data);
      }
    }

    return normalizedResults;
  }

  async healthCheck(): Promise<boolean> {
    this.assertLicenseCompliance();
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);
      const res = await fetch(this.manifest.homepageUrl, {
        method: "HEAD",
        signal: controller.signal,
      });
      clearTimeout(timeout);
      return res.ok || res.status === 405;
    } catch {
      return false;
    }
  }
}
