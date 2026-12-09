import { ConfidenceBreakdown, NormalizedIntelInput } from "./schemas";

export interface ConfidenceCalculationParams {
  input: NormalizedIntelInput;
  baseSourceReliability: number; // 0.0 to 1.0
  corroboratingSources: string[]; // list of independent source slugs reporting the same IOC/CVE
  now?: Date;
}

/**
 * محرك حساب درجة الثقة الشفاف (Transparent OSINT Confidence Engine)
 *
 * المعادلة الموزونة:
 * C = round(100 * (0.45 * S_source + 0.25 * S_corroboration + 0.15 * S_completeness + 0.15 * S_freshness))
 */
export function calculateConfidenceScore(params: ConfidenceCalculationParams): {
  score: number;
  breakdown: ConfidenceBreakdown;
} {
  const {
    input,
    baseSourceReliability,
    corroboratingSources,
    now = new Date(),
  } = params;

  // 1. موثوقية المصدر الأساسية (0.45)
  const sourceReliability = Math.max(0, Math.min(1, baseSourceReliability));

  // 2. التعضيد من مصادر مستقلة (0.25)
  const uniqueSourcesCount = Math.max(1, new Set(corroboratingSources).size);
  const corroborationScore = Math.min(
    1.0,
    0.5 + 0.25 * (uniqueSourcesCount - 1)
  );

  // 3. اكتمال البيانات الوصفية والأدلة التقنية (0.15)
  let completenessChecks = 0;
  const totalChecks = 5;
  if (input.cveId || input.ipAddress || input.url || input.domain) completenessChecks++;
  if (input.summaryAr || input.summaryEn) completenessChecks++;
  if (input.latitude !== undefined && input.longitude !== undefined) completenessChecks++;
  if (input.tags && input.tags.length > 0) completenessChecks++;
  if (input.asn || input.cvssScore !== undefined) completenessChecks++;
  const completenessScore = Number((completenessChecks / totalChecks).toFixed(2));

  // 4. الحداثة الزمنية (0.15) - decay over days (half-life ~14 days for active indicators)
  const ageHours = Math.max(
    0,
    (now.getTime() - new Date(input.occurredAt).getTime()) / (1000 * 60 * 60)
  );
  const decayLambda = 0.002; // gentle exponential decay per hour
  const freshnessScore = Number(Math.exp(-decayLambda * ageHours).toFixed(2));

  const weightedSum =
    0.45 * sourceReliability +
    0.25 * corroborationScore +
    0.15 * completenessScore +
    0.15 * freshnessScore;

  const score = Math.round(Math.max(0, Math.min(100, weightedSum * 100)));

  return {
    score,
    breakdown: {
      sourceReliability: Number(sourceReliability.toFixed(2)),
      corroborationScore: Number(corroborationScore.toFixed(2)),
      completenessScore,
      freshnessScore,
      corroboratingSources: Array.from(new Set(corroboratingSources)),
      formulaExplanationAr: `حُسبت درجة الثقة (${score}%) بناءً على: موثوقية المصدر (${Math.round(
        sourceReliability * 100
      )}%)، التعضيد من (${uniqueSourcesCount}) مصدر مستقل، اكتمال الأدلة التقنية (${Math.round(
        completenessScore * 100
      )}%)، والحداثة الزمنية (${Math.round(freshnessScore * 100)}%).`,
      formulaExplanationEn: `Confidence (${score}%) computed from: Source Reliability (${Math.round(
        sourceReliability * 100
      )}%), Corroboration across (${uniqueSourcesCount}) independent source(s), Technical Completeness (${Math.round(
        completenessScore * 100
      )}%), and Temporal Freshness (${Math.round(freshnessScore * 100)}%).`,
    },
  };
}
