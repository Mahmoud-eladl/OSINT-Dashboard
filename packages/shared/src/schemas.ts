import { z } from "zod";

export const IntelCategorySchema = z.enum([
  "VULNERABILITY",     // ثغرة أمنية (CVE / KEV)
  "MALICIOUS_IP",      // عنوان IP خبيث أو مصدر هجوم (AbuseIPDB)
  "MALWARE_URL",       // رابط برمجيات خبيثة أو تصيد (URLhaus / ThreatFox)
  "EXPOSED_SERVICE",   // خدمة مكشوفة أو منفذ مفتوح (Shodan InternetDB)
  "THREAT_ADVISORY",   // تنبيه أمني عام (CERT / CISA)
  "DARK_WEB_INTEL",    // استخبارات الويب المظلم والتسريبات (Robin AI Dark Web OSINT)
]);
export type IntelCategory = z.infer<typeof IntelCategorySchema>;

export const SeverityLevelSchema = z.enum([
  "LOW",
  "MEDIUM",
  "HIGH",
  "CRITICAL",
]);
export type SeverityLevel = z.infer<typeof SeverityLevelSchema>;

export const ConfidenceBreakdownSchema = z.object({
  sourceReliability: z.number().min(0).max(1),
  corroborationScore: z.number().min(0).max(1),
  completenessScore: z.number().min(0).max(1),
  freshnessScore: z.number().min(0).max(1),
  corroboratingSources: z.array(z.string()),
  formulaExplanationAr: z.string(),
  formulaExplanationEn: z.string(),
});
export type ConfidenceBreakdown = z.infer<typeof ConfidenceBreakdownSchema>;

export const NormalizedIntelInputSchema = z.object({
  externalId: z.string().min(1),
  sourceSlug: z.string().min(1),
  category: IntelCategorySchema,
  severity: SeverityLevelSchema,
  title: z.string().min(1),
  summaryAr: z.string().optional(),
  summaryEn: z.string().optional(),

  // المؤشرات السيبرانية (Cyber Indicators)
  cveId: z.string().optional(),
  cvssScore: z.number().min(0).max(10).optional(),
  ipAddress: z.string().optional(),
  domain: z.string().optional(),
  url: z.string().optional(),
  asn: z.string().optional(),
  isp: z.string().optional(),
  openPorts: z.array(z.number().int()).default([]),
  tags: z.array(z.string()).default([]),

  // الموقع الجغرافي (Geo-Location)
  countryCode: z.string().length(2).optional(),
  countryNameAr: z.string().optional(),
  countryNameEn: z.string().optional(),
  cityName: z.string().optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),

  // التوقيت والشفافية (Timing & Provenance)
  occurredAt: z.coerce.date(),
  originalUrl: z.string().url(),
  licenseName: z.string().min(1),
  licenseUrl: z.string().url(),
  rawPayloadHash: z.string().min(32),
});
export type NormalizedIntelInput = z.infer<typeof NormalizedIntelInputSchema>;

export const IntelEventRecordSchema = NormalizedIntelInputSchema.extend({
  id: z.string(),
  sourceNameAr: z.string(),
  sourceNameEn: z.string(),
  ingestedAt: z.coerce.date(),
  confidenceScore: z.number().int().min(0).max(100),
  confidenceBreakdown: ConfidenceBreakdownSchema,
  corroborationCount: z.number().int().min(1),
});
export type IntelEventRecord = z.infer<typeof IntelEventRecordSchema>;

export const IntelFilterQuerySchema = z.object({
  q: z.string().optional(),
  categories: z.array(IntelCategorySchema).optional(),
  severities: z.array(SeverityLevelSchema).optional(),
  sources: z.array(z.string()).optional(),
  countries: z.array(z.string().length(2)).optional(),
  minConfidence: z.coerce.number().min(0).max(100).default(0),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  // Bounding box: [minLng, minLat, maxLng, maxLat]
  bbox: z
    .tuple([z.number(), z.number(), z.number(), z.number()])
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(500).default(50),
});
export type IntelFilterQuery = z.infer<typeof IntelFilterQuerySchema>;

export const WatchlistRuleSchema = z.object({
  id: z.string(),
  nameAr: z.string().min(2),
  nameEn: z.string().min(2),
  isActive: z.boolean().default(true),
  categories: z.array(IntelCategorySchema).optional(),
  minSeverity: SeverityLevelSchema.default("HIGH"),
  minConfidence: z.number().min(0).max(100).default(70),
  countries: z.array(z.string().length(2)).optional(),
  keywords: z.array(z.string()).optional(),
  cidrOrIpList: z.array(z.string()).optional(),
  webhookUrl: z.string().url().optional(),
  notifyInApp: z.boolean().default(true),
});
export type WatchlistRule = z.infer<typeof WatchlistRuleSchema>;
