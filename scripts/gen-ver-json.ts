/**
 * Generator scripts/ver.json dari src/lib/version.ts (mirror 1:1).
 * Pola Task 101 (lanjutan Task 76 di repo saudara): ver.json tak lagi
 * disunting manual — digenerate penuh dari single source of truth
 * sehingga tidak bisa berbeda dari version.ts.
 * Jalankan: npx tsx scripts/gen-ver-json.ts (di root repo web.id).
 */
import { writeFileSync } from "node:fs";
import {
  APP_NAME, APP_DOMAIN, APP_TAGLINE, APP_VERSION, RELEASE_NAME, RELEASE_DATE,
  RELEASE_CHANNEL, RELEASES, CURRENT_RELEASE, PLATFORM_STATS,
  versionFullLabel, isSemVer,
} from "../src/lib/version";

const body = {
  success: true,
  product: {
    name: APP_NAME,
    domain: APP_DOMAIN,
    tagline: APP_TAGLINE,
    url: `https://${APP_DOMAIN}`,
  },
  version: {
    current: APP_VERSION,
    label: versionFullLabel(),
    releaseName: RELEASE_NAME,
    releasedAt: RELEASE_DATE,
    channel: RELEASE_CHANNEL,
    timezone: "Asia/Jakarta (WIB)",
    semverValid: isSemVer(APP_VERSION),
    nextRelease: "Unreleased — antrean ROADMAP-99 (lihat ROADMAP-99.md)",
  },
  stats: PLATFORM_STATS,
  docs: {
    changelog: "/CHANGELOG.md",
    worklog: "/WORKLOG.md",
    roadmap: "/ROADMAP-99.md",
    siblingRepo: "https://github.com/gunaracorp/pusatperizinan",
    nextRelease: "Unreleased — antrean ROADMAP-99 (lihat ROADMAP-99.md)",
  },
  releases: {
    total: RELEASES.length,
    current: CURRENT_RELEASE,
    history: RELEASES,
  },
};

writeFileSync("scripts/ver.json", JSON.stringify(body, null, 2) + "\n");
console.log(`ver.json OK — v${APP_VERSION}, ${RELEASES.length} rilis, models ${PLATFORM_STATS.prismaModels}, tab admin ${PLATFORM_STATS.adminTabs}`);
