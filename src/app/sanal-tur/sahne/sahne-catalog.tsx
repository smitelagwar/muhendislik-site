"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type TouchEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  HardHat, Zap,
  Box,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Maximize,
  Menu,
  PanelsTopLeft,
  Radio,
  RotateCcw,
  Settings,
  UserRound,
  X,
} from "lucide-react";
import { useBelgeAccountOptional } from "@/components/belge-hesap/account-provider";
import {
  PROJECTS,
  findExactGalleryIndexForRoom,
  getDefaultRoom,
  resolveGalleryTarget,
  roomDisplayLocation,
  unitDisplayName,
  type CatalogRoom,
  type TourProject,
} from "@/lib/sanal-tur/catalog";
import {
  DEFAULT_SAHNE_SETTINGS,
  clearRememberedRoom,
  readRememberedRoom,
  readSahneSettings,
  writeRememberedRoom,
  writeSahneSettings,
  type SahneSettings,
} from "@/lib/sanal-tur/settings";
import { SahnePlanSvg } from "./plan-svg";
import { ProjelerPanel, type ProjectLink } from "./projeler-panel";
import {
  DuzenlerimDrawer,
  type LayoutOverviewResponse,
} from "./duzenlerim-drawer";
import {
  GorusmelerimDrawer,
  type LiveMeetingSummary,
} from "./gorusmelerim-drawer";
import { CanliHazirlikDialog } from "./canli-hazirlik-dialog";
import styles from "../sahne.module.css";

type ActiveOverlay =
  | null
  | "plan"
  | "projects"
  | "duzenlerim"
  | "gorusmelerim"
  | "canli"
  | "settings"
  | "menu"
  | "zoom";

type PendingAction =
  | null
  | { type: "canli" }
  | { type: "duzenlerim" }
  | { type: "invite"; token: string };

const VISIBLE_THUMBS = 6;

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function BrandEmblem() {
  return (
    <svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <path
        fill="currentColor"
        d="M1 31V12L13 6v25L1 37zm14-2V8L26 2v27l-11 6zm13-2V11l11-5v21l-11 6z"
      />
    </svg>
  );
}

