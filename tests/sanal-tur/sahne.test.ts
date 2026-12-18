import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  MUSTAFA_SELVI_PROJECT,
  PROJECTS,
  filterProjects,
  findExactGalleryIndexForRoom,
  findProjectBySlug,
  getDefaultRoom,
  parseSupportedInvite,
  resolveGalleryTarget,
  type TourProject,
} from "../../src/lib/sanal-tur/catalog";
import { computeLayoutDiff } from "../../src/lib/sanal-tur/layout-diff";
import {
  DEFAULT_SAHNE_SETTINGS,
  parseSettings,
} from "../../src/lib/sanal-tur/settings";
import { items, origin, removed, type Layout } from "../../src/app/sanal-tur/layout-data";

function makeSyntheticProjects(count: number): TourProject[] {
  const names = [
    "Mustafa Selvi",
    "Çınar Konakları",
    "Şelale Rezidans",
    "Irmak Bahçe",
    "İpek Evleri",
    "Güneş Teras",
    "Körfez Yaşam",
    "Zeytinlik Blok B",
  ];
  return Array.from({ length: count }, (_, idx) => ({
    ...MUSTAFA_SELVI_PROJECT,
    id: `proje-${idx + 1}`,
    slug: `proje-${idx + 1}`,
    title: names[idx % names.length],
    floorLabel: `${idx + 1}. Kat`,
    unitCountLabel: `${4 + idx} Daire`,
  }));
}

describe("Sahne catalog & multi-project directory", () => {
  it("contains only real Mustafa Selvi project in production catalog", () => {
    assert.equal(PROJECTS.length, 1);
    assert.equal(PROJECTS[0].slug, "mustafa-selvi");
    assert.equal(PROJECTS[0].gallery.length, 28);
    const def = getDefaultRoom(MUSTAFA_SELVI_PROJECT);
    assert.equal(def.unit, 10);
    assert.equal(def.label, "Salon");
  });

  it("resolves valid slug and returns null for unknown slug (no silent fallback)", () => {
    assert.equal(findProjectBySlug("mustafa-selvi")?.id, "mustafa-selvi");
    assert.equal(findProjectBySlug("MUSTAFA-SELVİ"), null);
    assert.equal(findProjectBySlug("olmayan-bina"), null);
    assert.equal(findProjectBySlug(""), null);
  });

  it("supports 2 and 8 synthetic projects with Turkish-aware search", () => {
    const two = makeSyntheticProjects(2);
    assert.equal(filterProjects(two, "").length, 2);
    assert.equal(filterProjects(two, "çınar").length, 1);
    assert.equal(filterProjects(two, "ÇINAR").length, 1);

    const eight = makeSyntheticProjects(8);
    assert.equal(filterProjects(eight, "").length, 8);
    assert.equal(filterProjects(eight, "şelale").length, 1);
    assert.equal(filterProjects(eight, "İPEK").length, 1);
    assert.equal(filterProjects(eight, "irmak").length, 1);
    assert.equal(filterProjects(eight, "IRMAK").length, 1);
    assert.equal(filterProjects(eight, "bulunmayan-proje").length, 0);
  });

  it("maps only unambiguous gallery photos to rooms and never guesses detail shots", () => {
    const salon = MUSTAFA_SELVI_PROJECT.gallery.find((g) => g.id === "Salon")!;
    const d15Mutfak = MUSTAFA_SELVI_PROJECT.gallery.find(
      (g) => g.id === "MutfakB",
    )!;
    const katHolu = MUSTAFA_SELVI_PROJECT.gallery.find(
      (g) => g.id === "Asansor",
    )!;
    const detailShot = MUSTAFA_SELVI_PROJECT.gallery.find(
      (g) => g.id === "Ankastre",
    )!;

    const rSalon = resolveGalleryTarget(salon, MUSTAFA_SELVI_PROJECT.rooms);
    assert.equal(rSalon?.unit, 10);
    assert.equal(rSalon?.label, "Salon");

    const rD15M = resolveGalleryTarget(d15Mutfak, MUSTAFA_SELVI_PROJECT.rooms);
    assert.equal(rD15M?.unit, 15);
    assert.equal(rD15M?.label, "Mutfak");

    const rHol = resolveGalleryTarget(katHolu, MUSTAFA_SELVI_PROJECT.rooms);
    assert.equal(rHol?.unit, 0);
    assert.equal(rHol?.label, "Kat holü");

    assert.equal(
      resolveGalleryTarget(detailShot, MUSTAFA_SELVI_PROJECT.rooms),
      null,
    );

    // D11 has no dedicated photo — must return -1 (never pretend D10 photo is D11)
    assert.equal(
      findExactGalleryIndexForRoom(MUSTAFA_SELVI_PROJECT.gallery, {
        unit: 11,
        label: "Salon",
      }),
      -1,
    );
    assert.ok(
      findExactGalleryIndexForRoom(MUSTAFA_SELVI_PROJECT.gallery, {
        unit: 15,
        label: "Mutfak",
      }) >= 0,
    );
  });
});

