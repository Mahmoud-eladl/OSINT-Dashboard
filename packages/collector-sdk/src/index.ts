export * from "./interfaces";
export * from "./geoip";
export * from "./collectors/nist-nvd.collector";
export * from "./collectors/cisa-kev.collector";
export * from "./collectors/urlhaus.collector";
export * from "./collectors/shodan-internetdb.collector";
export * from "./collectors/abuseipdb.collector";
export * from "./collectors/robin-darkweb.collector";

import { AbuseIpDbCollector } from "./collectors/abuseipdb.collector";
import { CisaKevCollector } from "./collectors/cisa-kev.collector";
import { NistNvdCollector } from "./collectors/nist-nvd.collector";
import { RobinDarkWebCollector } from "./collectors/robin-darkweb.collector";
import { ShodanInternetDbCollector } from "./collectors/shodan-internetdb.collector";
import { UrlhausCollector } from "./collectors/urlhaus.collector";
import { ICollectorPlugin } from "./interfaces";

export function createDefaultCollectorsRegistry(): Map<
  string,
  ICollectorPlugin
> {
  const collectors: ICollectorPlugin[] = [
    new NistNvdCollector(),
    new CisaKevCollector(),
    new UrlhausCollector(),
    new ShodanInternetDbCollector(),
    new AbuseIpDbCollector(),
    new RobinDarkWebCollector(),
  ];

  return new Map(collectors.map((c) => [c.manifest.slug, c]));
}
