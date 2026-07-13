/**
 * Roblox Open Cloud v2 wrappers (official API-key endpoints).
 * These are used as a best-effort ENRICHMENT layer — the public games API
 * remains the primary source for CCU/visits. Everything no-ops gracefully when
 * no API key is configured or the key lacks access (401/403/404 are swallowed).
 */
import { config } from "@/config";
import { robloxGet } from "./robloxFetch";

export function hasOpenCloud(): boolean {
  return config.openCloud.hasKey;
}

export interface CloudUniverse {
  path: string; // "universes/123"
  displayName: string;
  description?: string;
  visibility?: string;
  facebookSocialLink?: unknown;
  voiceChatEnabled?: boolean;
  ageRating?: string; // e.g. "AGE_RATING_ALL"
  desktopEnabled?: boolean;
  mobileEnabled?: boolean;
  tabletEnabled?: boolean;
  consoleEnabled?: boolean;
  vrEnabled?: boolean;
}

/** GET /cloud/v2/universes/{universeId} — universe metadata + device/age flags. */
export async function getUniverseCloud(universeId: number): Promise<CloudUniverse | null> {
  if (!config.openCloud.hasKey) return null;
  return robloxGet<CloudUniverse>(
    `${config.openCloud.baseUrl}/universes/${universeId}`,
    config.cache.gameDetails,
    "cloud-universe",
  );
}

export interface CloudPlace {
  path: string;
  displayName: string;
  description?: string;
  serverSize?: number;
}

/** GET /cloud/v2/universes/{u}/places/{p} — place metadata. */
export async function getPlaceCloud(
  universeId: number,
  placeId: number,
): Promise<CloudPlace | null> {
  if (!config.openCloud.hasKey) return null;
  return robloxGet<CloudPlace>(
    `${config.openCloud.baseUrl}/universes/${universeId}/places/${placeId}`,
    config.cache.gameDetails,
    "cloud-place",
  );
}

/** Map Open Cloud device/age flags onto our Game flag fields. */
export function deviceFlagsFromCloud(u: CloudUniverse): {
  isVr: boolean;
  hasVoiceChat: boolean;
  ageRating: string | null;
  devices: string[];
} {
  const devices: string[] = [];
  if (u.desktopEnabled) devices.push("Computer");
  if (u.mobileEnabled) devices.push("Phone");
  if (u.tabletEnabled) devices.push("Tablet");
  if (u.consoleEnabled) devices.push("Console");
  if (u.vrEnabled) devices.push("VR");
  const age = u.ageRating
    ? u.ageRating.replace(/^AGE_RATING_/, "").replace(/_/g, " ").toLowerCase()
    : null;
  return {
    isVr: !!u.vrEnabled,
    hasVoiceChat: !!u.voiceChatEnabled,
    ageRating: age ? age.charAt(0).toUpperCase() + age.slice(1) : null,
    devices,
  };
}