describe("Invite link validation", () => {
  const validHex = "a".repeat(64);

  it("accepts raw 64-hex token and same-origin /sanal-tur/katil#davet=... URLs", () => {
    assert.equal(parseSupportedInvite(validHex), validHex);
    assert.equal(
      parseSupportedInvite(
        `https://ornek.com/sanal-tur/katil#davet=${validHex}`,
        "https://ornek.com",
      ),
      validHex,
    );
    assert.equal(
      parseSupportedInvite(
        `/sanal-tur/katil#davet=${validHex}`,
        "https://ornek.com",
      ),
      validHex,
    );
  });

  it("rejects foreign domains, wrong paths, and malformed tokens", () => {
    assert.equal(
      parseSupportedInvite(
        `https://kotu-site.example/sanal-tur/katil#davet=${validHex}`,
        "https://ornek.com",
      ),
      null,
    );
    assert.equal(
      parseSupportedInvite(
        `https://ornek.com/baska-yol#davet=${validHex}`,
        "https://ornek.com",
      ),
      null,
    );
    assert.equal(parseSupportedInvite("kisa-kod", "https://ornek.com"), null);
    assert.equal(parseSupportedInvite("", "https://ornek.com"), null);
  });
});

describe("Layout diff grouping (Ne değişti?)", () => {
  it("groups moved, rotated, deleted, and added items by room", () => {
    const d10Items = items.filter((p) => p.unit === 10);
    assert.ok(d10Items.length >= 3);
    const movedPiece = d10Items[0];
    const rotatedPiece = d10Items[1];
    const deletedPiece = d10Items[2];

    const mOrig = origin(movedPiece);
    const rOrig = origin(rotatedPiece);
    const copyId = `${movedPiece.id}~10abcdef012345`;
    const layout: Layout = {
      [movedPiece.id]: [mOrig[0] + 0.35, mOrig[1], mOrig[2], mOrig[3]],
      [rotatedPiece.id]: [rOrig[0], rOrig[1], rOrig[2], (rOrig[3] + 90) % 360],
      [deletedPiece.id]: removed,
      [copyId]: [mOrig[0] + 0.5, mOrig[1], mOrig[2], mOrig[3]],
    };

    const diff = computeLayoutDiff(layout);
    assert.equal(diff.total, 4);
    const flat = diff.groups.flatMap((g) => g.items);
    assert.equal(
      flat.find((i) => i.id === movedPiece.id)?.operation,
      "moved",
    );
    assert.equal(
      flat.find((i) => i.id === rotatedPiece.id)?.operation,
      "rotated",
    );
    assert.equal(
      flat.find((i) => i.id === deletedPiece.id)?.operation,
      "deleted",
    );
    assert.equal(
      flat.find((i) => i.id === copyId)?.operation,
      "added",
    );
  });

  it("returns empty diff for untouched original layout", () => {
    const diff = computeLayoutDiff({});
    assert.equal(diff.total, 0);
    assert.deepEqual(diff.groups, []);
  });
});

describe("Sahne settings parsing", () => {
  it("falls back safely to defaults on missing or invalid JSON", () => {
    assert.deepEqual(parseSettings(null), DEFAULT_SAHNE_SETTINGS);
    assert.deepEqual(parseSettings("{bozuk"), DEFAULT_SAHNE_SETTINGS);
    assert.deepEqual(
      parseSettings(
        JSON.stringify({
          initialLighting: "night",
          showControlHint: false,
          rememberLastRoom: false,
          galleryFollowRoom: false,
        }),
      ),
      {
        initialLighting: "night",
        showControlHint: false,
        rememberLastRoom: false,
        galleryFollowRoom: false,
      },
    );
  });
});
