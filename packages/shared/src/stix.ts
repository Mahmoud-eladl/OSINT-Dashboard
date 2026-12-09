import { IntelEventRecord } from "./schemas";

export interface StixBundle {
  type: "bundle";
  id: string;
  objects: Record<string, unknown>[];
}

/**
 * تحويل قائمة الأحداث الاستخباراتية الموحدة إلى حزمة STIX 2.1 قياسية
 * متوافقة مع منصات MISP و OpenCTI وأنظمة SIEM/SOAR
 */
export function exportToStix21Bundle(events: IntelEventRecord[]): StixBundle {
  const objects: Record<string, unknown>[] = [];
  const seenSources = new Set<string>();

  for (const ev of events) {
    const identityId = `identity--${ev.sourceSlug.padEnd(36, "0").slice(0, 36)}`;
    if (!seenSources.has(ev.sourceSlug)) {
      seenSources.add(ev.sourceSlug);
      objects.push({
        type: "identity",
        spec_version: "2.1",
        id: identityId,
        created: ev.ingestedAt.toISOString(),
        modified: ev.ingestedAt.toISOString(),
        name: ev.sourceNameEn,
        identity_class: "organization",
        contact_information: ev.originalUrl,
      });
    }

    if (ev.category === "VULNERABILITY" && ev.cveId) {
      objects.push({
        type: "vulnerability",
        spec_version: "2.1",
        id: `vulnerability--${ev.id.padEnd(36, "0").slice(0, 36)}`,
        created_by_ref: identityId,
        created: ev.occurredAt.toISOString(),
        modified: ev.ingestedAt.toISOString(),
        name: ev.cveId,
        description: ev.summaryEn || ev.summaryAr || ev.title,
        confidence: ev.confidenceScore,
        external_references: [
          {
            source_name: ev.sourceNameEn,
            external_id: ev.cveId,
            url: ev.originalUrl,
          },
        ],
      });
    } else {
      let pattern = `[ipv4-addr:value = '${ev.ipAddress || "0.0.0.0"}']`;
      if (ev.url) {
        pattern = `[url:value = '${ev.url}']`;
      } else if (ev.domain) {
        pattern = `[domain-name:value = '${ev.domain}']`;
      }

      objects.push({
        type: "indicator",
        spec_version: "2.1",
        id: `indicator--${ev.id.padEnd(36, "0").slice(0, 36)}`,
        created_by_ref: identityId,
        created: ev.occurredAt.toISOString(),
        modified: ev.ingestedAt.toISOString(),
        name: ev.title,
        description: ev.summaryEn || ev.summaryAr || ev.title,
        indicator_types: [ev.category.toLowerCase().replace("_", "-")],
        pattern,
        pattern_type: "stix",
        valid_from: ev.occurredAt.toISOString(),
        confidence: ev.confidenceScore,
        labels: ev.tags,
        external_references: [
          {
            source_name: ev.sourceNameEn,
            external_id: ev.externalId,
            url: ev.originalUrl,
          },
        ],
      });
    }
  }

  return {
    type: "bundle",
    id: `bundle--${Date.now().toString(16).padEnd(36, "0").slice(0, 36)}`,
    objects,
  };
}