export function SahneCatalog({
  projects = PROJECTS,
  initialProjectSlug,
  initialOverlay = null,
  projectLink,
  additionalLinks,
}: {
  projects?: readonly TourProject[];
  initialProjectSlug?: string;
  projectLink?: ProjectLink;
  additionalLinks?: ProjectLink[];
  initialOverlay?: "duzenlerim" | "gorusmelerim" | "plan" | null;
}) {
  const router = useRouter();
  const account = useBelgeAccountOptional();
  const ownerId = account?.user?.id;

  const [activeProject, setActiveProject] = useState<TourProject>(() => {
    if (initialProjectSlug) {
      const matched = projects.find(
        (p) => p.slug.toLowerCase() === initialProjectSlug.toLowerCase(),
      );
      if (matched) return matched;
    }
    return projects[0];
  });

  const [settings, setSettings] = useState<SahneSettings>(
    DEFAULT_SAHNE_SETTINGS,
  );
  const [selectedRoom, setSelectedRoom] = useState<CatalogRoom>(() =>
    getDefaultRoom(activeProject),
  );
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [heroError, setHeroError] = useState(false);
  const [heroRetryKey, setHeroRetryKey] = useState(0);

  const [overlay, setOverlay] = useState<ActiveOverlay>(initialOverlay);
  const [planUnit, setPlanUnit] = useState<number>(() => selectedRoom.unit);
  const [planRoomId, setPlanRoomId] = useState<number>(() => selectedRoom.id);
  const [projectSearchQuery, setProjectSearchQuery] = useState("");
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);

  // Real authenticated user state keyed by ownerId so logout/account switch never flashes stale data
  const [userData, setUserData] = useState<{
    ownerId: string;
    hasSavedLayout: boolean;
    savedLastRoomId: number | null;
    activeLiveMeeting: LiveMeetingSummary | null;
  } | null>(null);
  const [dataTick, setDataTick] = useState(0);

  const matchedUserData =
    ownerId && userData && userData.ownerId === ownerId ? userData : null;
  const hasSavedLayout = matchedUserData?.hasSavedLayout ?? false;
  const savedLastRoomId = matchedUserData?.savedLastRoomId ?? null;
  const activeLiveMeeting = matchedUserData?.activeLiveMeeting ?? null;

  const touchStartX = useRef<number | null>(null);
  const planDialogRef = useRef<HTMLDivElement>(null);
  const settingsDialogRef = useRef<HTMLDivElement>(null);
  const menuDialogRef = useRef<HTMLDivElement>(null);
  const zoomDialogRef = useRef<HTMLDivElement>(null);

  // Read client settings, remembered room, and optional ?sekme=... asynchronously after hydration (never auto-starts 3D)
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const loaded = readSahneSettings();
      setSettings(loaded);
      if (loaded.rememberLastRoom) {
        const remembered = readRememberedRoom(activeProject.id);
        if (remembered) {
          const found = activeProject.rooms.find((r) => r.id === remembered);
          if (found) {
            setSelectedRoom(found);
            setPlanUnit(found.unit);
            setPlanRoomId(found.id);
            if (loaded.galleryFollowRoom) {
              const idx = findExactGalleryIndexForRoom(
                activeProject.gallery,
                found,
              );
              if (idx >= 0) setGalleryIndex(idx);
            }
          }
        }
      }
      if (!initialOverlay) {
        try {
          const params = new URLSearchParams(window.location.search);
          const tab = params.get("sekme");
          if (tab === "duzenlerim" || tab === "gorusmelerim" || tab === "plan") {
            setOverlay(tab);
          }
        } catch {
          // ignore
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeProject, initialOverlay]);

  // Fetch real user layout + active live meetings ONLY when signed in
  useEffect(() => {
    if (!ownerId) return;

    const controller = new AbortController();
    Promise.all([
      fetch(
        `/api/sanal-tur/surumler?projectId=${encodeURIComponent(activeProject.id)}`,
        { cache: "no-store", signal: controller.signal },
      )
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
      fetch("/api/sanal-tur/canli", {
        cache: "no-store",
        signal: controller.signal,
      })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
    ]).then(([layoutJson, meetingsJson]) => {
      if (controller.signal.aborted) return;
      const overview = layoutJson as LayoutOverviewResponse | null;
      const live = Array.isArray(meetingsJson)
        ? (meetingsJson as LiveMeetingSummary[]).find((m) => m.state === "live") ??
          null
        : null;
      setUserData({
        ownerId,
        hasSavedLayout: Boolean(
          overview?.current &&
            (overview.current.hasLayout || overview.current.changeCount > 0),
        ),
        savedLastRoomId: overview?.current?.lastRoomId ?? null,
        activeLiveMeeting: live,
      });
    });

    return () => controller.abort();
  }, [ownerId, activeProject.id, dataTick]);

  // Resume pending action cleanly right after login completes
  useEffect(() => {
    if (!ownerId || !pendingAction) return;
    const action = pendingAction;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setPendingAction(null);
      if (action.type === "canli") {
        setOverlay("canli");
      } else if (action.type === "duzenlerim") {
        setOverlay("duzenlerim");
      } else if (action.type === "invite") {
        fetch("/api/sanal-tur/canli/join", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ invite: action.token }),
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((res: { id?: string } | null) => {
            if (cancelled) return;
            if (res?.id) {
              router.push(`/sanal-tur/canli?id=${encodeURIComponent(res.id)}`);
            } else {
              setOverlay("gorusmelerim");
            }
          })
          .catch(() => {
            if (!cancelled) setOverlay("gorusmelerim");
          });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [ownerId, pendingAction, router]);

  const currentSlide =
    activeProject.gallery[galleryIndex] ?? activeProject.gallery[0];

  const selectGalleryIndex = useCallback(
    (nextIndex: number) => {
      const len = activeProject.gallery.length;
      const wrapped = ((nextIndex % len) + len) % len;
      setGalleryIndex(wrapped);
      setHeroError(false);
      if (settings.galleryFollowRoom) {
        const target = resolveGalleryTarget(
          activeProject.gallery[wrapped],
          activeProject.rooms,
        );
        if (target) {
          setSelectedRoom(target);
          if (settings.rememberLastRoom) {
            writeRememberedRoom(activeProject.id, target.id);
          }
        }
      }
    },
    [
      activeProject.gallery,
      activeProject.id,
      activeProject.rooms,
      settings.galleryFollowRoom,
      settings.rememberLastRoom,
    ],
  );

  // Keyboard navigation (Escape closes overlays, Left/Right advances gallery when stage or zoom active)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (account?.dialogOpen) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") {
        if (e.key === "Escape" && overlay) {
          setOverlay(null);
        }
        return;
      }
      if (e.key === "Escape" && overlay) {
        e.preventDefault();
        setOverlay(null);
        return;
      }
      if (!overlay || overlay === "zoom") {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          selectGalleryIndex(galleryIndex - 1);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          selectGalleryIndex(galleryIndex + 1);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [account?.dialogOpen, galleryIndex, overlay, selectGalleryIndex]);

  useEffect(() => {
    if (overlay === "plan") planDialogRef.current?.focus();
    else if (overlay === "settings") settingsDialogRef.current?.focus();
    else if (overlay === "menu") menuDialogRef.current?.focus();
    else if (overlay === "zoom") zoomDialogRef.current?.focus();
  }, [overlay]);

  function openPlanModal() {
    setPlanUnit(selectedRoom.unit);
    setPlanRoomId(selectedRoom.id);
    setOverlay("plan");
  }

  function handleSelectPlanUnit(unit: number) {
    setPlanUnit(unit);
    const roomsInUnit = activeProject.rooms.filter((r) => r.unit === unit);
    const preferred =
      roomsInUnit.find((r) => r.label === "Salon") ?? roomsInUnit[0];
    if (preferred) setPlanRoomId(preferred.id);
  }

  function handleConfirmPlanStart() {
    const chosen =
      activeProject.rooms.find((r) => r.id === planRoomId) ?? selectedRoom;
    setSelectedRoom(chosen);
    if (settings.rememberLastRoom) {
      writeRememberedRoom(activeProject.id, chosen.id);
    }
    if (settings.galleryFollowRoom) {
      const exactIdx = findExactGalleryIndexForRoom(
        activeProject.gallery,
        chosen,
      );
      if (exactIdx >= 0) {
        setGalleryIndex(exactIdx);
        setHeroError(false);
      }
    }
    setOverlay(null);
  }

  function handleStartLiveClick() {
    if (!ownerId) {
      setPendingAction({ type: "canli" });
      setOverlay(null);
      account?.openDialog();
      return;
    }
    setOverlay("canli");
  }

  function handleSwitchProject(project: TourProject) {
    setActiveProject(project);
    const defaultRoom = getDefaultRoom(project);
    setSelectedRoom(defaultRoom);
    setPlanUnit(defaultRoom.unit);
    setPlanRoomId(defaultRoom.id);
    setGalleryIndex(0);
    setHeroError(false);
  }

  function updateSetting<K extends keyof SahneSettings>(
    key: K,
    value: SahneSettings[K],
  ) {
    setSettings((prev) => {
      const next = { ...prev, [key]: value };
      writeSahneSettings(next);
      if (key === "rememberLastRoom" && !value) {
        clearRememberedRoom(activeProject.id);
      }
      return next;
    });
  }

  function handleTouchStart(e: TouchEvent<HTMLDivElement>) {
    if (overlay) return;
    touchStartX.current = e.touches[0]?.clientX ?? null;
  }

  function handleTouchEnd(e: TouchEvent<HTMLDivElement>) {
    if (overlay || touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 48) {
      selectGalleryIndex(delta < 0 ? galleryIndex + 1 : galleryIndex - 1);
    }
  }

  // Compute the 6 visible thumbnails windowed around the current gallery index so all 28 renders are reachable
  const visibleWindow = useMemo(() => {
    const total = activeProject.gallery.length;
    if (total <= VISIBLE_THUMBS) {
      return activeProject.gallery.map((item, idx) => ({ item, idx }));
    }
    const pageStart =
      Math.floor(galleryIndex / VISIBLE_THUMBS) * VISIBLE_THUMBS;
    const clampedStart = Math.min(pageStart, total - VISIBLE_THUMBS);
    return activeProject.gallery
      .slice(clampedStart, clampedStart + VISIBLE_THUMBS)
      .map((item, offset) => ({ item, idx: clampedStart + offset }));
  }, [activeProject.gallery, galleryIndex]);

  const planRooms = useMemo(
    () => activeProject.rooms.filter((r) => r.unit === planUnit),
    [activeProject.rooms, planUnit],
  );
  const planPreviewRoom = useMemo(
    () =>
      activeProject.rooms.find((r) => r.id === planRoomId) ??
      planRooms[0] ??
      selectedRoom,
    [activeProject.rooms, planRoomId, planRooms, selectedRoom],
  );

  const heroFocalStyle = {
    "--focal-desktop": currentSlide.focalDesktop ?? "50% 56%",
    "--focal-mobile": currentSlide.focalMobile ?? "50% center",
  } as CSSProperties;

  const isLongTitle = activeProject.title.length > 18;
  const originalTourHref = `/sanal-tur/proje/${activeProject.slug}?mod=orijinal&oda=${selectedRoom.id}`;
  const personalTourHref = `/sanal-tur/proje/${activeProject.slug}?mod=duzenim&oda=${savedLastRoomId ?? selectedRoom.id}`;

  return (
    <div
      className={styles.sahne}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Full-bleed edge-to-edge room photo */}
      <div className={styles.photo}>
        {heroError ? (
          <div className={styles.photoFallback}>
            <span>Görsel yüklenemedi ({currentSlide.title})</span>
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={() => {
                setHeroError(false);
                setHeroRetryKey((k) => k + 1);
              }}
            >
              <RotateCcw size={15} strokeWidth={1.7} />
              Tekrar dene
            </button>
          </div>
        ) : (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            key={`${currentSlide.src}-${heroRetryKey}`}
            src={currentSlide.src}
            alt={currentSlide.title}
            className={styles.photoImg}
            style={heroFocalStyle}
            referrerPolicy="no-referrer"
            onError={() => setHeroError(true)}
          />
        )}
      </div>

      {/* Top Navigation */}
      <header className={styles.header}>
        <div className={styles.brand}>
          <BrandEmblem />
          <span>Sanal Tur</span>
        </div>

        <nav className={styles.nav} aria-label="Ana menü">
          <button
            type="button"
            className={
              overlay === null || overlay === "projects"
                ? styles.navNow
                : styles.navButton
            }
            onClick={() => setOverlay("projects")}
          >
            Projeler
            <ChevronDown size={15} strokeWidth={1.7} />
          </button>
          <button
            type="button"
            className={
              overlay === "duzenlerim" ? styles.navNow : styles.navButton
            }
            onClick={() => setOverlay("duzenlerim")}
          >
            Düzenlerim
          </button>
          <button
            type="button"
            className={
              overlay === "gorusmelerim" ? styles.navNow : styles.navButton
            }
            onClick={() => setOverlay("gorusmelerim")}
          >
            Görüşmelerim
          </button>
        </nav>

        <div className={styles.tools}>
          <button
            type="button"
            className={`${styles.ico} ${styles.desktopOnly}`}
            aria-label="Ayarlar"
            title="Ayarlar"
            onClick={() => setOverlay("settings")}
          >
            <Settings size={21} strokeWidth={1.7} />
          </button>

          <button
            type="button"
            className={`${styles.login} ${styles.desktopOnly}`}
            onClick={() => account?.openDialog()}
          >
            {ownerId ? (
              <>
                <span className={styles.loginLabel}>
                  {account?.user?.username ?? "Hesabım"}
                </span>
                <UserRound size={17} strokeWidth={1.7} />
              </>
            ) : (
              <>
                <span>Giriş yap</span>
                <ArrowUpRight size={17} strokeWidth={1.7} />
              </>
            )}
          </button>

          <button
            type="button"
            className={`${styles.navButton} ${styles.mobileOnly}`}
            onClick={() => setOverlay("projects")}
          >
            Projeler
            <ChevronDown size={16} strokeWidth={1.7} />
          </button>
          <button
            type="button"
            className={`${styles.ico} ${styles.mobileOnly}`}
            aria-label="Menü"
            onClick={() => setOverlay("menu")}
          >
            <Menu size={25} strokeWidth={1.7} />
          </button>
        </div>
      </header>

      {/* Main Editorial Stage */}
      <main className={styles.main}>
        <div className={styles.copy}>
          <div className={styles.info}>
            <button type="button" onClick={openPlanModal}>
              <PanelsTopLeft
                size={20}
                strokeWidth={1.7}
                className={styles.infoPlanIcon}
              />
              <span className={styles.unitName}>
                {roomDisplayLocation(selectedRoom)}
              </span>
              <ChevronDown size={15} strokeWidth={1.7} />
            </button>
            <span className={styles.infoDot} aria-hidden="true" />
            <span>{activeProject.floorLabel}</span>
            <span className={styles.infoDot} aria-hidden="true" />
            <button type="button" onClick={openPlanModal}>
              {activeProject.unitCountLabel}
            </button>
          </div>

          <h1
            className={
              isLongTitle
                ? `${styles.heading} ${styles.headingLong}`
                : styles.heading
            }
          >
            {activeProject.title}
          </h1>

          {/* Real Architectural Wireframe Floor Plan (Desktop) */}
          <button
            type="button"
            className={styles.map}
            onClick={openPlanModal}
            aria-label="Kat planını aç ve başlangıç odasını seç"
          >
            <span className={styles.planwrap}>
              <SahnePlanSvg unit={selectedRoom.unit} room={selectedRoom} />
            </span>
            <span className={styles.mapLine}>
              <span className={styles.mapStart}>
                {unitDisplayName(selectedRoom.unit)}
              </span>
              Kat planı
              <ArrowUpRight size={17} strokeWidth={1.7} />
            </span>
          </button>

          {/* Primary Actions */}
          <div className={styles.actions}>
            <Link
              prefetch={false}
              href={originalTourHref}
              className={styles.primary}
            >
              Orijinali gez
              <ArrowUpRight size={22} strokeWidth={1.7} />
            </Link>

            <button
              type="button"
              className={styles.live}
              onClick={handleStartLiveClick}
            >
              <Radio size={23} strokeWidth={1.7} />
              Canlı tur başlat
            </button>

            {ownerId && hasSavedLayout && (
              <Link
                prefetch={false}
                href={personalTourHref}
                className={styles.savedLink}
              >
                Düzenime devam et
                <ArrowUpRight size={18} strokeWidth={1.7} />
              </Link>
            )}

            {ownerId && activeLiveMeeting && (
              <Link
                prefetch={false}
                href={`/sanal-tur/canli?id=${encodeURIComponent(activeLiveMeeting.id)}`}
                className={styles.savedLink}
              >
                Görüşmeye dön
                <ArrowUpRight size={18} strokeWidth={1.7} />
              </Link>
            )}
          </div>
          <div className={styles.siteLinks}>
            <Link prefetch={false} href={'/sanal-tur/santiye?oda=' + selectedRoom.id}>
              <HardHat size={19} strokeWidth={1.7} /> Şantiyeyi gez
            </Link>
            <Link prefetch={false} href={'/sanal-tur/elektrik?oda=' + selectedRoom.id}>
              <Zap size={18} strokeWidth={1.8} /> Elektrik turu
            </Link>
            <Link prefetch={false} href="/sanal-tur/tasiyici">
              <Box size={18} strokeWidth={1.65}/> Taşıyıcı sistem
            </Link>
          </div>
        </div>
      </main>

      {/* Bottom Gallery Strip */}
      <footer className={styles.footer}>
        <div className={styles.frame} aria-live="polite">
          <span className={styles.counter}>
            <b>{pad2(galleryIndex + 1)}</b>
            <span>/</span>
            <span>{pad2(activeProject.gallery.length)}</span>
          </span>
          <strong className={styles.frameTitle}>{currentSlide.title}</strong>
        </div>

        <div className={styles.film} role="group" aria-label="Oda galerisi">
          {visibleWindow.map(({ item, idx }) => (
            <button
              key={item.id}
              type="button"
              className={styles.filmBtn}
              aria-pressed={idx === galleryIndex}
              aria-label={`${idx + 1}. görsel: ${item.title}`}
              onClick={() => selectGalleryIndex(idx)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.src}
                alt=""
                className={styles.filmImg}
                loading="lazy"
                referrerPolicy="no-referrer"
              />
            </button>
          ))}
        </div>

        <div className={styles.controls}>
          <button
            type="button"
            className={styles.expandBtn}
            aria-label="Görseli büyüt"
            onClick={() => setOverlay("zoom")}
          >
            <Maximize size={19} strokeWidth={1.7} />
          </button>
          <button
            type="button"
            className={styles.ctrlBtn}
            aria-label="Önceki görsel"
            onClick={() => selectGalleryIndex(galleryIndex - 1)}
          >
            <ArrowLeft size={23} strokeWidth={1.7} />
          </button>
          <button
            type="button"
            className={styles.ctrlBtn}
            aria-label="Sonraki görsel"
            onClick={() => selectGalleryIndex(galleryIndex + 1)}
          >
            <ArrowRight size={23} strokeWidth={1.7} />
          </button>
        </div>
      </footer>

      {/* Başlangıç noktası (Floor Plan Modal) */}
      {overlay === "plan" && (
        <div
          className={styles.backdrop}
          onClick={(e) => {
            if (e.target === e.currentTarget) setOverlay(null);
          }}
        >
          <div
            ref={planDialogRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby="plan-modal-title"
            className={styles.modal}
          >
            <div className={styles.modalWrap}>
              <div className={styles.modalTop}>
                <h2 id="plan-modal-title" className={styles.modalTitle}>
                  Başlangıç noktası
                </h2>
                <button
                  type="button"
                  className={`${styles.ico} ${styles.modalClose}`}
                  aria-label="Kapat"
                  onClick={() => setOverlay(null)}
                >
                  <X size={22} strokeWidth={1.7} />
                </button>
              </div>

              <div className={styles.modalPlan}>
                <SahnePlanSvg
                  unit={planUnit}
                  room={planPreviewRoom}
                  interactive
                  onSelectUnit={handleSelectPlanUnit}
                />
              </div>

              <label htmlFor="plan-daire-sec" className={styles.fieldLabel}>
                Daire veya ortak alan
              </label>
              <select
                id="plan-daire-sec"
                className={styles.fieldSelect}
                value={planUnit}
                onChange={(e) => handleSelectPlanUnit(Number(e.target.value))}
              >
                {activeProject.units.map((u) => (
                  <option key={u} value={u}>
                    {unitDisplayName(u)}
                  </option>
                ))}
              </select>

              <label htmlFor="plan-oda-sec" className={styles.fieldLabel}>
                Oda
              </label>
              <select
                id="plan-oda-sec"
                className={styles.fieldSelect}
                value={planPreviewRoom.id}
                onChange={(e) => setPlanRoomId(Number(e.target.value))}
              >
                {planRooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label} ({r.area.toLocaleString("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} m²)
                  </option>
                ))}
              </select>

              <button
                type="button"
                className={`${styles.primary} ${styles.modalPrimary}`}
                onClick={handleConfirmPlanStart}
              >
                Başlangıcı seç
                <Check size={20} strokeWidth={1.9} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Projeler Directory / Selector */}
      {overlay === "projects" && (
        <ProjelerPanel
          projectLink={projectLink}
          additionalLinks={additionalLinks}
          projects={projects}
          activeProjectId={activeProject.id}
          initialQuery={projectSearchQuery}
          onQueryChange={setProjectSearchQuery}
          onSelectProject={handleSwitchProject}
          onClose={() => setOverlay(null)}
        />
      )}

      {/* Düzenlerim Drawer */}
      {overlay === "duzenlerim" && (
        <DuzenlerimDrawer
          project={activeProject}
          ownerId={ownerId}
          selectedRoomId={selectedRoom.id}
          onRequestLogin={() => {
            setPendingAction({ type: "duzenlerim" });
            setOverlay(null);
            account?.openDialog();
          }}
          onDataChanged={() => setDataTick((t) => t + 1)}
          onClose={() => setOverlay(null)}
        />
      )}

      {/* Görüşmelerim Drawer */}
      {overlay === "gorusmelerim" && (
        <GorusmelerimDrawer
          ownerId={ownerId}
          onStartLive={handleStartLiveClick}
          onRequestLoginForInvite={(token) => {
            setPendingAction({ type: "invite", token });
            setOverlay(null);
            account?.openDialog();
          }}
          onRequestLogin={() => {
            setOverlay(null);
            account?.openDialog();
          }}
          onClose={() => setOverlay(null)}
        />
      )}

      {/* Canlı Tur Hazırlık Modal */}
      {overlay === "canli" && ownerId && (
        <CanliHazirlikDialog
          projects={projects}
          initialProject={activeProject}
          initialUnit={selectedRoom.unit}
          onClose={() => setOverlay(null)}
        />
      )}

      {/* Ayarlar Modal */}
      {overlay === "settings" && (
        <div
          className={styles.backdrop}
          onClick={(e) => {
            if (e.target === e.currentTarget) setOverlay(null);
          }}
        >
          <div
            ref={settingsDialogRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby="ayarlar-title"
            className={styles.modal}
          >
            <div className={styles.modalWrap}>
              <div className={styles.modalTop}>
                <h2 id="ayarlar-title" className={styles.modalTitle}>
                  Ayarlar
                </h2>
                <button
                  type="button"
                  className={`${styles.ico} ${styles.modalClose}`}
                  aria-label="Kapat"
                  onClick={() => setOverlay(null)}
                >
                  <X size={22} strokeWidth={1.7} />
                </button>
              </div>

              <div className={styles.settingRow} style={{ borderTop: "none", paddingTop: 4 }}>
                <div className={styles.settingText}>
                  <span className={styles.settingTitle}>
                    3B başlangıç aydınlatması
                  </span>
                  <span className={styles.settingDesc}>
                    3B sahne açıldığında kullanılacak ışık modu.
                  </span>
                </div>
                <div className={styles.segControl}>
                  <button
                    type="button"
                    className={styles.segBtn}
                    aria-pressed={settings.initialLighting === "day"}
                    onClick={() => updateSetting("initialLighting", "day")}
                  >
                    Gündüz
                  </button>
                  <button
                    type="button"
                    className={styles.segBtn}
                    aria-pressed={settings.initialLighting === "night"}
                    onClick={() => updateSetting("initialLighting", "night")}
                  >
                    Akşam
                  </button>
                </div>
              </div>

              <div className={styles.settingRow}>
                <div className={styles.settingText}>
                  <span className={styles.settingTitle}>
                    Tur kontrol ipuçları
                  </span>
                  <span className={styles.settingDesc}>
                    3B tur açılışında yürüyüş ve bakış ipucunu göster.
                  </span>
                </div>
                <div className={styles.segControl}>
                  <button
                    type="button"
                    className={styles.segBtn}
                    aria-pressed={settings.showControlHint}
                    onClick={() => updateSetting("showControlHint", true)}
                  >
                    Açık
                  </button>
                  <button
                    type="button"
                    className={styles.segBtn}
                    aria-pressed={!settings.showControlHint}
                    onClick={() => updateSetting("showControlHint", false)}
                  >
                    Kapalı
                  </button>
                </div>
              </div>

              <div className={styles.settingRow}>
                <div className={styles.settingText}>
                  <span className={styles.settingTitle}>
                    Son seçilen odayı hatırla
                  </span>
                  <span className={styles.settingDesc}>
                    Katalog açıldığında son seçtiğiniz odayı başlangıç noktası
                    olarak hazırlar (3B turu otomatik başlatmaz).
                  </span>
                </div>
                <div className={styles.segControl}>
                  <button
                    type="button"
                    className={styles.segBtn}
                    aria-pressed={settings.rememberLastRoom}
                    onClick={() => updateSetting("rememberLastRoom", true)}
                  >
                    Açık
                  </button>
                  <button
                    type="button"
                    className={styles.segBtn}
                    aria-pressed={!settings.rememberLastRoom}
                    onClick={() => updateSetting("rememberLastRoom", false)}
                  >
                    Kapalı
                  </button>
                </div>
              </div>

              <div className={styles.settingRow}>
                <div className={styles.settingText}>
                  <span className={styles.settingTitle}>
                    Galeri – oda eşleşmesi
                  </span>
                  <span className={styles.settingDesc}>
                    Oda seçildiğinde birebir eşleşen görseli göster, oda
                    görseli seçildiğinde başlangıç odasını güncelle.
                  </span>
                </div>
                <div className={styles.segControl}>
                  <button
                    type="button"
                    className={styles.segBtn}
                    aria-pressed={settings.galleryFollowRoom}
                    onClick={() => updateSetting("galleryFollowRoom", true)}
                  >
                    Açık
                  </button>
                  <button
                    type="button"
                    className={styles.segBtn}
                    aria-pressed={!settings.galleryFollowRoom}
                    onClick={() => updateSetting("galleryFollowRoom", false)}
                  >
                    Kapalı
                  </button>
                </div>
              </div>

              <button
                type="button"
                className={styles.entry}
                onClick={() => {
                  setOverlay(null);
                  account?.openDialog();
                }}
              >
                <span className={styles.entryBody}>
                  <span className={styles.entryTitle}>
                    {ownerId ? `Hesabım (${account?.user?.username})` : "Hesap ve giriş"}
                  </span>
                  <span className={styles.entryMeta}>
                    {ownerId
                      ? "Profil ayarları ve çıkış işlemleri"
                      : "Kişisel düzenler ve canlı tur için giriş yap"}
                  </span>
                </span>
                <ArrowUpRight size={19} strokeWidth={1.7} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {overlay === "menu" && (
        <div
          className={`${styles.backdrop} ${styles.backdropDrawer}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setOverlay(null);
          }}
        >
          <div
            ref={menuDialogRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby="mobil-menu-title"
            className={styles.drawer}
          >
            <div className={styles.drawerWrap}>
              <div className={`${styles.modalTop} ${styles.drawerTop}`}>
                <h2 id="mobil-menu-title" className={styles.drawerTitle}>
                  Menü
                </h2>
                <button
                  type="button"
                  className={`${styles.ico} ${styles.modalClose}`}
                  aria-label="Kapat"
                  onClick={() => setOverlay(null)}
                >
                  <X size={22} strokeWidth={1.7} />
                </button>
              </div>

              <button
                type="button"
                className={styles.entry}
                onClick={() => setOverlay("projects")}
              >
                <span className={styles.entryBody}>
                  <span className={styles.entryTitle}>Projeler</span>
                  <span className={styles.entryMeta}>{activeProject.title}</span>
                </span>
                <ArrowUpRight size={19} strokeWidth={1.7} />
              </button>

              <button
                type="button"
                className={styles.entry}
                onClick={() => setOverlay("duzenlerim")}
              >
                <span className={styles.entryBody}>
                  <span className={styles.entryTitle}>Düzenlerim</span>
                  <span className={styles.entryMeta}>
                    Kişisel düzen ve kayıtlı sürümler
                  </span>
                </span>
                <ArrowUpRight size={19} strokeWidth={1.7} />
              </button>

              <button
                type="button"
                className={styles.entry}
                onClick={() => setOverlay("gorusmelerim")}
              >
                <span className={styles.entryBody}>
                  <span className={styles.entryTitle}>Görüşmelerim</span>
                  <span className={styles.entryMeta}>
                    Canlı turlar, davetler ve arşivler
                  </span>
                </span>
                <ArrowUpRight size={19} strokeWidth={1.7} />
              </button>

              <button
                type="button"
                className={styles.entry}
                onClick={openPlanModal}
              >
                <span className={styles.entryBody}>
                  <span className={styles.entryTitle}>Kat planı</span>
                  <span className={styles.entryMeta}>
                    {roomDisplayLocation(selectedRoom)}
                  </span>
                </span>
                <ArrowUpRight size={19} strokeWidth={1.7} />
              </button>

              <button
                type="button"
                className={styles.entry}
                onClick={() => setOverlay("settings")}
              >
                <span className={styles.entryBody}>
                  <span className={styles.entryTitle}>Ayarlar</span>
                  <span className={styles.entryMeta}>
                    Aydınlatma ve katalog tercihleri
                  </span>
                </span>
                <ArrowUpRight size={19} strokeWidth={1.7} />
              </button>

              <div style={{ marginTop: "auto", paddingTop: 24 }}>
                <button
                  type="button"
                  className={`${styles.primary} ${styles.modalPrimary}`}
                  onClick={() => {
                    setOverlay(null);
                    account?.openDialog();
                  }}
                >
                  {ownerId
                    ? `Hesabım (${account?.user?.username})`
                    : "Giriş yap"}
                  <ArrowUpRight size={20} strokeWidth={1.7} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Lightbox Zoom */}
      {overlay === "zoom" && (
        <div
          className={`${styles.backdrop} ${styles.backdropZoom}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setOverlay(null);
          }}
        >
          <div
            ref={zoomDialogRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={currentSlide.title}
            className={styles.zoomModal}
          >
            <div className={styles.zoomTop}>
              <h2 className={styles.zoomTitle}>{currentSlide.title}</h2>
              <button
                type="button"
                className={styles.ico}
                aria-label="Kapat"
                onClick={() => setOverlay(null)}
              >
                <X size={24} strokeWidth={1.7} />
              </button>
            </div>
            <div className={styles.zoomImgWrap}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={currentSlide.src}
                alt={currentSlide.title}
                className={styles.zoomImg}
                referrerPolicy="no-referrer"
              />
            </div>
            <div className={styles.zoomBar}>
              <button
                type="button"
                className={styles.ctrlBtn}
                aria-label="Önceki görsel"
                onClick={() => selectGalleryIndex(galleryIndex - 1)}
              >
                <ArrowLeft size={21} strokeWidth={1.7} />
              </button>
              <span className={styles.counter}>
                <b>{pad2(galleryIndex + 1)}</b>
                <span>/</span>
                <span>{pad2(activeProject.gallery.length)}</span>
              </span>
              <button
                type="button"
                className={styles.ctrlBtn}
                aria-label="Sonraki görsel"
                onClick={() => selectGalleryIndex(galleryIndex + 1)}
              >
                <ArrowRight size={21} strokeWidth={1.7} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
