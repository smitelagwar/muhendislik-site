export type SahneSettings = {
  initialLighting: "day" | "night";
  showControlHint: boolean;
  rememberLastRoom: boolean;
  galleryFollowRoom: boolean;
};

export const DEFAULT_SAHNE_SETTINGS: SahneSettings = {
  initialLighting: "day",
  showControlHint: true,
  rememberLastRoom: true,
  galleryFollowRoom: true,
};

const SETTINGS_KEY = "sanal-tur.settings.v1";
const LAST_ROOM_PREFIX = "sanal-tur.last-room.v1.";

export function parseSettings(raw: string | null): SahneSettings {
  if (!raw) return { ...DEFAULT_SAHNE_SETTINGS };
  try {
    const parsed = JSON.parse(raw) as Partial<SahneSettings>;
    return {
      initialLighting: parsed.initialLighting === "night" ? "night" : "day",
      showControlHint:
        typeof parsed.showControlHint === "boolean"
          ? parsed.showControlHint
          : DEFAULT_SAHNE_SETTINGS.showControlHint,
      rememberLastRoom:
        typeof parsed.rememberLastRoom === "boolean"
          ? parsed.rememberLastRoom
          : DEFAULT_SAHNE_SETTINGS.rememberLastRoom,
      galleryFollowRoom:
        typeof parsed.galleryFollowRoom === "boolean"
          ? parsed.galleryFollowRoom
          : DEFAULT_SAHNE_SETTINGS.galleryFollowRoom,
    };
  } catch {
    return { ...DEFAULT_SAHNE_SETTINGS };
  }
}

export function readSahneSettings(): SahneSettings {
  try {
    return parseSettings(window.localStorage.getItem(SETTINGS_KEY));
  } catch {
    return { ...DEFAULT_SAHNE_SETTINGS };
  }
}

export function writeSahneSettings(next: SahneSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  } catch {
    // Ignore blocked storage
  }
}

export function readRememberedRoom(projectId: string): number | null {
  try {
    const raw = window.localStorage.getItem(LAST_ROOM_PREFIX + projectId);
    const id = raw ? Number(raw) : NaN;
    return Number.isInteger(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
}

export function writeRememberedRoom(projectId: string, roomId: number): void {
  try {
    window.localStorage.setItem(LAST_ROOM_PREFIX + projectId, String(roomId));
  } catch {
    // Ignore blocked storage
  }
}

export function clearRememberedRoom(projectId: string): void {
  try {
    window.localStorage.removeItem(LAST_ROOM_PREFIX + projectId);
  } catch {
    // Ignore blocked storage
  }
}
