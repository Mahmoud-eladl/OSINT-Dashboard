import { Injectable } from "@nestjs/common";
import { SEED_WATCHLISTS } from "@osint/database";
import {
  IntelEventRecord,
  SeverityLevel,
  WatchlistRule,
} from "@osint/shared";

export interface TriggeredAlert {
  id: string;
  watchlistId: string;
  watchlistNameAr: string;
  watchlistNameEn: string;
  event: IntelEventRecord;
  triggeredAt: Date;
  isRead: boolean;
}

const SEVERITY_RANK: Record<SeverityLevel, number> = {
  LOW: 1,
  MEDIUM: 2,
  HIGH: 3,
  CRITICAL: 4,
};

@Injectable()
export class WatchlistsService {
  private watchlists: WatchlistRule[] = [...SEED_WATCHLISTS];
  private alerts: TriggeredAlert[] = [];

  getWatchlists(): WatchlistRule[] {
    return this.watchlists;
  }

  createWatchlist(rule: Omit<WatchlistRule, "id">): WatchlistRule {
    const created: WatchlistRule = {
      ...rule,
      id: `wl_${Date.now()}`,
    };
    this.watchlists.unshift(created);
    return created;
  }

  toggleWatchlist(id: string): WatchlistRule | undefined {
    const wl = this.watchlists.find((w) => w.id === id);
    if (wl) {
      wl.isActive = !wl.isActive;
    }
    return wl;
  }

  evaluateEvents(events: IntelEventRecord[]): TriggeredAlert[] {
    const newAlerts: TriggeredAlert[] = [];

    for (const ev of events) {
      for (const wl of this.watchlists) {
        if (!wl.isActive) continue;

        if (ev.confidenceScore < wl.minConfidence) continue;
        if (SEVERITY_RANK[ev.severity] < SEVERITY_RANK[wl.minSeverity]) continue;

        if (
          wl.categories &&
          wl.categories.length > 0 &&
          !wl.categories.includes(ev.category)
        ) {
          continue;
        }

        if (
          wl.countries &&
          wl.countries.length > 0 &&
          (!ev.countryCode || !wl.countries.includes(ev.countryCode))
        ) {
          continue;
        }

        if (wl.keywords && wl.keywords.length > 0) {
          const haystack = `${ev.title} ${ev.summaryAr || ""} ${
            ev.summaryEn || ""
          } ${ev.tags.join(" ")}`.toLowerCase();
          const matchedKeyword = wl.keywords.some((kw) =>
            haystack.includes(kw.toLowerCase())
          );
          if (!matchedKeyword) continue;
        }

        const alert: TriggeredAlert = {
          id: `alt_${wl.id}_${ev.id}`,
          watchlistId: wl.id,
          watchlistNameAr: wl.nameAr,
          watchlistNameEn: wl.nameEn,
          event: ev,
          triggeredAt: new Date(),
          isRead: false,
        };

        if (!this.alerts.some((a) => a.id === alert.id)) {
          this.alerts.unshift(alert);
          newAlerts.push(alert);
        }
      }
    }

    return newAlerts;
  }

  getAlerts(): TriggeredAlert[] {
    return this.alerts;
  }
}
