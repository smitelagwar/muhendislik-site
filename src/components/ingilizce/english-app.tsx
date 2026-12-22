"use client";

import {
  lazy,
  startTransition,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { domMax, LazyMotion, MotionConfig } from "motion/react";
import {
  loadLexiconBundle,
  signalLexiconAppEntered,
} from "@/lib/ingilizce/lexicon-loader";
import {
  advanceEntryPhase,
  DEFAULT_PORTAL_ORIGIN,
  resolveInitialEntryPhase,
  type AppEntryPhase,
  type PortalOrigin,
} from "@/lib/ingilizce/portal-transition";
import { shouldShowWelcomeIntro } from "@/lib/ingilizce/welcome-stack";
import type { ThemeMode } from "@/lib/ingilizce/theme";
import type { LexiconBundle } from "@/lib/ingilizce/types";
import { FreshStartLoader } from "./fresh-start-loader";
import { ShopifyPortalTransition } from "./shopify-portal-transition";
import { WelcomeStackReveal } from "./welcome-stack-reveal";

const loadWorkspaceModule = () =>
  import("./english-workspace").then((mod) => ({
    default: mod.EnglishWorkspace,
  }));

const EnglishWorkspace = lazy(loadWorkspaceModule);

export interface EnglishAppProps {
  /**
   * Optional SSR/App-Router query string (e.g. from Next.js `searchParams`) so
   * initial welcome/deep-link phase matches identically between server and client.
   */
  initialSearch?: string;
  /**
   * Optional host-portal theme sync callback (e.g. Next.js `next-themes` `setTheme`)
   * invoked whenever the hydrated theme preference (`system` | `light` | `dark`) changes.
   */
  onThemeModeChange?: (mode: ThemeMode) => void;
}

/**
 * Featherweight entry shell for İngilizce Kelime Kartları.
 * - Keeps initial JS minimal so WelcomeStackReveal paints immediately and executes Act 1
 *   at locked 60–120 FPS without competing with 1.5 MB of curriculum/listening/dictionary code.
 * - Streams the 9,700-item lexicon off-thread via Web Worker from t=0, and quietly warms
 *   the lazy EnglishWorkspace chunk only after Act 1 finishes (or immediately on Başla hover/tap).
 */
export function EnglishApp({
  initialSearch,
  onThemeModeChange,
}: EnglishAppProps = {}) {
  const [bundle, setBundle] = useState<LexiconBundle | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [workspaceHydrated, setWorkspaceHydrated] = useState(false);

  const [startedWithWelcome] = useState<boolean>(() => {
    if (typeof initialSearch === "string") {
      return shouldShowWelcomeIntro(initialSearch);
    }
    return typeof window !== "undefined"
      ? shouldShowWelcomeIntro(window.location.search)
      : true;
  });
  const [entryPhase, setEntryPhase] = useState<AppEntryPhase>(() =>
    resolveInitialEntryPhase(startedWithWelcome)
  );
  const [welcomeSettled, setWelcomeSettled] = useState<boolean>(
    () => !startedWithWelcome
  );
  const [portalOrigin, setPortalOrigin] = useState<PortalOrigin>(
    DEFAULT_PORTAL_ORIGIN
  );
  const portalOriginRef = useRef<PortalOrigin>(DEFAULT_PORTAL_ORIGIN);
  const appShellRef = useRef<HTMLDivElement | null>(null);
  const workspacePreloadedRef = useRef(false);

  const preloadWorkspace = useCallback(() => {
    if (workspacePreloadedRef.current) return;
    workspacePreloadedRef.current = true;
    void loadWorkspaceModule();
  }, []);

  // Load lexicon bundle immediately off main thread via Web Worker
  useEffect(() => {
    let active = true;
    if (!startedWithWelcome) {
      signalLexiconAppEntered();
      preloadWorkspace();
    }
    loadLexiconBundle({ deferDeliveryUntilEnter: startedWithWelcome })
      .then((data) => {
        if (!active) return;
        startTransition(() => {
          setBundle(data);
          setLoadError(null);
        });
      })
      .catch((err: unknown) => {
        if (!active) return;
        setLoadError(
          err instanceof Error ? err.message : "Sözlük verisi yüklenemedi."
        );
      });
    return () => {
      active = false;
    };
  }, [preloadWorkspace, startedWithWelcome]);

  // Keep mobile status bar #050507 while obsidian welcome or portal transition is active
  useEffect(() => {
    if (typeof document === "undefined" || entryPhase === "ready") return;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", "#050507");
    }
  }, [entryPhase]);

  const handleEnterFromWelcome = useCallback(
    (origin: PortalOrigin) => {
      portalOriginRef.current = origin;
      setPortalOrigin(origin);
      preloadWorkspace();
      signalLexiconAppEntered();
      setWelcomeSettled(true);
      setEntryPhase((prev) => advanceEntryPhase(prev, "ENTER_REQUESTED"));
    },
    [preloadWorkspace]
  );

  const handlePortalComplete = useCallback(() => {
    if (appShellRef.current) {
      appShellRef.current.style.transform = "";
      appShellRef.current.style.transformOrigin = "";
      appShellRef.current.style.opacity = "";
      appShellRef.current.style.willChange = "";
    }
    setEntryPhase((prev) => advanceEntryPhase(prev, "PORTAL_COMPLETE"));
  }, []);

  const handlePortalFrame = useCallback(
    (appScale: number, appOpacity: number) => {
      const el = appShellRef.current;
      if (!el) return;
      const origin = portalOriginRef.current;
      el.style.willChange = "transform, opacity";
      el.style.transformOrigin = `${(origin.x * 100).toFixed(2)}% ${(origin.y * 100).toFixed(2)}%`;
      el.style.transform = `translate3d(0, 0, 0) scale(${appScale})`;
      el.style.opacity = String(appOpacity);
    },
    []
  );

  if (loadError) {
    return (
      <div className="app-atmosphere flex h-full w-full flex-col items-center justify-center px-6 text-center">
        <div className="glass-card max-w-sm rounded-[28px] px-6 py-8">
          <p className="text-sm text-foreground">{loadError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="glass-control mt-5 inline-flex min-h-[48px] items-center justify-center rounded-2xl px-6 text-sm font-medium text-foreground"
          >
            Yeniden dene
          </button>
        </div>
      </div>
    );
  }

  const shouldMountWorkspace =
    Boolean(bundle) && (entryPhase !== "welcome" || welcomeSettled);
  const showFallbackLoader =
    !startedWithWelcome ||
    (entryPhase !== "welcome" && (!bundle || !workspaceHydrated));

  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={domMax} strict>
        {startedWithWelcome ? (
          <>
            <ShopifyPortalTransition
              active={entryPhase === "transitioning"}
              origin={portalOrigin}
              onComplete={handlePortalComplete}
              onFrame={handlePortalFrame}
            />
            <WelcomeStackReveal
              open={entryPhase === "welcome"}
              ready
              totalWords={bundle?.total}
              onPrepareEnter={preloadWorkspace}
              onEnter={handleEnterFromWelcome}
            />
          </>
        ) : null}

        {showFallbackLoader ? (
          <FreshStartLoader
            ready={Boolean(bundle && workspaceHydrated)}
            totalWords={bundle?.total}
          />
        ) : null}

        {shouldMountWorkspace && bundle ? (
          <Suspense
            fallback={
              entryPhase === "welcome" ? null : (
                <div className="app-atmosphere flex h-full w-full items-center justify-center bg-background" />
              )
            }
          >
            <EnglishWorkspace
              bundle={bundle}
              entryPhase={entryPhase}
              appShellRef={appShellRef}
              onHydratedChange={setWorkspaceHydrated}
              onThemeModeChange={onThemeModeChange}
            />
          </Suspense>
        ) : null}
      </LazyMotion>
    </MotionConfig>
  );
}
