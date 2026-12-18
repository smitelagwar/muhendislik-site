"use client";

import dynamic from "next/dynamic";
import type { TourProject } from "@/lib/sanal-tur/catalog";
import { readSahneSettings } from "@/lib/sanal-tur/settings";
import { SahneCatalog } from "../../sahne/sahne-catalog";
import type { TourMode } from "../../editor-bar";

const LazyInterior = dynamic(
  async () => {
    const mod = await import("../../interior");
    const Inner = mod.default;
    return function SettingsAwareInterior(props: {
      rooms: TourProject["rooms"];
      initialRoomId?: number;
      mode: TourMode;
      versionId?: string;
      initialCompare: boolean;
      returnHref: string;
      projectTitle: string;
      projectFloor: string;
    }) {
      const settings = readSahneSettings();
      return (
        <Inner
          {...props}
          initialNight={settings.initialLighting === "night"}
          initialShowHint={settings.showControlHint}
        />
      );
    };
  },
  {
    ssr: false,
    loading: () => (
      <div
        style={{
          minHeight: "100svh",
          background: "#191714",
          color: "#ffffff",
          display: "grid",
          placeItems: "center",
          fontFamily: "var(--font-plex-sans), sans-serif",
          fontSize: 15,
        }}
      >
        3B sahne hazırlanıyor…
      </div>
    ),
  },
);

export function ProjeClient({
  project,
  modeParam,
  roomParam,
  versionParam,
  compareParam,
}: {
  project: TourProject;
  modeParam?: string;
  roomParam?: string;
  versionParam?: string;
  compareParam?: string;
}) {
  const normalizedMode: TourMode | null =
    modeParam === "orijinal"
      ? "original"
      : modeParam === "duzenim"
        ? "personal"
        : modeParam === "surum"
          ? "version"
          : null;

  if (!normalizedMode) {
    return <SahneCatalog initialProjectSlug={project.slug} />;
  }

  const parsedRoomId = roomParam ? Number(roomParam) : NaN;
  const initialRoomId =
    Number.isInteger(parsedRoomId) &&
    project.rooms.some((r) => r.id === parsedRoomId)
      ? parsedRoomId
      : undefined;

  const returnHref =
    normalizedMode === "personal" || normalizedMode === "version"
      ? "/sanal-tur?sekme=duzenlerim"
      : "/sanal-tur";

  return (
    <LazyInterior
      rooms={project.rooms}
      initialRoomId={initialRoomId}
      mode={normalizedMode}
      versionId={versionParam}
      initialCompare={compareParam === "1"}
      returnHref={returnHref}
      projectTitle={project.title}
      projectFloor={project.floorLabel.toLocaleUpperCase("tr-TR")}
    />
  );
}
